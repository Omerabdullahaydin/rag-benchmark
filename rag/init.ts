import path from "node:path";
import { existsSync, writeFileSync, readFileSync } from "node:fs";
import { loadPdfPages } from "./loader.js";
import { splitTextIntoChunks } from "./splitter.js";
import { OllamaEmbeddingsClient } from "./embeddings.js";
import { LocalVectorStore, ParentDocument, DocumentChunk } from "./store.js";
import { tokenize, buildTermFrequencies } from "./utils.js";

const PDF_PATH = path.resolve(process.env.PDF_PATH ?? "./pdfs/textbook_full.pdf");
const STORE_PATH = path.resolve("./rag/store.json");
const CHUNK_SIZE = 1000;
const CHUNK_OVERLAP = 200;
const BATCH_SIZE = 16;

let cachedStore: LocalVectorStore | null = null;

export async function initRagStore() {
  if (existsSync(STORE_PATH)) {
    console.log("RAG store already exists.");
    return;
  }

  if (!existsSync(PDF_PATH)) {
    throw new Error(
      `PDF not found: ${PDF_PATH}. Place the textbook PDF at this path and rerun the benchmark.`,
    );
  }

  const pages = await loadPdfPages(PDF_PATH);
  const embeddingClient = new OllamaEmbeddingsClient();
  const parentDocuments: Record<string, ParentDocument> = {};
  const chunks: DocumentChunk[] = [];

  for (const page of pages) {
    const parentId = `page-${page.pageNumber}`;
    parentDocuments[parentId] = {
      id: parentId,
      text: page.text,
      metadata: { pageNumber: page.pageNumber },
    };

    const pageChunks = splitTextIntoChunks(page.text, CHUNK_SIZE, CHUNK_OVERLAP);
    for (const [index, chunkText] of pageChunks.entries()) {
      const tokens = tokenize(chunkText);
      chunks.push({
        id: `${parentId}-chunk-${index + 1}`,
        text: chunkText,
        embedding: [],
        metadata: {
          pageNumber: page.pageNumber,
          parentId,
        },
        tokens,
        termFrequencies: buildTermFrequencies(tokens),
      });
    }
  }

  for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
    const batch = chunks.slice(i, i + BATCH_SIZE);
    const embeddings = await embeddingClient.embedTexts(batch.map((chunk) => chunk.text));
    batch.forEach((chunk, index) => {
      chunk.embedding = embeddings[index];
    });
  }

  const store = new LocalVectorStore(chunks, parentDocuments);
  writeFileSync(STORE_PATH, JSON.stringify(store.serialize(), null, 2));
  cachedStore = store;
  console.log("RAG store created with", chunks.length, "chunks.");
}

export async function loadRagStore() {
  if (cachedStore) {
    return cachedStore;
  }

  if (!existsSync(STORE_PATH)) {
    throw new Error("RAG store does not exist. Run initRagStore() first.");
  }

  const rawText = readFileSync(STORE_PATH, "utf8");
  try {
    const raw = JSON.parse(rawText);
    cachedStore = LocalVectorStore.deserialize(raw);
    return cachedStore;
  } catch (error) {
    console.error(`Failed to parse store.json at ${STORE_PATH}`);
    console.error(`File length: ${rawText.length}`);
    console.error(`First 200 chars: ${rawText.slice(0, 200)}`);
    console.error(`Last 200 chars: ${rawText.slice(-200)}`);
    throw error;
  }
}
