import { Ollama } from "ollama";

export class OllamaEmbeddingsClient {
  private client = new Ollama();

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
