
import { Router } from "express";

import { authenticate } from "../../middleware/auth.middleware";

import {
  askChatController,
  streamChatController,
} from "./chat.controller";

import {
  getConversationsController,
  getConversationController,
  deleteConversationController,
} from "./chat.history.controller";

const router = Router();

router.use(authenticate);

// Normal chat endpoint.
router.post("/ask", askChatController);

// Streaming chat endpoint.
router.post("/ask/stream", streamChatController);

// Conversation history.
router.get("/conversations", getConversationsController);
router.get("/conversations/:id", getConversationController);
router.delete("/conversations/:id", deleteConversationController);

export default router;
