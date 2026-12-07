const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  extractIncomingText,
  isBotMentioned,
  isGroupMessage,
} = require("./whatsapp");

const BOT_JID = "6281234567890:4@s.whatsapp.net";

test("Aiko responds only to explicit mentions or replies to its message", () => {
  assert.equal(
    isBotMentioned(
      {},
      BOT_JID,
      { mentionedJid: ["6281234567890@s.whatsapp.net"] }
    ),
    true
  );
  assert.equal(
    isBotMentioned({}, BOT_JID, { mentionedJid: ["6281111111111@s.whatsapp.net"] }),
    false
  );
  assert.equal(
    isBotMentioned({}, BOT_JID, {
      participant: "6281234567890@s.whatsapp.net",
      stanzaId: "quoted-message-id",
    }),
    true
  );
  assert.equal(isBotMentioned({}, BOT_JID, {}), false);
});

test("Aiko only processes group messages", () => {
  assert.equal(isGroupMessage({ key: { remoteJid: "123@g.us" } }), true);
  assert.equal(isGroupMessage({ key: { remoteJid: "123@s.whatsapp.net" } }), false);
});

test("extractIncomingText reads text and mention metadata from wrapped messages", () => {
  const incoming = extractIncomingText({
    message: {
      ephemeralMessage: {
        message: {
          extendedTextMessage: {
            text: "@Aiko bantu jelaskan",
            contextInfo: { mentionedJid: [BOT_JID] },
          },
        },
      },
    },
  });

  assert.equal(incoming.text, "@Aiko bantu jelaskan");
  assert.deepEqual(incoming.contextInfo.mentionedJid, [BOT_JID]);
});
