# RAG Benchmark: Comparing 5 Retrieval-Augmented Generation Architectures

Which RAG architecture actually answers questions about a document best? This project builds **five RAG architectures behind one common interface** and scores them on the same **40-question, 6-category** test set, using a local LLM (Ollama) and an **LLM-as-a-judge** evaluation.

Built in TypeScript during my software development internship (August 2026).

> 🇹🇷 Türkçe özet aşağıda.

## Results

Scores are averages between 0 and 1, graded by `gpt-oss:120b` acting as the judge.

| Architecture | Direct | Semantic | Comparison | Multi-hop | Hallucination | Pseudocode | **Overall** |
|---|---|---|---|---|---|---|---|
| Advanced RAG | 0.90 | 0.89 | 1.00 | 1.00 | 1.00 | 0.60 | **0.897** |
| Naive RAG | 0.90 | 0.89 | 1.00 | 1.00 | 0.80 | 0.70 | **0.885** |
| Agentic RAG | 0.80 | 0.89 | 1.00 | 0.90 | 1.00 | 0.70 | **0.872** |
| Parent Document RAG | 0.70 | 0.78 | 0.90 | 0.83 | 0.80 | 0.20 | **0.709** |
| Hybrid RAG | 0.75 | 0.78 | 1.00 | 0.83 | 0.60 | 0.10 | **0.697** |

Full per-question verdicts: [`llm-judge/results_gptoss.csv`](llm-judge/results_gptoss.csv).

### What I learned

- **Simple can be enough.** Naive RAG landed within about 0.01 of the best architecture. Extra complexity has to earn its place.
- **Context size matters for precise answers.** The two architectures that answer from whole parent pages (Hybrid, Parent Document) fell far behind on *pseudocode extraction* and *hallucination* questions. Bigger context brought in more noise.
- **A benchmark is only as good as its evaluator.** The first run with a smaller judge model produced scores too close together to tell apart. Switching to a stronger judge, and fixing a bug in the Agentic RAG grounding check, made the differences clear.
- **Same interface, fair comparison.** Every architecture implements the same `ask(question)` method (the Strategy pattern), so the benchmark runner treats them identically.

## Architectures

| Architecture | How it works |
|---|---|
| **Naive RAG** | Embed the question, take the 3 most similar chunks (cosine similarity), answer from them. |
| **Advanced RAG** | Wider retrieval (7 chunks) and a stricter prompt that asks for precise wording from the document. |
| **Hybrid RAG** | Searches small chunks, then answers from the full pages those chunks belong to. |
| **Parent Document RAG** | Same small-chunk search and full-page context as Hybrid, with a prompt that tells the model to say when the answer is not in the document. |
| **Agentic RAG** | After answering, a second LLM call checks whether every claim is supported by the retrieved context. If not, it retries with wider retrieval (10 chunks). |

All five live in [`rag/strategies/`](rag/strategies) and implement the `RAG` interface in [`rag/chatbot.ts`](rag/chatbot.ts).

## Test set

40 questions in 6 categories ([`benchmark/questions.ts`](benchmark/questions.ts)):

| Category | What it tests | Questions |
|---|---|---|
| Direct | The answer is stated directly in the document | 10 |
| Semantic / Paraphrase | Same question, different wording | 9 |
| Comparison | Comparing two concepts | 5 |
| Multi-hop | Combining facts from different places | 5 |
| Hallucination | The answer is *not* in the document; the model should say so | 5 |
| Pseudocode extraction | Pulling exact algorithm steps out of the text | 5 |

## Pipeline

```
PDF ─► pdf-parse (page by page) ─► chunks (1000 chars, 200 overlap)
    ─► nomic-embed-text embeddings (Ollama) ─► local JSON vector store
Question ─► RAG architecture ─► qwen2.5:7b answer (Ollama)
         ─► export answers to CSV ─► LLM judge (Ollama) ─► scores per category
```

## Tech stack

TypeScript · Node.js · Ollama (`qwen2.5:7b`, `nomic-embed-text`, `gpt-oss:120b` as judge) · pdf-parse · LLM-as-a-judge

## Run it yourself

Requirements: Node.js 18+ and [Ollama](https://ollama.com) running locally.

```bash
ollama pull qwen2.5:7b
ollama pull nomic-embed-text

npm install

# The benchmark questions are written for the open UC Berkeley CS 188
# "Introduction to Artificial Intelligence" textbook notes. Download the PDF
# from the course website and save it as pdfs/textbook_full.pdf,
# or point PDF_PATH at any PDF of your own (you will want your own questions then).
PDF_PATH=./pdfs/your.pdf npm run benchmark   # builds the vector store, runs all 5 RAGs

npm run export-llm-judge                      # writes llm-judge/rag_answers.csv

cd llm-judge && npm install
node score_rag_ollama.js gpt-oss:120b-cloud _gptoss   # judge model + output suffix
```

The source PDF and the generated vector store are not included in this repository.

## Project structure

```
rag/
  strategies/      5 RAG architectures (same interface)
  init.ts          PDF loading, chunking, embedding, vector store
  store.ts         Local vector store, cosine similarity search
  splitter.ts      Chunking with overlap
  ragService.ts    Shared retrieval and answer generation
benchmark/
  questions.ts     40 questions in 6 categories
  runner.ts        Runs every architecture on every question
  evaluator.ts     Quick term-overlap scoring
  exportForLlmJudge.ts
llm-judge/
  score_rag_ollama.js   LLM-as-a-judge scoring
  results_gptoss.csv    Per-question verdicts
  summary_gptoss.csv    Category averages
```

---

## 🇹🇷 Türkçe özet

Bu proje, bir belgeye dayalı soru-cevapta hangi RAG mimarisinin daha iyi çalıştığını ölçer. Beş mimari (Naive, Advanced, Hybrid, Parent Document, Agentic) aynı arayüzle kuruldu ve 6 kategoride 40 soruyla, yerelde çalışan bir dil modeli (Ollama) ve "LLM hakem" yöntemiyle puanlandı. En iyi sonucu Advanced RAG verdi (0,897), ama en basit yöntem olan Naive RAG çok yakın çıktı (0,885). Sayfanın tamamını bağlam olarak kullanan yöntemler, kod (pseudocode) çıkarma ve halüsinasyon sorularında belirgin şekilde geride kaldı.

Stajım sırasında (Ağustos 2026) TypeScript ile geliştirdim.

## License

MIT
