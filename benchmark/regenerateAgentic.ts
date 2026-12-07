import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { questions } from "./questions.js";
import { AgenticRAG } from "../rag/strategies/agenticRag.js";
import { initRagStore } from "../rag/init.js";
import { writeCsv, parseCsv } from "./csvUtils.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RAG_ANSWERS_FILE = path.join(__dirname, "..", "llm-judge", "rag_answers.csv");
const ARCHITECTURE = "Agentic RAG";

async function main() {
  await initRagStore();

  const existing = parseCsv(fs.readFileSync(RAG_ANSWERS_FILE, "utf-8")) as {
    question_id: string;
    architecture: string;
    rag_answer: string;
  }[];

  const kept = existing.filter((row) => row.architecture !== ARCHITECTURE);

  const rag = new AgenticRAG();
  const newRows: (string | number)[][] = [];

  console.log(`${ARCHITECTURE} yeniden uretiliyor (yeni self-check + retry mantigiyla)...`);
  for (let i = 0; i < questions.length; i++) {
    const question = questions[i];
    const response = await rag.ask(question.text);
    newRows.push([question.id, ARCHITECTURE, response.answer]);
    console.log(`${ARCHITECTURE} - Q${question.id} (${i + 1}/${questions.length})`);
  }

  const mergedRows = [
    ...kept.map((row) => [row.question_id, row.architecture, row.rag_answer]),
    ...newRows,
  ];

  writeCsv(RAG_ANSWERS_FILE, ["question_id", "architecture", "rag_answer"], mergedRows);
  console.log(`\nrag_answers.csv guncellendi. Toplam satir: ${mergedRows.length} (${ARCHITECTURE}: ${newRows.length} yeni).`);
}

main().catch((error) => {
  console.error("Yeniden uretim basarisiz:", error);
  process.exit(1);
});
