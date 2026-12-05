
import path from "node:path";
import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";

export interface ExtractedDocument {
  text: string;
  fileType: "pdf" | "docx" | "txt" | "md";
}

function cleanText(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\u0000/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function extractDocumentText(
  buffer: Buffer | Uint8Array,
  originalName: string
): Promise<ExtractedDocument> {
  const extension = path.extname(originalName).toLowerCase();

  const fileBuffer = Buffer.from(buffer);

  let text = "";

  if (extension === ".pdf") {
    const parser = new PDFParse({ data: fileBuffer });

    try {
      const result = await parser.getText();
      text = result.text;
    } finally {
      await parser.destroy();
    }
  } else if (extension === ".docx") {
    const result = await mammoth.extractRawText({
      buffer: fileBuffer,
    });
    text = result.value;
  } else if (extension === ".txt" || extension === ".md") {
    text = fileBuffer.toString("utf-8");
  } else {
    throw new Error(
      `Unsupported document extension: ${extension}`
    );
  }

  const cleanedText = cleanText(text);

  if (!cleanedText) {
    throw new Error(
      "No readable text was found in this document. " +
      "Scanned PDFs may require OCR before processing."
    );
  }

  const fileType = extension.slice(1) as ExtractedDocument["fileType"];

  return {
    text: cleanedText,
    fileType,
  };
}
