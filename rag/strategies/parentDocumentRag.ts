import { RAG, RAGResponse } from "../chatbot.js";
import { retrieveTopParentChunks, generateAnswerFromParentPages } from "../ragService.js";

export class ParentDocumentRAG implements RAG {
  id = "Parent Document RAG";

  async ask(question: string): Promise<RAGResponse> {
    const start = Date.now();
    const results = await retrieveTopParentChunks(question, 5);
    const { answer, context } = await generateAnswerFromParentPages(
      question,
      results,
      "Answer using only the PDF content provided. If the answer cannot be found exactly, say that it is not present in the document.",
    );

    return {
      answer,
      retrievedContext: context,
      latencyMs: Date.now() - start,
      tokenUsage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
    };
  }
}
