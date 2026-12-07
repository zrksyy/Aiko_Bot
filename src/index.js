const { askAiko } = require("./ai");
const { getConfig } = require("./config");
const { createMessageHandler } = require("./handler");
const { GroupMemory } = require("./memory");
const { startWhatsApp } = require("./whatsapp");

const config = getConfig();
const memory = new GroupMemory();

if (!config.openAiApiKey) {
  console.warn(
    "[Aiko] OPENAI_API_KEY belum diatur; WhatsApp dapat tersambung, tetapi jawaban AI dinonaktifkan."
  );
}

const handleMessage = createMessageHandler({ config, memory, askAiko });

const connection = startWhatsApp({ onMessage: handleMessage });

async function shutdown() {
  await connection.stop();
  process.exitCode = 0;
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
