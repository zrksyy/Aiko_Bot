const OpenAI = require("openai");
const { getConfig } = require("./config");
const { SYSTEM_PROMPT } = require("./personality");

const MAX_HISTORY_MESSAGES = 12;
let cachedClient;

function createClient(apiKey) {
  if (!cachedClient) cachedClient = new OpenAI({ apiKey });
  return cachedClient;
}

function trimResponse(text, maxLength) {
  const answer = text.trim();
  if (answer.length <= maxLength) return answer;

  const shortened = answer.slice(0, maxLength - 1);
  const lastSpace = shortened.lastIndexOf(" ");
  const end = lastSpace > maxLength * 0.7 ? lastSpace : maxLength - 1;
  return `${shortened.slice(0, end).trimEnd()}…`;
}

async function askAiko(message, { history = [], client } = {}) {
  if (typeof message !== "string" || !message.trim()) {
    throw new TypeError("Pesan untuk Aiko harus berupa teks yang tidak kosong.");
  }

  const config = getConfig();
  const apiKey = config.openAiApiKey;
  if (!client && !apiKey) {
    throw new Error(
      "OPENAI_API_KEY belum dikonfigurasi. Isi API key OpenAI di file .env untuk mengaktifkan AI."
    );
  }

  const aiClient = client || createClient(apiKey);
  const recentHistory = history
    .filter(
      (item) =>
        item &&
        (item.role === "user" || item.role === "assistant") &&
        typeof item.content === "string" &&
        item.content.trim()
    )
    .slice(-MAX_HISTORY_MESSAGES)
    .map(({ role, content }) => ({ role, content: content.trim() }));

  const response = await aiClient.responses.create({
    model: config.openAiModel,
    instructions: SYSTEM_PROMPT,
    input: [...recentHistory, { role: "user", content: message.trim() }],
    max_output_tokens: 700,
  });

  if (typeof response.output_text !== "string" || !response.output_text.trim()) {
    throw new Error("OpenAI tidak mengembalikan jawaban teks untuk pesan ini.");
  }

  return trimResponse(response.output_text, config.maxResponseChars);
}

module.exports = { askAiko, trimResponse };
