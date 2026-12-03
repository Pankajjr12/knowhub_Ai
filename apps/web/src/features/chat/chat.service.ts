
import { api, getAccessToken } from "../../services/api";

import type {
  ApiResponse,
  AskChatInput,
  AskChatResult,
  Conversation,
  ConversationWithMessages,
} from "./chat.types";

export const chatService = {
  async askQuestion(
    input: AskChatInput
  ): Promise<AskChatResult> {
    const response = await api.post<ApiResponse<AskChatResult>>(
      "/chat/ask",
      input
    );

    return response.data.data;
  },

  async streamQuestion(
    input: AskChatInput,
    onToken: (token: string) => void
  ): Promise<AskChatResult> {
    const token = getAccessToken();

    const API_URL =
      import.meta.env.VITE_API_URL ||
      "http://localhost:5000/api";

    const response = await fetch(`${API_URL}/chat/ask/stream`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(token
          ? { Authorization: `Bearer ${token}` }
          : {}),
      },
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);

      throw new Error(
        errorData?.message || "Failed to stream chat response."
      );
    }

    if (!response.body) {
      throw new Error("Streaming response is not supported.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    let buffer = "";
    let result: AskChatResult | null = null;

    try {
      while (true) {
        const { value, done } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const event of events) {
          const lines = event.split("\n");

          let eventName = "";
          let data = "";

          for (const line of lines) {
            if (line.startsWith("event:")) {
              eventName = line.slice(6).trim();
            }

            if (line.startsWith("data:")) {
              data += line.slice(5).trim();
            }
          }

          if (!data) continue;

          const payload = JSON.parse(data);

          if (eventName === "token") {
            onToken(payload.token);
          }

          if (eventName === "complete") {
            result = payload as AskChatResult;
          }

          if (eventName === "error") {
            throw new Error(
              payload.message || "Streaming failed."
            );
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    if (!result) {
      throw new Error("Stream ended before completion.");
    }

    return result;
  },

  async getConversations(
    workspaceId: string
  ): Promise<Conversation[]> {
    const response = await api.get<ApiResponse<Conversation[]>>(
      "/chat/conversations",
      {
        params: { workspaceId },
      }
    );

    return response.data.data;
  },

  async getConversation(
    conversationId: string
  ): Promise<ConversationWithMessages> {
    const response = await api.get<
      ApiResponse<ConversationWithMessages>
    >(`/chat/conversations/${conversationId}`);

    return response.data.data;
  },

  async deleteConversation(
    conversationId: string
  ): Promise<void> {
    await api.delete(`/chat/conversations/${conversationId}`);
  },
};
