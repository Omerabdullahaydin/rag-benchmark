export interface RAG {
  id: string;
  ask(question: string): Promise<RAGResponse>;
}

export interface RAGResponse {
  answer: string;
  retrievedContext?: string;
  retrievalScore?: number;
  latencyMs: number;
  tokenUsage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}
