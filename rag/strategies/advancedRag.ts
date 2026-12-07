import { RAG, RAGResponse } from "../chatbot.js";
import { retrieveTopChunks, generateAnswer } from "../ragService.js";

export class AdvancedRAG implements RAG {
  id = "Advanced RAG";

  async ask(question: string): Promise<RAGResponse> {
    const start = Date.now();
    const chunks = await retrieveTopChunks(question, 7);
    const { answer, context } = await generateAnswer(
      question,
      chunks,
      "Use the PDF chunks to answer precisely. Prefer exact phrasing from the document when possible.",
    );

    return {
      answer,
      retrievedContext: context,
      latencyMs: Date.now() - start,
      tokenUsage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
    };
  }
}
