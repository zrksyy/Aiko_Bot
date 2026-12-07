const path = require("node:path");

require("dotenv").config({
  path: path.resolve(__dirname, "../.env"),
  quiet: true,
});

function getConfig(env = process.env) {
  const parsedResponseLimit = Number.parseInt(env.AIKO_MAX_RESPONSE_CHARS, 10);
  const maxResponseChars =
    Number.isInteger(parsedResponseLimit) && parsedResponseLimit >= 200
      ? Math.min(parsedResponseLimit, 4000)
      : 2500;

  return {
    openAiApiKey: env.OPENAI_API_KEY?.trim() || "",
    openAiModel: env.OPENAI_MODEL?.trim() || "gpt-4.1-mini",
    maxResponseChars,
    authDirectory: path.resolve(__dirname, "../auth_info"),
  };
}

module.exports = { getConfig };
