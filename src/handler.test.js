const assert = require("node:assert/strict");
const { test } = require("node:test");
const { createMessageHandler } = require("./handler");
const { GroupMemory } = require("./memory");

const BOT_JID = "6281234567890:4@s.whatsapp.net";
const GROUP_JID = "123456789@g.us";

function createMessage(text, contextInfo = {}, fromMe = false) {
  return {
    key: { remoteJid: GROUP_JID, fromMe },
    pushName: "Rani",
    message: { extendedTextMessage: { text, contextInfo } },
  };
}

test("message handler stores group context but only answers direct mentions", async () => {
  const memory = new GroupMemory();
  const sent = [];
  const requests = [];
  const socket = {
    user: { id: BOT_JID },
    sendMessage: async (...args) => sent.push(args),
  };
  const handleMessage = createMessageHandler({
    config: { openAiApiKey: "test-key" },
    memory,
    askAiko: async (...args) => {
      requests.push(args);
      return "Yare yare, ini jawabannya.";
    },
  });

  await handleMessage(socket, createMessage("pesan biasa"));
  assert.equal(sent.length, 0);
  assert.equal(requests.length, 0);

  const mentionedMessage = createMessage("@Aiko jelaskan PBO", {
    mentionedJid: ["6281234567890@s.whatsapp.net"],
  });
  await handleMessage(socket, mentionedMessage);

  assert.equal(requests.length, 1);
  assert.deepEqual(requests[0][1].history, [
    { role: "user", content: "Rani: pesan biasa" },
  ]);
  assert.equal(sent.length, 1);
  assert.equal(sent[0][0], GROUP_JID);
  assert.deepEqual(sent[0][1], { text: "Yare yare, ini jawabannya." });
  assert.equal(sent[0][2].quoted, mentionedMessage);
});

test("message handler ignores direct messages and messages from Aiko", async () => {
  let requested = false;
  const handleMessage = createMessageHandler({
    config: { openAiApiKey: "test-key" },
    memory: new GroupMemory(),
    askAiko: async () => {
      requested = true;
      return "jawaban";
    },
  });
  const socket = {
    user: { id: BOT_JID },
    sendMessage: async () => {},
  };

  await handleMessage(socket, {
    key: { remoteJid: "6281111111111@s.whatsapp.net" },
    message: { conversation: "@Aiko halo" },
  });
  await handleMessage(socket, createMessage("@Aiko halo", {
    mentionedJid: ["6281234567890@s.whatsapp.net"],
  }, true));

  assert.equal(requested, false);
});
