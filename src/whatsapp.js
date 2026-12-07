const path = require("node:path");
const qrcode = require("qrcode-terminal");
const pino = require("pino");
const { getConfig } = require("./config");

function normalizeJid(jid) {
  return typeof jid === "string" ? jid.replace(/:\d+(?=@)/, "") : "";
}

function unwrapMessageContent(messageContent) {
  let content = messageContent;
  const wrappers = [
    "ephemeralMessage",
    "viewOnceMessage",
    "viewOnceMessageV2",
    "viewOnceMessageV2Extension",
    "documentWithCaptionMessage",
  ];

  while (content && typeof content === "object") {
    const wrapper = wrappers.find((key) => content[key]?.message);
    if (!wrapper) break;
    content = content[wrapper].message;
  }
  return content || {};
}

function extractIncomingText(message) {
  const content = unwrapMessageContent(message?.message);
  const text =
    content.conversation ??
    content.extendedTextMessage?.text ??
    content.imageMessage?.caption ??
    content.videoMessage?.caption ??
    content.documentMessage?.caption ??
    "";
  const contextInfo =
    content.extendedTextMessage?.contextInfo ??
    content.imageMessage?.contextInfo ??
    content.videoMessage?.contextInfo ??
    content.documentMessage?.contextInfo ??
    {};

  return {
    text: typeof text === "string" ? text.trim() : "",
    contextInfo,
  };
}

function isGroupMessage(message) {
  return typeof message?.key?.remoteJid === "string" &&
    message.key.remoteJid.endsWith("@g.us");
}

function isBotMentioned(message, botJid, contextInfo) {
  const normalizedBotJid = normalizeJid(botJid);
  if (!normalizedBotJid) return false;

  const mentions = Array.isArray(contextInfo?.mentionedJid)
    ? contextInfo.mentionedJid
    : [];
  const explicitMention = mentions.some(
    (jid) => normalizeJid(jid) === normalizedBotJid
  );
  const isReplyToBot =
    Boolean(contextInfo?.stanzaId) &&
    normalizeJid(contextInfo.participant) === normalizedBotJid;

  return explicitMention || isReplyToBot;
}

function startWhatsApp({ onMessage }) {
  const config = getConfig();
  let socket;
  let stopped = false;
  let reconnectTimer;
  let reconnectAttempt = 0;
  const processingQueues = new Map();

  function enqueueMessage(currentSocket, message) {
    const queueId = message.key?.remoteJid || message.key?.id;
    const previous = processingQueues.get(queueId) || Promise.resolve();
    let task;
    task = previous
      .catch(() => {})
      .then(() => onMessage(currentSocket, message))
      .catch((error) => {
        console.error("[Aiko] Gagal memproses pesan WhatsApp:", error.message);
      })
      .finally(() => {
        if (processingQueues.get(queueId) === task) {
          processingQueues.delete(queueId);
        }
      });
    processingQueues.set(queueId, task);
  }

  function scheduleReconnect() {
    if (stopped || reconnectTimer) return;
    reconnectAttempt += 1;
    const delay = Math.min(1000 * 2 ** (reconnectAttempt - 1), 30000);
    console.warn(`[Aiko] WhatsApp terputus; mencoba kembali dalam ${Math.ceil(delay / 1000)} dtk.`);
    reconnectTimer = setTimeout(() => {
      reconnectTimer = undefined;
      void connect();
    }, delay);
  }

  async function connect() {
    if (stopped) return;

    try {
      const {
        Browsers,
        DisconnectReason,
        default: makeWASocket,
        useMultiFileAuthState,
      } = await import("@whiskeysockets/baileys");
      const { state, saveCreds } = await useMultiFileAuthState(
        path.resolve(config.authDirectory)
      );

      socket = makeWASocket({
        auth: state,
        browser: Browsers.macOS("Chrome"),
        logger: pino({ level: "silent" }),
        printQRInTerminal: false,
        markOnlineOnConnect: false,
      });

      socket.ev.on("creds.update", saveCreds);
      socket.ev.on("connection.update", ({ connection, lastDisconnect, qr }) => {
        if (qr) {
          console.log("[Aiko] Pindai QR ini melalui WhatsApp > Perangkat tertaut:");
          qrcode.generate(qr, { small: true });
        }

        if (connection === "open") {
          reconnectAttempt = 0;
          console.log("[Aiko] WhatsApp terhubung.");
        } else if (connection === "close") {
          socket = undefined;
          const statusCode = lastDisconnect?.error?.output?.statusCode;
          if (statusCode === DisconnectReason.loggedOut) {
            console.error("[Aiko] Sesi WhatsApp logout. Hapus auth_info hanya jika ingin menautkan ulang.");
            return;
          }
          scheduleReconnect();
        }
      });

      socket.ev.on("messages.upsert", ({ messages, type }) => {
        if (type !== "notify") return;
        for (const message of messages) {
          enqueueMessage(socket, message);
        }
      });
    } catch (error) {
      console.error("[Aiko] Gagal memulai koneksi WhatsApp:", error.message);
      scheduleReconnect();
    }
  }

  void connect();

  return {
    async stop() {
      stopped = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (socket) socket.end(new Error("Aiko berhenti."));
    },
  };
}

module.exports = {
  extractIncomingText,
  isBotMentioned,
  isGroupMessage,
  normalizeJid,
  startWhatsApp,
};
