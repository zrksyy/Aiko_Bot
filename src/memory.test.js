const assert = require("node:assert/strict");
const { test } = require("node:test");
const { GroupMemory } = require("./memory");

test("group memory is isolated and bounded per group", () => {
  const memory = new GroupMemory({ maxMessagesPerGroup: 2, maxGroups: 3 });
  memory.addMessage("group-a", "user", "pertanyaan lama");
  memory.addMessage("group-a", "assistant", "jawaban lama");
  memory.addMessage("group-a", "user", "pesan baru");
  memory.addMessage("group-b", "user", "konteks lain");

  assert.deepEqual(memory.getHistory("group-a"), [
    { role: "assistant", content: "jawaban lama" },
    { role: "user", content: "pesan baru" },
  ]);
  assert.deepEqual(memory.getHistory("group-b"), [
    { role: "user", content: "konteks lain" },
  ]);
});

test("group memory evicts the least recently used group", () => {
  const memory = new GroupMemory({ maxGroups: 2 });
  memory.addMessage("group-a", "user", "A");
  memory.addMessage("group-b", "user", "B");
  memory.getHistory("group-a");
  memory.addMessage("group-c", "user", "C");

  assert.deepEqual(memory.getHistory("group-b"), []);
  assert.equal(memory.getHistory("group-a").length, 1);
});
