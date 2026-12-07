const {
  extractIncomingText,
  isBotMentioned,
  isGroupMessage,
  normalizeJid,
} = require("./whatsapp");

function createMessageHandler({ config, memory, askAiko }) {
  return async function handleMessage(socket, message) {
    if (!isGroupMessage(message) || message.key?.fromMe) return;

    const { text, contextInfo } = extractIncomingText(message);
    if (!text) return;

    const groupId = message.key.remoteJid;
    const history = memory.getHistory(groupId);
    const directedToAiko = isBotMentioned(
      message,
      normalizeJid(socket.user?.id),
      contextInfo
    );

    if (!directedToAiko) {
      memory.addMessage(
        groupId,
        "user",
        `${message.pushName || "Anggota grup"}: ${text}`
      );
      return;
    }

    const userMessage = `${message.pushName || "Anggota grup"}: ${text}`;
    if (!config.openAiApiKey) {
      memory.addMessage(groupId, "user", userMessage);
      console.error(
        "[Aiko] Pesan mention diterima, tetapi API key OpenAI belum tersedia."
      );
      return;
    }

    const answer = await askAiko(userMessage, { history });
    await socket.sendMessage(groupId, { text: answer }, { quoted: message });
    memory.addMessage(groupId, "user", userMessage);
    memory.addMessage(groupId, "assistant", answer);
  };
}

module.exports = { createMessageHandler };
