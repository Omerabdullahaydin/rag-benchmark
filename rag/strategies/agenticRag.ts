import { RAG, RAGResponse } from "../chatbot.js";
import { retrieveTopChunks, generateAnswer } from "../ragService.js";
import { OllamaLLM } from "../llm.js";

const verifierLLM = new OllamaLLM();

async function isGrounded(question: string, context: string, answer: string): Promise<boolean> {
  if (!context) return false;

  const checkPrompt = `You are verifying whether an answer is fully supported by the given context. Do not answer the question yourself -- only judge the existing answer.

Context:
${context}

Question: ${question}
Answer: ${answer}

Is every claim in the answer directly supported by the context above, with nothing invented? Respond with exactly one word: YES or NO.`;

  const verdict = await verifierLLM.generate(checkPrompt);
  return verdict.trim().toUpperCase().startsWith("YES");
}

export class AgenticRAG implements RAG {
  id = "Agentic RAG";

  async ask(question: string): Promise<RAGResponse> {
    const start = Date.now();

    const chunks = await retrieveTopChunks(question, 5);
    let { answer, context } = await generateAnswer(
      question,
      chunks,
      "Review the retrieved PDF chunks and answer based only on those contents. Do not hallucinate or add outside knowledge.",
    );

    const grounded = await isGrounded(question, context, answer);
    if (!grounded) {
      const widerChunks = await retrieveTopChunks(question, 10);
      const retry = await generateAnswer(
        question,
        widerChunks,
        "Your previous answer could not be verified against the retrieved context. Re-answer using ONLY these expanded PDF excerpts. If the answer is genuinely not present here either, say so explicitly instead of guessing.",
      );
      answer = retry.answer;
      context = retry.context;
    }

    return {
      answer,
      retrievedContext: context,
      latencyMs: Date.now() - start,
      tokenUsage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
    };
  }
}
