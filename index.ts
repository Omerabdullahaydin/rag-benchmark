import { initRagStore } from "./rag/init.js";

async function main() {
  await initRagStore();
  console.log("RAG benchmark project initialized.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
