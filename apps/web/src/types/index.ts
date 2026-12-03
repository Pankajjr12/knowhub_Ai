export interface User {
    id: string;
    name: string;
    email: string;
    avatar?: string;
  }

  export interface Workspace {
    id: string;
    name: string;
    description?: string;
  }

  export interface Document {
    id: string;
    name: string;
    type: "PDF" | "DOCX" | "TXT";
    size: string;
    status: "Completed" | "Processing" | "Failed";
    uploadedAt: string;
    workspace: string;
  }

  export interface ChatMessage {
    id: string;
    role: "user" | "assistant";
    content: string;
    createdAt: string;
  }

  export interface Activity {
    id: string;
    title: string;
    time: string;
  }
