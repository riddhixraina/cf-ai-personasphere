import type { VectorizeIndex } from '@cloudflare/workers-types';

export class VectorizeService {
  constructor(private index: VectorizeIndex) {}

  async upsertPersonaEmbedding(
    persona_id: string,
    embedding: number[],
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.index.upsert([
      {
        id: persona_id,
        values: embedding,
        metadata: {
          type: 'persona',
          persona_id,
          ...metadata,
        },
      },
    ]);
  }

  async upsertInteractionEmbedding(
    interaction_id: string,
    embedding: number[],
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.index.upsert([
      {
        id: interaction_id,
        values: embedding,
        metadata: {
          type: 'interaction',
          interaction_id,
          ...metadata,
        },
      },
    ]);
  }

  async searchSimilar(
    queryEmbedding: number[],
    topK = 10,
    filter?: { type?: string; [key: string]: any }
  ): Promise<Array<{ id: string; score: number; metadata?: any }>> {
    const options: any = { topK };
    if (filter) {
      options.filter = filter;
    }

    const results = await this.index.query(queryEmbedding, options);

    return results.matches.map((match) => ({
      id: match.id,
      score: match.score,
      metadata: match.metadata,
    }));
  }

  async findSimilarPersonas(
    queryEmbedding: number[],
    topK = 5
  ): Promise<Array<{ persona_id: string; score: number }>> {
    const results = await this.searchSimilar(queryEmbedding, topK, { type: 'persona' });
    return results.map((r) => ({
      persona_id: r.id,
      score: r.score,
    }));
  }

  async findSimilarInteractions(
    queryEmbedding: number[],
    topK = 10
  ): Promise<Array<{ interaction_id: string; score: number }>> {
    const results = await this.searchSimilar(queryEmbedding, topK, { type: 'interaction' });
    return results.map((r) => ({
      interaction_id: r.id,
      score: r.score,
    }));
  }
}

// Helper function to generate embeddings using Workers AI
export async function generateEmbedding(text: string, ai?: any): Promise<number[]> {
  // Use Workers AI embedding model if available
  if (ai) {
    try {
      // Use BGE base model (384 dimensions) - free and fast
      const response = await ai.run('@cf/baai/bge-base-en-v1.5', {
        text: [text],
      });
      return response.data[0];
    } catch (error) {
      console.error('Workers AI embedding error:', error);
      // Fallback to hash-based embedding
    }
  }

  // Fallback: simple hash-based vector (for development/testing)
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  const hashArray = Array.from(new Uint8Array(hash));
  // Normalize to 384 dimensions (matches BGE base model)
  const embedding = new Array(384).fill(0);
  hashArray.forEach((byte, i) => {
    embedding[i % 384] += byte / 255;
  });
  // Normalize
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
  return embedding.map((val) => val / magnitude);
}

