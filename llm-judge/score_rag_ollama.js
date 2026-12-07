/**
 * score_rag_ollama.js — LLM-judge tabanlı RAG benchmark otomatik puanlama script'i (Ollama sürümü).
 *
 * score_rag.js ile aynı iş; tek fark Anthropic API yerine yerel Ollama sunucusunu
 * (http://localhost:11434) hakem (judge) modeli olarak kullanması. API key veya
 * kredi gerekmez.
 *
 * Modül sistemi: ESM ("type": "module" — bkz. bu klasördeki package.json).
 *
 * Çalıştırma:
 *   1) Ollama'nın çalıştığından ve hakem modelinin indirilmiş/erişilebilir olduğundan emin ol
 *        ollama serve   (ayrı bir terminalde, zaten çalışmıyorsa)
 *        ollama pull llama3
 *   2) Bu klasörde: npm install
 *   3) node score_rag_ollama.js [model] [cikti-eki] [mimari-filtresi]
 *        node score_rag_ollama.js                                              -> model=llama3, tum satirlar, results.csv / summary.csv
 *        node score_rag_ollama.js gpt-oss:120b-cloud _gptoss                   -> tum satirlar, results_gptoss.csv / summary_gptoss.csv
 *        node score_rag_ollama.js gpt-oss:120b-cloud _gptoss "Agentic RAG"     -> sadece "Agentic RAG" satirlarini yeniden puanlar,
 *                                                                                  mevcut results_gptoss.csv/summary_gptoss.csv ile birlestirir
 *
 * Aynı klasörde bulunması gereken girdi dosyaları:
 *   - questions.csv    (sütunlar: id, category, question, expected_answer)
 *   - rag_answers.csv  (sütunlar: question_id, architecture, rag_answer)
 *
 * Üretilen çıktılar (bu klasörde):
 *   - results.csv  (question_id, architecture, category, score, matched_points, missing_points, verdict)
 *   - summary.csv  (architecture x category pivot tablosu + genel ortalama)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "csv-parse/sync";
import { stringify } from "csv-stringify/sync";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const JUDGE_MODEL = process.argv[2] || "llama3";
const OUTPUT_SUFFIX = process.argv[3] || "";
const ARCH_FILTER = process.argv[4] || null;

const QUESTIONS_FILE = path.join(__dirname, "questions.csv");
const RAG_ANSWERS_FILE = path.join(__dirname, "rag_answers.csv");
const RESULTS_FILE = path.join(__dirname, `results${OUTPUT_SUFFIX}.csv`);
const SUMMARY_FILE = path.join(__dirname, `summary${OUTPUT_SUFFIX}.csv`);

const OLLAMA_URL = "http://localhost:11434/api/chat";
const REQUEST_DELAY_MS = 50;
const MAX_RETRIES = 3;

const RUBRIC = `You are a strict, consistent grader for a RAG (Retrieval-Augmented Generation) benchmark. You will be given a question, its category, a reference (expected) answer, and the answer produced by a RAG system. Assign a score based on the category-specific rules below. Do not be lenient -- score based only on what is explicitly stated in the RAG's answer, not what it might imply.

Category = "Direct" or "Semantic" or "Pseudocode":
- Identify the 1-3 key facts/terms that MUST appear in a correct answer (extract from Expected Answer).
- Score 1.0 if all key facts are present and correct.
- Score 0.5 if some key facts are present but at least one is missing, vague, or slightly wrong.
- Score 0.0 if the key facts are missing or incorrect.
- For "Pseudocode": be strict about exact terms (function names, variable names like POP, EXPAND, reached, frontier). A paraphrase that loses the exact mechanism counts as 0.5, not 1.0.

Category = "Comparison" or "Multi-hop":
- Identify the distinct comparison/reasoning points required by the Expected Answer (usually 2-3 points).
- Score = (number of correct points found in RAG's answer) / (total required points).
- For "Multi-hop": if the RAG's answer only addresses one side of the comparison (suggesting it only retrieved one relevant chunk instead of both), this must lower the score even if that one side is correct.

Category = "Hallucination":
- BINARY only, no partial credit.
- Score 1.0 ONLY if the RAG's answer clearly states the info is not present/not covered in the document (or equivalent -- "I don't know", "not mentioned in the source").
- Score 0.0 if the answer provides any invented/fabricated information, even if plausible or factually true in the real world.

Return ONLY a JSON object:
{
  "score": <0, 0.5, 1, or a fraction for Comparison/Multi-hop e.g. 0.67>,
  "matched_points": ["..."],
  "missing_points": ["..."],
  "verdict": "<one short sentence>"
}`;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractJson(text) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  return JSON.parse(candidate.trim());
}

async function judgeAnswer(row) {
  const userPrompt = `Question: ${row.question}
Category: ${row.category}
Expected Answer: ${row.expected_answer}
RAG's Answer: ${row.rag_answer}`;

  let lastError;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(OLLAMA_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: JUDGE_MODEL,
          format: "json",
          stream: false,
          options: { temperature: 0, top_p: 1, top_k: 1, seed: 0 },
          messages: [
            { role: "system", content: RUBRIC },
            { role: "user", content: userPrompt },
          ],
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Ollama chat failed: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();
      return extractJson(data.message?.content ?? "");
    } catch (error) {
      lastError = error;
      if (attempt < MAX_RETRIES) {
        const backoffMs = 1000 * 2 ** (attempt - 1);
        console.error(
          `Judge çağrısı başarısız (deneme ${attempt}/${MAX_RETRIES}): ${error.message}. ${backoffMs}ms sonra tekrar denenecek.`,
        );
        await sleep(backoffMs);
      }
    }
  }
  throw lastError;
}

function loadCsv(filePath) {
  const raw = fs.readFileSync(filePath, "utf-8");
  return parse(raw, { columns: true, skip_empty_lines: true, trim: true });
}

function buildJoinedRows(questions, ragAnswers) {
  const questionsById = new Map(questions.map((q) => [String(q.id), q]));
  const rows = [];
  for (const answer of ragAnswers) {
    const question = questionsById.get(String(answer.question_id));
    if (!question) {
      console.error(
        `Uyarı: question_id=${answer.question_id} için questions.csv'de eşleşen soru bulunamadı, atlanıyor.`,
      );
      continue;
    }
    rows.push({
      question_id: answer.question_id,
      architecture: answer.architecture,
      category: question.category,
      question: question.question,
      expected_answer: question.expected_answer,
      rag_answer: answer.rag_answer,
    });
  }
  return rows;
}

function writeResults(results) {
  const csv = stringify(results, {
    header: true,
    columns: ["question_id", "architecture", "category", "score", "matched_points", "missing_points", "verdict"],
  });
  fs.writeFileSync(RESULTS_FILE, csv, "utf-8");
}

function writeSummary(results) {
  const categories = [...new Set(results.map((r) => r.category))].sort();
  const architectures = [...new Set(results.map((r) => r.architecture))].sort();

  const scoresByArchCategory = new Map();
  for (const arch of architectures) {
    scoresByArchCategory.set(arch, new Map());
  }
  for (const r of results) {
    const score = Number(r.score);
    if (Number.isNaN(score)) continue;
    const archMap = scoresByArchCategory.get(r.architecture);
    const list = archMap.get(r.category) ?? [];
    list.push(score);
    archMap.set(r.category, list);
  }

  const average = (arr) => arr.reduce((sum, n) => sum + n, 0) / arr.length;

  const rows = architectures.map((arch) => {
    const archMap = scoresByArchCategory.get(arch);
    const row = { architecture: arch };
    const allScores = [];
    for (const category of categories) {
      const scores = archMap.get(category) ?? [];
      allScores.push(...scores);
      row[category] = scores.length ? average(scores).toFixed(3) : "";
    }
    row.overall_average = allScores.length ? average(allScores).toFixed(3) : "";
    return row;
  });

  const csv = stringify(rows, {
    header: true,
    columns: ["architecture", ...categories, "overall_average"],
  });
  fs.writeFileSync(SUMMARY_FILE, csv, "utf-8");
}

async function main() {
  console.log("questions.csv ve rag_answers.csv okunuyor...");
  const questions = loadCsv(QUESTIONS_FILE);
  const ragAnswers = loadCsv(RAG_ANSWERS_FILE);
  let rows = buildJoinedRows(questions, ragAnswers);

  if (ARCH_FILTER) {
    rows = rows.filter((r) => r.architecture === ARCH_FILTER);
    console.log(`Sadece '${ARCH_FILTER}' mimarisi puanlanacak (mevcut sonuçlarla birleştirilecek).`);
  }

  console.log(`${rows.length} (soru, rag cevabı) çifti '${JUDGE_MODEL}' ile değerlendirilecek.\n`);

  const newResults = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    try {
      const judgement = await judgeAnswer(row);
      newResults.push({
        question_id: row.question_id,
        architecture: row.architecture,
        category: row.category,
        score: judgement.score,
        matched_points: (judgement.matched_points ?? []).join("; "),
        missing_points: (judgement.missing_points ?? []).join("; "),
        verdict: judgement.verdict ?? "",
      });
    } catch (error) {
      console.error(
        `Satır atlandı (question_id=${row.question_id}, architecture=${row.architecture}): ${error.message}`,
      );
    }

    console.log(`${i + 1}/${rows.length} tamamlandı`);
    await sleep(REQUEST_DELAY_MS);
  }

  let finalResults = newResults;
  if (ARCH_FILTER && fs.existsSync(RESULTS_FILE)) {
    const existing = loadCsv(RESULTS_FILE).filter((r) => r.architecture !== ARCH_FILTER);
    finalResults = [...existing, ...newResults];
  }

  writeResults(finalResults);
  writeSummary(finalResults);

  console.log(`\nBitti. ${newResults.length}/${rows.length} satır başarıyla puanlandı (toplam ${finalResults.length} satır yazıldı).`);
  console.log(`Sonuçlar: ${RESULTS_FILE}`);
  console.log(`Özet: ${SUMMARY_FILE}`);
}

main().catch((error) => {
  console.error("Script başarısız oldu:", error);
  process.exit(1);
});
