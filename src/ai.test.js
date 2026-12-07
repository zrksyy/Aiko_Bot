const assert = require("node:assert/strict");
const { test } = require("node:test");
const { askAiko, trimResponse } = require("./ai");

test("askAiko sends recent context and returns the model response", async () => {
  let request;
  const client = {
    responses: {
      create: async (body) => {
        request = body;
        return { output_text: "Yare yare, tentu saja bisa kubantu." };
      },
    },
  };

  const answer = await askAiko("Tolong jelaskan PBO", {
    client,
    history: [
      { role: "user", content: "Aku sedang belajar pemrograman." },
      { role: "assistant", content: "Yare yare, bagian mana?" },
    ],
  });

  assert.equal(answer, "Yare yare, tentu saja bisa kubantu.");
  assert.deepEqual(request.input, [
    { role: "user", content: "Aku sedang belajar pemrograman." },
    { role: "assistant", content: "Yare yare, bagian mana?" },
    { role: "user", content: "Tolong jelaskan PBO" },
  ]);
  assert.equal(request.model, "gpt-4.1-mini");
  assert.equal(typeof request.instructions, "string");
});

test("askAiko fails clearly when the API key is missing", async () => {
  const originalKey = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;

  try {
    await assert.rejects(
      askAiko("Halo Aiko"),
      /OPENAI_API_KEY belum dikonfigurasi/
    );
  } finally {
    if (originalKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = originalKey;
  }
});

test("askAiko rejects an empty message", async () => {
  await assert.rejects(
    askAiko("  ", { client: {} }),
    /Pesan untuk Aiko harus berupa teks/
  );
});

test("trimResponse respects WhatsApp response length", () => {
  const answer = trimResponse("satu dua tiga empat lima enam", 15);
  assert.ok(answer.length <= 15);
  assert.ok(answer.endsWith("…"));
});
