
import { prisma } from "../../lib/prisma";
import {
  askQuestion,
  streamQuestion,
} from "../rag/rag.service";

interface AskChatInput {
  workspaceId: string;
  question: string;
  conversationId?: string;
}

export async function askChat(
  userId: string,
  input: AskChatInput
) {
  const { workspaceId, question, conversationId } = input;

  if (!workspaceId?.trim()) {
    throw new Error("Workspace ID is required.");
  }

  if (!question?.trim()) {
    throw new Error("Question is required.");
  }

  const workspace = await prisma.workspace.findFirst({
    where: {
      id: workspaceId,
      ownerId: userId,
    },
  });

  if (!workspace) {
    throw new Error("Workspace not found or access denied.");
  }

  let conversation;

  if (conversationId) {
    conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        userId,
        workspaceId,
      },
    });

    if (!conversation) {
      throw new Error("Conversation not found or access denied.");
    }
  } else {
    conversation = await prisma.conversation.create({
      data: {
        title: question.trim().slice(0, 100),
        userId,
        workspaceId,
      },
    });
  }

  const result = await askQuestion({
    workspaceId,
    question: question.trim(),
  });

  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      role: "USER",
      content: question.trim(),
    },
  });

  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      role: "ASSISTANT",
      content: result.answer,
      sources: result.sources,
    },
  });

  return {
    conversationId: conversation.id,
    answer: result.answer,
    sources: result.sources,
  };
}

export async function streamChat(
  userId: string,
  input: AskChatInput,
  onToken: (token: string) => void
) {
  const { workspaceId, question, conversationId } = input;

  if (!workspaceId?.trim()) {
    throw new Error("Workspace ID is required.");
  }

  if (!question?.trim()) {
    throw new Error("Question is required.");
  }

  // 1. Verify workspace ownership.
  const workspace = await prisma.workspace.findFirst({
    where: {
      id: workspaceId,
      ownerId: userId,
    },
  });

  if (!workspace) {
    throw new Error("Workspace not found or access denied.");
  }

  // 2. Find or create a conversation.
  let conversation;

  if (conversationId) {
    conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        userId,
        workspaceId,
      },
    });

    if (!conversation) {
      throw new Error("Conversation not found or access denied.");
    }
  } else {
    conversation = await prisma.conversation.create({
      data: {
        title: question.trim().slice(0, 100),
        userId,
        workspaceId,
      },
    });
  }

  // 3. Save the user's message before streaming.
  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      role: "USER",
      content: question.trim(),
    },
  });

  // 4. Stream the RAG answer.
  const result = await streamQuestion(
    {
      workspaceId,
      question: question.trim(),
    },
    onToken
  );

  // 5. Save the complete assistant answer and sources.
  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      role: "ASSISTANT",
      content: result.answer,
      sources: result.sources,
    },
  });

  // 6. Return completed response.
  return {
    conversationId: conversation.id,
    answer: result.answer,
    sources: result.sources,
  };
}
