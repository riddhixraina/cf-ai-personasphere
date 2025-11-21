/**
 * Document Processing and Semantic Chunking Service
 * Processes documents, extracts text, and creates semantic chunks for RAG
 */

export interface DocumentChunk {
  chunk_id: string;
  content: string;
  metadata: {
    source: string;
    chunk_index: number;
    start_char: number;
    end_char: number;
    tokens?: number;
  };
  embedding?: number[];
}

export class DocumentProcessor {
  private readonly CHUNK_SIZE = 500; // characters per chunk
  private readonly CHUNK_OVERLAP = 50; // overlap between chunks

  /**
   * Process a text document and create semantic chunks
   */
  async processDocument(
    content: string,
    source: string,
    generateEmbeddings?: (text: string) => Promise<number[]>
  ): Promise<DocumentChunk[]> {
    // Clean and normalize text
    const cleanedText = this.cleanText(content);

    // Split into chunks with overlap
    const chunks = this.createChunks(cleanedText, source);

    // Generate embeddings if function provided
    if (generateEmbeddings) {
      for (const chunk of chunks) {
        try {
          chunk.embedding = await generateEmbeddings(chunk.content);
        } catch (error) {
          console.error('Failed to generate embedding for chunk:', error);
        }
      }
    }

    return chunks;
  }

  /**
   * Clean and normalize text content
   */
  private cleanText(text: string): string {
    return text
      .replace(/\s+/g, ' ') // Normalize whitespace
      .replace(/\n{3,}/g, '\n\n') // Max 2 consecutive newlines
      .trim();
  }

  /**
   * Create semantic chunks with overlap
   */
  private createChunks(text: string, source: string): DocumentChunk[] {
    const chunks: DocumentChunk[] = [];
    let startIndex = 0;
    let chunkIndex = 0;

    while (startIndex < text.length) {
      const endIndex = Math.min(startIndex + this.CHUNK_SIZE, text.length);
      
      // Try to break at sentence boundaries
      let actualEnd = endIndex;
      if (endIndex < text.length) {
        const sentenceEnd = text.lastIndexOf('.', endIndex);
        const paragraphEnd = text.lastIndexOf('\n', endIndex);
        actualEnd = Math.max(sentenceEnd, paragraphEnd, endIndex - 100);
        if (actualEnd < startIndex) actualEnd = endIndex;
      }

      const chunkContent = text.slice(startIndex, actualEnd).trim();

      if (chunkContent.length > 0) {
        chunks.push({
          chunk_id: `${source}-chunk-${chunkIndex}`,
          content: chunkContent,
          metadata: {
            source,
            chunk_index: chunkIndex,
            start_char: startIndex,
            end_char: actualEnd,
            tokens: this.estimateTokens(chunkContent),
          },
        });

        chunkIndex++;
      }

      // Move start index with overlap
      startIndex = actualEnd - this.CHUNK_OVERLAP;
      if (startIndex < 0) startIndex = actualEnd;
    }

    return chunks;
  }

  /**
   * Estimate token count (rough approximation)
   */
  private estimateTokens(text: string): number {
    // Rough estimate: ~4 characters per token
    return Math.ceil(text.length / 4);
  }

  /**
   * Process a URL and extract text content
   */
  async processURL(url: string, generateEmbeddings?: (text: string) => Promise<number[]>): Promise<DocumentChunk[]> {
    try {
      const response = await fetch(url);
      const html = await response.text();

      // Simple HTML text extraction (in production, use a proper HTML parser)
      const textContent = this.extractTextFromHTML(html);

      return this.processDocument(textContent, url, generateEmbeddings);
    } catch (error) {
      console.error('Failed to process URL:', error);
      return [];
    }
  }

  /**
   * Extract text content from HTML (simplified)
   */
  private extractTextFromHTML(html: string): string {
    // Remove script and style tags
    let text = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
    text = text.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');

    // Remove HTML tags
    text = text.replace(/<[^>]+>/g, ' ');

    // Decode HTML entities
    text = text.replace(/&nbsp;/g, ' ');
    text = text.replace(/&amp;/g, '&');
    text = text.replace(/&lt;/g, '<');
    text = text.replace(/&gt;/g, '>');
    text = text.replace(/&quot;/g, '"');
    text = text.replace(/&#39;/g, "'");

    return text.trim();
  }

  /**
   * Find relevant chunks for a query using semantic similarity
   */
  findRelevantChunks(
    query: string,
    chunks: DocumentChunk[],
    queryEmbedding: number[],
    topK = 5
  ): DocumentChunk[] {
    if (!queryEmbedding || chunks.length === 0) {
      return chunks.slice(0, topK);
    }

    // Calculate cosine similarity for each chunk
    const scoredChunks = chunks
      .filter((chunk) => chunk.embedding)
      .map((chunk) => ({
        chunk,
        score: this.cosineSimilarity(queryEmbedding, chunk.embedding!),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)
      .map((item) => item.chunk);

    return scoredChunks;
  }

  /**
   * Calculate cosine similarity between two vectors
   */
  private cosineSimilarity(vecA: number[], vecB: number[]): number {
    if (vecA.length !== vecB.length) return 0;

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }

    const denominator = Math.sqrt(normA) * Math.sqrt(normB);
    return denominator === 0 ? 0 : dotProduct / denominator;
  }
}


