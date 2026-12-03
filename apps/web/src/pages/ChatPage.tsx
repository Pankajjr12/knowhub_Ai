
import React, { useEffect, useRef, useState } from "react";

import {
  BrainCircuit,
  Send,
  User,
  Sparkles,
  Plus,
  MessageSquare,
  Trash2,
  LoaderCircle,
  FileText,
  Menu,
  X,
  Eye,
} from "lucide-react";

import {
  useSearchParams,
} from "react-router-dom";

import ReactMarkdown from "react-markdown";

import { useChatStore } from "../features/chat/chat.store";
import { useWorkspaceStore } from "../features/workspaces/workspace.store";

import type { ChatMessage } from "../features/chat/chat.types";

import DocumentPreviewModal from "../components/DocumentPreviewModal";

const ChatPage = () => {
  const [input, setInput] = useState("");
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const [searchParams, setSearchParams] = useSearchParams();

  const requestedConversationId = searchParams.get("conversationId");

  const [previewData, setPreviewData] = useState<{
    documentId: string;
    chunks: ChatMessage["sources"];
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeWorkspaceId = useWorkspaceStore(
    (state) => state.activeWorkspaceId
  );

  const workspaces = useWorkspaceStore((state) => state.workspaces);

  const {
    conversations,
    activeConversationId,
    messages,
    loading,
    sending,
    error,
    fetchConversations,
    loadConversation,
    sendMessage,
    deleteConversation,
    clearChat,
  } = useChatStore();

  const activeWorkspace = workspaces.find(
    (workspace) => workspace.id === activeWorkspaceId
  );

  // Reset chat when the selected workspace changes.
  useEffect(() => {
    setIsHistoryOpen(false);
    setPreviewData(null);

    if (!activeWorkspaceId) {
      clearChat();
      return;
    }

    clearChat();

    void fetchConversations(activeWorkspaceId).catch(() => {});
  }, [activeWorkspaceId, clearChat, fetchConversations]);

  // Open a conversation requested through the dashboard URL.
  useEffect(() => {
    if (!activeWorkspaceId || !requestedConversationId) return;

    let cancelled = false;

    const openRequestedConversation = async () => {
      try {
        await fetchConversations(activeWorkspaceId);

        if (cancelled) return;

        const conversation = useChatStore
          .getState()
          .conversations.find(
            (item) =>
              item.id === requestedConversationId &&
              item.workspaceId === activeWorkspaceId
          );

        if (!conversation) {
          setSearchParams({}, { replace: true });
          return;
        }

        await loadConversation(requestedConversationId);

        if (cancelled) return;

        setPreviewData(null);
        setIsHistoryOpen(false);
        setSearchParams({}, { replace: true });
      } catch {
        if (!cancelled) {
          setSearchParams({}, { replace: true });
        }
      }
    };

    void openRequestedConversation();

    return () => {
      cancelled = true;
    };
  }, [
    activeWorkspaceId,
    requestedConversationId,
    fetchConversations,
    loadConversation,
    setSearchParams,
  ]);

  // Keep the latest message visible.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, sending]);

  const handleSend = async () => {
    const question = input.trim();

    if (!question || !activeWorkspaceId || sending) return;

    setInput("");

    try {
      await sendMessage(activeWorkspaceId, question);
    } catch {
      // The Zustand store already records the error.
    }
  };

  const handleNewChat = () => {
    clearChat();
    setInput("");
    setIsHistoryOpen(false);
    setPreviewData(null);
    setSearchParams({}, { replace: true });
  };

  const handleLoadConversation = async (id: string) => {
    try {
      setPreviewData(null);

      await loadConversation(id);

      setIsHistoryOpen(false);
      setSearchParams({}, { replace: true });
    } catch {
      // The Zustand store already records the error.
    }
  };

  const handleDeleteConversation = async (
    event: React.MouseEvent<HTMLButtonElement>,
    id: string
  ) => {
    event.stopPropagation();

    if (!window.confirm("Delete this conversation?")) return;

    try {
      await deleteConversation(id);
    } catch {
      // The Zustand store already records the error.
    }
  };

  const renderMessage = (message: ChatMessage) => {
    const isAssistant = message.role === "ASSISTANT";

    const groupedSources = (message.sources ?? []).reduce<
      Array<{
        documentId: string;
        filename: string;
        chunks: NonNullable<ChatMessage["sources"]>;
      }>
    >((groups, source) => {
      const existingGroup = groups.find(
        (group) => group.documentId === source.documentId
      );

      if (existingGroup) {
        existingGroup.chunks.push(source);
      } else {
        groups.push({
          documentId: source.documentId,
          filename: source.filename,
          chunks: [source],
        });
      }

      return groups;
    }, []);

    return (
      <div className="chat-message" key={message.id}>
        <div className="brand-icon">
          {isAssistant ? (
            <BrainCircuit size={19} />
          ) : (
            <User size={19} />
          )}
        </div>

        <div className="chat-message-content">
          <div className="chat-message-author">
            {isAssistant ? "KnowHub AI" : "You"}
          </div>

          <div className="chat-bubble">
            {isAssistant ? (
              <ReactMarkdown>{message.content}</ReactMarkdown>
            ) : (
              message.content
            )}

            {isAssistant && groupedSources.length > 0 && (
              <div className="chat-sources">
                <div className="chat-sources-heading">
                  <FileText size={14} />
                  Sources ({groupedSources.length})
                </div>

                {groupedSources.map((group) => (
                  <div
                    key={group.documentId}
                    className="chat-source-card"
                  >
                    <strong>{group.filename}</strong>

                    <div className="chat-source-chunks">
                      {group.chunks.map((source) => (
                        <div
                          key={`${source.documentId}-${source.chunkIndex}`}
                          className="chat-source-meta"
                        >
                          <span>
                            Chunk {source.chunkIndex + 1}
                          </span>

                          <span>
                            Relevance: {(source.score * 100).toFixed(1)}%
                          </span>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      className="button chat-source-preview-button"
                      onClick={() =>
                        setPreviewData({
                          documentId: group.documentId,
                          chunks: group.chunks,
                        })
                      }
                      title={`Preview ${group.filename}`}
                    >
                      <Eye size={14} />
                      Preview document
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const latestMessage = messages[messages.length - 1];

  const showLoadingIndicator =
    sending &&
    latestMessage?.role === "ASSISTANT" &&
    !latestMessage.content;

  const visibleMessages = messages.filter(
    (message, index) =>
      !(showLoadingIndicator && index === messages.length - 1)
  );

  return (
    <>
      <div className="chat-page">
        <div className="chat-page-heading">
          <div className="chat-heading-title">
            <button
              className="chat-history-toggle"
              onClick={() => setIsHistoryOpen(true)}
              aria-label="Open conversation history"
              type="button"
            >
              <Menu size={20} />
            </button>

            <div>
              <h1>AI Assistant</h1>

              <p>
                Ask questions and get answers from your knowledge base.
              </p>

              {activeWorkspace && (
                <p className="chat-workspace-label">
                  Workspace: <strong>{activeWorkspace.name}</strong>
                </p>
              )}
            </div>
          </div>

          <button
            className="button button-primary chat-new-button"
            onClick={handleNewChat}
            disabled={!activeWorkspaceId || sending}
            type="button"
          >
            <Plus size={16} />
            New Chat
          </button>
        </div>

        {!activeWorkspaceId ? (
          <div className="empty-state">
            Please select or create a workspace before starting a chat.
          </div>
        ) : (
          <div className="chat-page-layout">
            {isHistoryOpen && (
              <button
                className="chat-history-overlay"
                aria-label="Close conversation history"
                onClick={() => setIsHistoryOpen(false)}
                type="button"
              />
            )}

            <aside
              className={`chat-history ${
                isHistoryOpen ? "chat-history-open" : ""
              }`}
            >
              <div className="chat-history-header">
                <h3>Recent conversations</h3>

                <button
                  className="chat-history-close"
                  onClick={() => setIsHistoryOpen(false)}
                  aria-label="Close history"
                  type="button"
                >
                  <X size={19} />
                </button>
              </div>

              {loading && conversations.length === 0 ? (
                <p className="muted">Loading...</p>
              ) : conversations.length === 0 ? (
                <p className="muted chat-history-empty">
                  No conversations yet.
                </p>
              ) : (
                <div className="chat-conversation-list">
                  {conversations.map((conversation) => (
                    <div
                      key={conversation.id}
                      onClick={() =>
                        void handleLoadConversation(conversation.id)
                      }
                      className={`chat-conversation-item ${
                        activeConversationId === conversation.id
                          ? "active"
                          : ""
                      }`}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" ||
                          event.key === " "
                        ) {
                          event.preventDefault();
                          void handleLoadConversation(conversation.id);
                        }
                      }}
                    >
                      <MessageSquare size={15} />

                      <span className="chat-conversation-title">
                        {conversation.title}
                      </span>

                      <button
                        className="chat-delete-button"
                        title="Delete conversation"
                        aria-label={`Delete ${conversation.title}`}
                        onClick={(event) =>
                          void handleDeleteConversation(
                            event,
                            conversation.id
                          )
                        }
                        type="button"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </aside>

            <main className="chat-container">
              <div className="chat-messages">
                {messages.length === 0 && !loading ? (
                  <div className="empty-state chat-empty-state">
                    <BrainCircuit
                      size={38}
                      className="chat-empty-icon"
                    />

                    <h3>How can I help you?</h3>

                    <p>
                      Ask a question about your uploaded documents.
                    </p>
                  </div>
                ) : (
                  visibleMessages.map(renderMessage)
                )}

                {showLoadingIndicator && (
                  <div className="chat-message">
                    <div className="brand-icon">
                      <BrainCircuit size={19} />
                    </div>

                    <div className="chat-message-content">
                      <div className="chat-message-author">
                        KnowHub AI
                      </div>

                      <div className="chat-bubble chat-loading">
                        <LoaderCircle
                          size={16}
                          className="animate-spin"
                        />

                        <span>
                          Analyzing documents and generating an answer...
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {error && (
                <p className="chat-error">{error}</p>
              )}

              <div className="chat-input">
                <Sparkles
                  size={19}
                  color="#a78bfa"
                  className="chat-input-icon"
                />

                <textarea
                  placeholder="Ask anything about your documents..."
                  value={input}
                  disabled={sending}
                  rows={1}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.shiftKey
                    ) {
                      event.preventDefault();
                      void handleSend();
                    }
                  }}
                />

                <button
                  className="button button-primary chat-send-button"
                  onClick={() => void handleSend()}
                  disabled={!input.trim() || sending}
                  aria-label="Send message"
                  type="button"
                >
                  <Send size={17} />
                </button>
              </div>

              <p className="muted chat-disclaimer">
                AI-generated answers should be verified against their sources.
              </p>
            </main>
          </div>
        )}
      </div>

      {previewData && (
        <DocumentPreviewModal
          documentId={previewData.documentId}
          onClose={() => setPreviewData(null)}
        />
      )}
    </>
  );
};

export default ChatPage;
