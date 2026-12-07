import { RAG, RAGResponse } from "../chatbot.js";
import { retrieveTopChunks, generateAnswer } from "../ragService.js";

export class NaiveRAG implements RAG {
  id = "Naive RAG";

  async ask(question: string): Promise<RAGResponse> {
    const start = Date.now();
    const chunks = await retrieveTopChunks(question, 3);
    const { answer, context } = await generateAnswer(question, chunks, "Answer the question using the retrieved context.");

    return {
      answer,
      retrievedContext: context,
      latencyMs: Date.now() - start,
      tokenUsage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
    };
  }
}
