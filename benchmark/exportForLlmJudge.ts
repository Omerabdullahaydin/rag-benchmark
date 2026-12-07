import path from "node:path";
import { fileURLToPath } from "node:url";
import { questions } from "./questions.js";
import { RAG } from "../rag/chatbot.js";
import { NaiveRAG } from "../rag/strategies/naiveRag.js";
import { HybridRAG } from "../rag/strategies/hybridRag.js";
import { AdvancedRAG } from "../rag/strategies/advancedRag.js";
import { ParentDocumentRAG } from "../rag/strategies/parentDocumentRag.js";
import { AgenticRAG } from "../rag/strategies/agenticRag.js";
import { initRagStore } from "../rag/init.js";
import { writeCsv } from "./csvUtils.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = path.join(__dirname, "..", "llm-judge");

const CATEGORY_MAP: Record<string, string> = {
  "Direct Questions": "Direct",
  "Semantic / Paraphrase Questions": "Semantic",
  "Comparison Questions": "Comparison",
  "Multi-hop Questions": "Multi-hop",
  "Hallucination Tests": "Hallucination",
  "Pseudocode Extraction": "Pseudocode",
};

async function main() {
  const questionRows = questions.map((q) => [
    q.id,
    CATEGORY_MAP[q.category] ?? q.category,
    q.text,
    q.expected,
  ]);
  writeCsv(path.join(OUTPUT_DIR, "questions.csv"), ["id", "category", "question", "expected_answer"], questionRows);
  console.log(`questions.csv yazildi (${questionRows.length} satir).`);

  await initRagStore();

  const rags: RAG[] = [
    new NaiveRAG(),
    new HybridRAG(),
    new AdvancedRAG(),
    new ParentDocumentRAG(),
    new AgenticRAG(),
  ];

  const answerRows: (string | number)[][] = [];

  for (const rag of rags) {
    console.log(`\n=== ${rag.id} ===`);
    for (let i = 0; i < questions.length; i++) {
      const question = questions[i];
      const response = await rag.ask(question.text);
      answerRows.push([question.id, rag.id, response.answer]);
      console.log(`${rag.id} - Q${question.id} (${i + 1}/${questions.length})`);
    }
  }

  writeCsv(
    path.join(OUTPUT_DIR, "rag_answers.csv"),
    ["question_id", "architecture", "rag_answer"],
    answerRows,
  );
  console.log(`\nrag_answers.csv yazildi (${answerRows.length} satir).`);
}

main().catch((error) => {
  console.error("Export basarisiz:", error);
  process.exit(1);
});
