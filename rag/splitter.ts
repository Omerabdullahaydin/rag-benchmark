import { normalizeText } from "./utils.js";

export function splitTextIntoChunks(text: string, chunkSize = 1000, chunkOverlap = 200): string[] {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((paragraph) => normalizeText(paragraph))
    .filter((paragraph) => paragraph.length > 0);

  const chunks: string[] = [];
  let current = "";

  for (const paragraph of paragraphs) {
    if (current.length + paragraph.length + 1 > chunkSize) {
      if (current.length > 0) {
        chunks.push(normalizeText(current));
        current = paragraph;
      } else {
        let start = 0;
        while (start < paragraph.length) {
          const slice = paragraph.slice(start, start + chunkSize);
          chunks.push(normalizeText(slice));
          start += chunkSize - chunkOverlap;
        }
        current = "";
      }
    } else {
      current = current.length > 0 ? `${current} ${paragraph}` : paragraph;
    }
  }

  if (current.length > 0) {
    chunks.push(normalizeText(current));
  }

  return chunks;
}
