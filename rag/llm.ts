import { Ollama } from "ollama";

export class OllamaLLM {
  private client = new Ollama();
  private model = "qwen2.5:7b";

  private async *streamGenerate(model: string, prompt: string): AsyncGenerator<string> {
    const response = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        prompt,
        temperature: 0,
        top_p: 1,
        top_k: 1,
        seed: 0,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Ollama generate failed: ${response.status} ${response.statusText} - ${errorText}`);
    }

    if (!response.body) {
      throw new Error("Missing body from Ollama generate response");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        try {
          const data = JSON.parse(trimmed);
          if (data.response) {
            yield data.response;
          }
        } catch {
          yield trimmed;
        }
      }
    }

    if (buffer.trim()) {
      const trimmed = buffer.trim();
      try {
        const data = JSON.parse(trimmed);
        if (data.response) {
          yield data.response;
        }
      } catch {
        yield trimmed;
      }
    }
  }

  async generate(prompt: string): Promise<string> {
    let result = "";
    for await (const chunk of this.streamGenerate(this.model, prompt)) {
      result += chunk;
    }
    return result.trim();
  }

  async embedText(text: string): Promise<number[]> {
    return this.client.embeddings("nomic-embed-text", text);
  }

  async embedTexts(texts: string[]): Promise<number[][]> {
    const embeddings: number[][] = [];
    for (const text of texts) {
      embeddings.push(await this.embedText(text));
    }
    return embeddings;
  }
}
