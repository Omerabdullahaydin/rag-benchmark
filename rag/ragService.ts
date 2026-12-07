import { loadRagStore } from "./init.js";
import { OllamaLLM } from "./llm.js";
import { OllamaEmbeddingsClient } from "./embeddings.js";
import { LocalVectorStore, DocumentChunk } from "./store.js";
import { uniqueBy } from "./utils.js";

const embeddingClient = new OllamaEmbeddingsClient();
const llmClient = new OllamaLLM();
let cachedStore: LocalVectorStore | null = null;

export async function getRagStore(): Promise<LocalVectorStore> {
  if (!cachedStore) {
    cachedStore = await loadRagStore();
  }
  return cachedStore;
}

export async function retrieveTopChunks(question: string, k = 5): Promise<DocumentChunk[]> {
  const store = await getRagStore();
  const queryEmbedding = await embeddingClient.embedText(question);
  return store.search(queryEmbedding, k);
}

export async function retrieveTopParentChunks(question: string, k = 5): Promise<{ chunk: DocumentChunk; parent: { id: string; text: string; metadata: { pageNumber: number } } }[]> {
  const store = await getRagStore();
  const queryEmbedding = await embeddingClient.embedText(question);
  return store.searchWithParents(queryEmbedding, k);
}

export function buildContextFromChunks(chunks: DocumentChunk[]): string {
  return chunks
    .map((chunk) => `Page ${chunk.metadata.pageNumber}:
${chunk.text}`)
    .join("\n\n---\n\n");
}

export function buildPrompt(question: string, context: string, instructions: string): string {
  return `${instructions}\n\nContext:\n${context}\n\nQuestion: ${question}\nAnswer:`;
}

export async function generateAnswer(question: string, chunks: DocumentChunk[], instructions: string): Promise<{ answer: string; context: string }> {
  if (chunks.length === 0) {
    return { answer: "I could not find the answer in the provided PDF.", context: "" };
  }

  const context = buildContextFromChunks(chunks);
  const prompt = buildPrompt(question, context, instructions);
  const answer = await llmClient.generate(prompt);
  return { answer, context };
}

export async function generateAnswerFromParentPages(
  question: string,
  parentResults: { chunk: DocumentChunk; parent: { id: string; text: string; metadata: { pageNumber: number } } }[],
  instructions: string,
): Promise<{ answer: string; context: string }> {
  if (parentResults.length === 0) {
    return { answer: "I could not find the answer in the provided PDF.", context: "" };
  }

  const uniqueParents = uniqueBy(parentResults, (item) => item.parent.id);
  const context = uniqueParents
    .map((item) => `Page ${item.parent.metadata.pageNumber}:
${item.parent.text}`)
    .join("\n\n---\n\n");

  const prompt = buildPrompt(question, context, instructions);
  const answer = await llmClient.generate(prompt);
  return { answer, context };
}
