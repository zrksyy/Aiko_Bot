require("dotenv").config();

const { askAiko } = require("./ai");

async function main() {
  try {
    console.log("\n🤖 AIKO: Mengaktifkan sistem...\n");

    const answer = await askAiko(
      "Halo Aiko! Perkenalkan dirimu kepada grup Informatika."
    );

    console.log("Aiko:", answer);
  } catch (error) {
    console.error("Aiko belum bisa menjawab:", error.message);
    process.exitCode = 1;
  }
}

main();
