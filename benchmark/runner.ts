import { questions } from "./questions.js";
import { evaluateAnswer, evaluateRetrieval } from "./evaluator.js";
import { RAG } from "../rag/chatbot.js";
import { NaiveRAG } from "../rag/strategies/naiveRag.js";
import { HybridRAG } from "../rag/strategies/hybridRag.js";
import { AdvancedRAG } from "../rag/strategies/advancedRag.js";
import { ParentDocumentRAG } from "../rag/strategies/parentDocumentRag.js";
import { AgenticRAG } from "../rag/strategies/agenticRag.js";
import { initRagStore } from "../rag/init.js";

async function runBenchmark() {
  await initRagStore();

  const rags: RAG[] = [
    new NaiveRAG(),
    new HybridRAG(),
    new AdvancedRAG(),
    new ParentDocumentRAG(),
    new AgenticRAG(),
  ];

  const summary: Record<string, Record<string, { correct: number; total: number }>> = {};

  for (const rag of rags) {
    console.log(`\n=== ${rag.id} ===`);
    summary[rag.id] = {};
    let currentCategory = "";

    for (const question of questions) {
      if (question.category !== currentCategory) {
        currentCategory = question.category;
        console.log(`\n--- ${currentCategory} ---`);
      }

      const response = await rag.ask(question.text);
      const generationOk = evaluateAnswer(response.answer, question.expected) === 1;
      const retrievalOk = evaluateRetrieval(response.retrievedContext ?? "", question.retrievalTerms, question.retrievalMode);

      let line = `Q${question.id}: R:${retrievalOk ? "✓" : "✗"} G:${generationOk ? "✓" : "✗"}`;
      if (retrievalOk && !generationOk) {
        const snippet = response.answer.replace(/\s+/g, " ").trim().slice(0, 100);
        line += ` — retrieval doğruydu ama cevap yanlış: "${snippet}"`;
      }
      console.log(line);

      const categoryStats = summary[rag.id][question.category] ?? { correct: 0, total: 0 };
      categoryStats.total += 1;
      if (generationOk) categoryStats.correct += 1;
      summary[rag.id][question.category] = categoryStats;
    }
  }

  console.log("\n=== SUMMARY ===");
  for (const rag of rags) {
    const parts = Object.entries(summary[rag.id]).map(([category, { correct, total }]) => {
      const pct = Math.round((correct / total) * 100);
      return `${category}: ${correct}/${total} (${pct}%)`;
    });
    console.log(`${rag.id} — ${parts.join(", ")}`);
  }
}

runBenchmark().catch((error) => {
  console.error("Benchmark failed:", error.message || error);
  console.error(error.stack || error);
  process.exit(1);
});
