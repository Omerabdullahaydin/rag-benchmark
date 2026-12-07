export interface EvaluationResult {
  questionId: number;
  ragId: string;
  score: number;
  answer: string;
  expected: string;
  latencyMs: number;
  tokenUsage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

function normalizeText(text: string): string {
  return text
    .replace(/[\r\t]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function tokenize(text: string): string[] {
  return normalizeText(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

export function evaluateAnswer(answer: string, expected: string): number {
  const normalizedAnswer = normalizeText(answer);
  const normalizedExpected = normalizeText(expected);

  if (!normalizedAnswer || !normalizedExpected) {
    return 0;
  }

  if (normalizedAnswer.includes(normalizedExpected) || normalizedExpected.includes(normalizedAnswer)) {
    return 1;
  }

  const expectedTokens = tokenize(normalizedExpected);
  const answerTokens = new Set(tokenize(normalizedAnswer));
  const matchedCount = expectedTokens.filter((token) => answerTokens.has(token)).length;

  if (expectedTokens.length === 0) {
    return 0;
  }

  return matchedCount / expectedTokens.length > 0.6 ? 1 : 0;
}

function termMatches(context: string, contextTokens: Set<string>, term: string): boolean {
  // Notation-like terms (A*, f(n), ...) lose their meaning once tokenized, so they're
  // matched as substrings instead of via the word-token set used for plain phrases.
  if (/[^a-zA-Z0-9\s-]/.test(term)) {
    return normalizeText(context).includes(normalizeText(term));
  }
  const termTokens = tokenize(term);
  return termTokens.length > 0 && termTokens.every((token) => contextTokens.has(token));
}

export function evaluateRetrieval(context: string, terms: string[], mode: "contains" | "absent" = "contains"): boolean {
  if (terms.length === 0) return true;
  const contextTokens = new Set(tokenize(context));
  const hasAnyTerm = terms.some((term) => termMatches(context, contextTokens, term));
  return mode === "absent" ? !hasAnyTerm : hasAnyTerm;
}

export function summarizeBenchmark(results: EvaluationResult[]) {
  const grouped = results.reduce((acc, result) => {
    if (!acc[result.ragId]) acc[result.ragId] = [];
    acc[result.ragId].push(result);
    return acc;
  }, {} as Record<string, EvaluationResult[]>);

  return Object.entries(grouped).map(([ragId, ragResults]) => {
    const total = ragResults.reduce((sum, r) => sum + r.score, 0);
    const maxScore = ragResults.length;
    const avgQuality = ragResults.length ? total / ragResults.length : 0;
    const avgLatency = ragResults.reduce((sum, r) => sum + r.latencyMs, 0) / Math.max(1, ragResults.length);
    const avgTokens = ragResults.reduce((sum, r) => sum + (r.tokenUsage?.totalTokens ?? 0), 0) / Math.max(1, ragResults.length);
    const retrievalSuccess = ragResults.filter((r) => r.score >= 0.5).length / Math.max(1, ragResults.length);

    return {
      ragId,
      total,
      maxScore,
      successRate: retrievalSuccess,
      averageQuality: avgQuality,
      averageLatencyMs: avgLatency,
      averageTokens: avgTokens,
      questionCount: ragResults.length,
    };
  });
}
