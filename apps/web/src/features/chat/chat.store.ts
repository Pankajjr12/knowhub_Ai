
import { create } from "zustand";

import { chatService } from "./chat.service";

import type {
  AskChatResult,
  ChatMessage,
  Conversation,
} from "./chat.types";

interface ChatState {
  conversations: Conversation[];
  activeConversationId: string | null;
  messages: ChatMessage[];

  loading: boolean;
  sending: boolean;
  error: string | null;

  fetchConversations: (workspaceId: string) => Promise<void>;

  loadConversation: (conversationId: string) => Promise<void>;

  sendMessage: (
    workspaceId: string,
    question: string
  ) => Promise<AskChatResult>;

  deleteConversation: (conversationId: string) => Promise<void>;

  setActiveConversation: (id: string | null) => void;

  clearChat: () => void;
}

// Prevent outdated requests from replacing newer results.
let latestFetchId = 0;
let latestLoadId = 0;

// Invalidates pending conversation loads and streaming responses.
let chatSessionId = 0;

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  activeConversationId: null,
  messages: [],

  loading: false,
  sending: false,
  error: null,

  fetchConversations: async (workspaceId) => {
    const fetchId = ++latestFetchId;

    if (!workspaceId) {
      set({
        conversations: [],
        loading: false,
        error: null,
      });
      return;
    }

    set({
      conversations: [],
      loading: true,
      error: null,
    });

    try {
      const conversations =
        await chatService.getConversations(workspaceId);

      if (fetchId !== latestFetchId) return;

      set({
        conversations,
        loading: false,
        error: null,
      });
    } catch (error) {
      if (fetchId !== latestFetchId) return;

      set({
        conversations: [],
        loading: false,
        error: "Unable to load conversations.",
      });

      throw error;
    }
  },

  loadConversation: async (conversationId) => {
    const loadId = ++latestLoadId;
    const sessionId = chatSessionId;

    set({
      loading: true,
      error: null,
    });

    try {
      const conversation =
        await chatService.getConversation(conversationId);

      if (
        loadId !== latestLoadId ||
        sessionId !== chatSessionId
      ) {
        return;
      }

      set({
        activeConversationId: conversation.id,
        messages: conversation.messages,
        loading: false,
        error: null,
      });
    } catch (error) {
      if (
        loadId !== latestLoadId ||
        sessionId !== chatSessionId
      ) {
        return;
      }

      set({
        loading: false,
        error: "Unable to load conversation.",
      });

      throw error;
    }
  },

  sendMessage: async (workspaceId, question) => {
    const trimmedQuestion = question.trim();

    if (!trimmedQuestion) {
      throw new Error("Please enter a question.");
    }

    if (get().sending) {
      throw new Error("A message is already being processed.");
    }

    const sessionId = chatSessionId;
    const activeConversationId = get().activeConversationId;

    const optimisticMessage: ChatMessage = {
      id: crypto.randomUUID(),
      conversationId: activeConversationId ?? "",
      role: "USER",
      content: trimmedQuestion,
      sources: null,
      createdAt: new Date().toISOString(),
    };

    const assistantMessageId = crypto.randomUUID();

    const assistantPlaceholder: ChatMessage = {
      id: assistantMessageId,
      conversationId: activeConversationId ?? "",
      role: "ASSISTANT",
      content: "",
      sources: null,
      createdAt: new Date().toISOString(),
    };

    set((state) => ({
      messages: [
        ...state.messages,
        optimisticMessage,
        assistantPlaceholder,
      ],
      sending: true,
      error: null,
    }));

    try {
      const result = await chatService.streamQuestion(
        {
          workspaceId,
          question: trimmedQuestion,
          ...(activeConversationId
            ? { conversationId: activeConversationId }
            : {}),
        },
        (token) => {
          if (sessionId !== chatSessionId) return;

          set((state) => ({
            messages: state.messages.map((message) =>
              message.id === assistantMessageId
                ? {
                    ...message,
                    content: message.content + token,
                  }
                : message
            ),
          }));
        }
      );

      // Do not update a chat that has since been cleared or switched.
      if (sessionId !== chatSessionId) {
        return result;
      }

      set((state) => ({
        activeConversationId: result.conversationId,
        messages: state.messages.map((message) =>
          message.id === assistantMessageId
            ? {
                ...message,
                conversationId: result.conversationId,
                content: result.answer,
                sources: result.sources,
              }
            : message
        ),
        sending: false,
        error: null,
      }));

      try {
        await get().fetchConversations(workspaceId);
      } catch {
        // The answer was already saved successfully.
      }

      return result;
    } catch (error) {
      if (sessionId !== chatSessionId) {
        throw error;
      }

      set((state) => ({
        messages: state.messages.filter(
          (message) => message.id !== assistantMessageId
        ),
        sending: false,
        error:
          error instanceof Error
            ? error.message
            : "Unable to generate an answer.",
      }));

      throw error;
    }
  },

  deleteConversation: async (conversationId) => {
    set({ loading: true, error: null });

    try {
      await chatService.deleteConversation(conversationId);

      const isActive =
        get().activeConversationId === conversationId;

      if (isActive) {
        chatSessionId++;
        latestLoadId++;
      }

      set((state) => ({
        conversations: state.conversations.filter(
          (conversation) => conversation.id !== conversationId
        ),
        ...(isActive
          ? {
              activeConversationId: null,
              messages: [],
              sending: false,
            }
          : {}),
        loading: false,
        error: null,
      }));
    } catch (error) {
      set({
        loading: false,
        error: "Unable to delete conversation.",
      });

      throw error;
    }
  },

  setActiveConversation: (id) => {
    chatSessionId++;
    latestLoadId++;

    set({
      activeConversationId: id,
      messages: [],
      sending: false,
      loading: false,
      error: null,
    });
  },

  clearChat: () => {
    chatSessionId++;
    latestLoadId++;

    set({
      activeConversationId: null,
      messages: [],
      sending: false,
      loading: false,
      error: null,
    });
  },
}));
