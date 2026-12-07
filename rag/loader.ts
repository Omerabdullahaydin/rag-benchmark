import fs from "node:fs/promises";
import pdf from "pdf-parse";

export interface PdfPage {
  pageNumber: number;
  text: string;
}

export async function loadPdfPages(pdfPath: string): Promise<PdfPage[]> {
  const buffer = await fs.readFile(pdfPath);
  const data = (await pdf(buffer)) as { text: string };
  const pages = data.text
    .split(/\f+/)
    .map((pageText: string, index: number) => ({ pageNumber: index + 1, text: pageText.trim() }))
    .filter((page: PdfPage) => page.text.length > 0);
  return pages;
}
