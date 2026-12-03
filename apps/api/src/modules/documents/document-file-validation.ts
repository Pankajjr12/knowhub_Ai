import type { Request, Response, NextFunction } from "express";
import { readFile, unlink } from "fs/promises";
import path from "path";

function createBadRequest(message: string) {
  const error = new Error(message) as Error & {
    statusCode: number;
  };

  error.statusCode = 400;
  return error;
}

export const validateDocumentFile = async (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  try {
    const file = req.file;

    if (!file) {
      return next();
    }

    const extension = path.extname(file.originalname).toLowerCase();
    const buffer = await readFile(file.path);

    if (extension === ".pdf") {
      if (buffer.subarray(0, 5).toString() !== "%PDF-") {
        throw createBadRequest("Invalid PDF file content.");
      }
    } else if (extension === ".docx") {
      const isZipFile =
        buffer.length >= 4 &&
        buffer[0] === 0x50 &&
        buffer[1] === 0x4b &&
        buffer[2] === 0x03 &&
        buffer[3] === 0x04;

      if (!isZipFile) {
        throw createBadRequest("Invalid DOCX file content.");
      }
    } else if (extension === ".txt" || extension === ".md") {
      const text = new TextDecoder("utf-8", {
        fatal: true,
      }).decode(buffer);

      if (text.includes("\0")) {
        throw createBadRequest("Invalid text file content.");
      }
    } else {
      throw createBadRequest("Unsupported document format.");
    }

    next();
  } catch (error) {
    if (req.file?.path) {
      await unlink(req.file.path).catch(() => undefined);
    }

    next(error);
  }
};