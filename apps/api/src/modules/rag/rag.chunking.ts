
export interface DocumentChunk {
    content: string;
    chunkIndex: number;
  }

  const CHUNK_SIZE = 1000;
  const CHUNK_OVERLAP = 150;

  function findSplitPosition(text: string, target: number): number {
    const minimum = target - Math.floor(CHUNK_SIZE * 0.3);

    // Prefer paragraph, sentence, or word boundaries.
    const separators = ["\n\n", "\n", ". ", " "];

    for (const separator of separators) {
      const position = text.lastIndexOf(
        separator,
        target
      );

      if (position >= minimum) {
        return position + separator.length;
      }
    }

    return target;
  }

  export function splitDocumentIntoChunks(
    text: string
  ): DocumentChunk[] {
    const cleaned = text.trim();

    if (!cleaned) {
      throw new Error("Cannot split an empty document");
    }

    const chunks: DocumentChunk[] = [];
    let start = 0;

    while (start < cleaned.length) {
      const remaining = cleaned.length - start;

      let end: number;

      if (remaining <= CHUNK_SIZE) {
        end = cleaned.length;
      } else {
        const target = start + CHUNK_SIZE;
        end = findSplitPosition(cleaned, target);
      }

      const content = cleaned.slice(start, end).trim();

      if (content) {
        chunks.push({
          content,
          chunkIndex: chunks.length,
        });
      }

      if (end >= cleaned.length) {
        break;
      }

      const nextStart = end - CHUNK_OVERLAP;

      if (nextStart <= start) {
        throw new Error("Chunking failed to make progress");
      }

      start = nextStart;
    }

    return chunks;
  }
