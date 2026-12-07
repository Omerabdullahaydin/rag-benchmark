import { RAG, RAGResponse } from "../chatbot.js";
import { retrieveTopParentChunks, generateAnswerFromParentPages } from "../ragService.js";

export class HybridRAG implements RAG {
  id = "Hybrid RAG";

  async ask(question: string): Promise<RAGResponse> {
    const start = Date.now();
    const parentResults = await retrieveTopParentChunks(question, 5);
    const { answer, context } = await generateAnswerFromParentPages(
      question,
      parentResults,
      "Answer using only the PDF pages returned from retrieval. If the answer is not contained in the PDF, say so clearly.",
    );

    return {
      answer,
      retrievedContext: context,
      latencyMs: Date.now() - start,
      tokenUsage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
    };
  }
}
