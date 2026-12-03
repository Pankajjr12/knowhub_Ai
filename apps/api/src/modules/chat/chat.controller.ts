
import type { Response, NextFunction } from "express";

import type { AuthRequest } from "../../middleware/auth.middleware";
import {
  askChat,
  streamChat,
} from "./chat.service";

export async function askChatController(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.userId;

    if (!userId) {
      res.status(401).json({ message: "Unauthorized." });
      return;
    }

    const { workspaceId, question, conversationId } = req.body;

    if (
      typeof workspaceId !== "string" ||
      typeof question !== "string"
    ) {
      res.status(400).json({
        message: "workspaceId and question are required.",
      });
      return;
    }

    if (
      conversationId !== undefined &&
      typeof conversationId !== "string"
    ) {
      res.status(400).json({
        message: "conversationId must be a string.",
      });
      return;
    }

    const result = await askChat(userId, {
      workspaceId,
      question,
      conversationId,
    });

    res.status(200).json({
      message: "Answer generated successfully.",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (
        error.message === "Workspace ID is required." ||
        error.message === "Question is required."
      ) {
        res.status(400).json({ message: error.message });
        return;
      }

      if (error.message.includes("not found or access denied")) {
        res.status(404).json({ message: error.message });
        return;
      }
    }

    next(error);
  }
}

export async function streamChatController(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const userId = req.userId;

  if (!userId) {
    res.status(401).json({ message: "Unauthorized." });
    return;
  }

  const { workspaceId, question, conversationId } = req.body;

  if (
    typeof workspaceId !== "string" ||
    typeof question !== "string"
  ) {
    res.status(400).json({
      message: "workspaceId and question are required.",
    });
    return;
  }

  if (
    conversationId !== undefined &&
    typeof conversationId !== "string"
  ) {
    res.status(400).json({
      message: "conversationId must be a string.",
    });
    return;
  }

  try {
    // Set SSE response headers.
    res.status(200);
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    // Generate and stream tokens.
    const result = await streamChat(
      userId,
      {
        workspaceId,
        question,
        conversationId,
      },
      (token) => {
        if (!res.writableEnded && !res.destroyed) {
          res.write(
            `event: token\ndata: ${JSON.stringify({ token })}\n\n`
          );
        }
      }
    );

    // Send the completed answer and source references.
    if (!res.writableEnded && !res.destroyed) {
      res.write(
        `event: complete\ndata: ${JSON.stringify(result)}\n\n`
      );

      res.end();
    }
  } catch (error) {
    if (!res.headersSent) {
      next(error);
      return;
    }

    if (!res.writableEnded && !res.destroyed) {
      const message =
        error instanceof Error
          ? error.message
          : "Streaming failed.";

      res.write(
        `event: error\ndata: ${JSON.stringify({ message })}\n\n`
      );

      res.end();
    }
  }
}
