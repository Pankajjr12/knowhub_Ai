
export interface ChatSource {
    documentId: string;
    filename: string;
    chunkIndex: number;
    score: number;
    content: string;
  }

  export type ChatRole = "user" | "assistant";
  export type ApiMessageRole = "USER" | "ASSISTANT";

  export interface ChatMessage {
    id: string;
    conversationId: string;
    role: ApiMessageRole;
    content: string;
    sources: ChatSource[] | null;
    createdAt: string;
  }

  export interface Conversation {
    id: string;
    title: string;
    userId: string;
    workspaceId: string;
    createdAt: string;
    updatedAt: string;
    _count?: {
      messages: number;
    };
  }

  export interface ConversationWithMessages extends Conversation {
    messages: ChatMessage[];
  }

  export interface AskChatInput {
    workspaceId: string;
    question: string;
    conversationId?: string;
  }

  export interface AskChatResult {
    conversationId: string;
    answer: string;
    sources: ChatSource[];
  }

  export interface ApiResponse<T> {
    message: string;
    data: T;
  }
