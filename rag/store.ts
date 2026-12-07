import { cosineSimilarity } from "./utils.js";

export interface DocumentChunk {
  id: string;
  text: string;
  embedding: number[];
  metadata: {
    pageNumber: number;
    parentId: string;
  };
  tokens: string[];
  termFrequencies: Record<string, number>;
}

export interface ParentDocument {
  id: string;
  text: string;
  metadata: {
    pageNumber: number;
  };
}

export interface LocalVectorStoreData {
  chunks: DocumentChunk[];
  parents: Record<string, ParentDocument>;
}

export class LocalVectorStore {
  constructor(public chunks: DocumentChunk[], public parents: Record<string, ParentDocument>) {}

  search(queryEmbedding: number[], k = 5): DocumentChunk[] {
    return this.chunks
      .map((chunk) => ({
        chunk,
        similarity: cosineSimilarity(queryEmbedding, chunk.embedding),
      }))
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, k)
      .filter((item) => item.similarity > 0)
      .map((item) => item.chunk);
  }

  searchWithParents(queryEmbedding: number[], k = 5): { chunk: DocumentChunk; parent: ParentDocument }[] {
    return this.search(queryEmbedding, k).map((chunk) => ({
      chunk,
      parent: this.parents[chunk.metadata.parentId],
    }));
  }

  serialize(): LocalVectorStoreData {
    return {
      chunks: this.chunks,
      parents: this.parents,
    };
  }

  static deserialize(data: LocalVectorStoreData): LocalVectorStore {
    return new LocalVectorStore(data.chunks, data.parents);
  }
}
