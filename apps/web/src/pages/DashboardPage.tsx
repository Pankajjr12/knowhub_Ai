
import React, { useEffect } from "react";

import {
  Files,
  MessageSquare,
  ArrowUpRight,
  FileText,
  Upload,
  Sparkles,
  Search,
  Clock,
  Plus,
  BrainCircuit,
  ChevronRight,
  CheckCircle2,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import { Link } from "react-router-dom";

import StatCard from "../components/StatCard";

import { useDocumentStore } from "../features/documents/document.store";
import { useChatStore } from "../features/chat/chat.store";
import { useWorkspaceStore } from "../features/workspaces/workspace.store";
import { useAuthStore } from "../features/auth/auth.store";

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getDocumentStatus = (status: string) => {
  switch (status) {
    case "COMPLETED":
      return { label: "Completed", className: "status completed" };
    case "PROCESSING":
      return { label: "Processing", className: "status processing" };
    case "FAILED":
      return { label: "Failed", className: "status failed" };
    default:
      return { label: "Uploaded", className: "status" };
  }
};

interface DashboardEmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
}

const DashboardEmptyState = ({
  icon,
  title,
  description,
  actionLabel,
  actionTo,
}: DashboardEmptyStateProps) => {
  return (
    <div className="dashboard-empty-state">
      <div className="dashboard-empty-icon">{icon}</div>

      <h3>{title}</h3>

      <p>{description}</p>

      {actionLabel && actionTo && (
        <Link to={actionTo} className="dashboard-empty-action">
          {actionLabel}
          <ArrowUpRight size={15} />
        </Link>
      )}
    </div>
  );
};

const DashboardPage = () => {
  const activeWorkspaceId = useWorkspaceStore(
    (state) => state.activeWorkspaceId
  );

  const workspaces = useWorkspaceStore((state) => state.workspaces);

  const user = useAuthStore((state) => state.user);

  const documents = useDocumentStore((state) => state.documents);
  const documentsLoading = useDocumentStore((state) => state.loading);
  const documentsError = useDocumentStore((state) => state.error);

  const fetchDocuments = useDocumentStore(
    (state) => state.fetchDocuments
  );

  const conversations = useChatStore(
    (state) => state.conversations
  );

  const conversationsLoading = useChatStore(
    (state) => state.loading
  );

  const conversationsError = useChatStore(
    (state) => state.error
  );

  const fetchConversations = useChatStore(
    (state) => state.fetchConversations
  );

  const activeWorkspace = workspaces.find(
    (workspace) => workspace.id === activeWorkspaceId
  );

  useEffect(() => {
    if (!activeWorkspaceId) return;

    fetchDocuments(activeWorkspaceId).catch(() => {});
    fetchConversations(activeWorkspaceId).catch(() => {});
  }, [
    activeWorkspaceId,
    fetchDocuments,
    fetchConversations,
  ]);

  const workspaceDocuments = activeWorkspaceId ? documents : [];

  const workspaceConversations = activeWorkspaceId
    ? conversations
    : [];

  const completedCount = workspaceDocuments.filter(
    (document) => document.status === "COMPLETED"
  ).length;

  const processingCount = workspaceDocuments.filter(
    (document) => document.status === "PROCESSING"
  ).length;

  const failedCount = workspaceDocuments.filter(
    (document) => document.status === "FAILED"
  ).length;

  const uploadedCount = workspaceDocuments.filter(
    (document) => document.status === "UPLOADED"
  ).length;

  const getStatusPercentage = (count: number) => {
    if (workspaceDocuments.length === 0) return 0;

    return Math.round(
      (count / workspaceDocuments.length) * 100
    );
  };

  const recentDocuments = [...workspaceDocuments]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    )
    .slice(0, 4);

  const recentConversations = [...workspaceConversations]
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() -
        new Date(a.updatedAt).getTime()
    )
    .slice(0, 5);

  const loading = documentsLoading || conversationsLoading;

  return (
    <div className="dashboard-page">

      {/* Welcome Banner */}
      <section className="welcome-banner">
        <div className="welcome-banner-content">
          <div className="welcome-badge">
            <Sparkles size={13} />
            AI KNOWLEDGE WORKSPACE
          </div>

          <h1>
            Welcome back, {user?.name || "there"} 👋
          </h1>

          <p>
            {activeWorkspace
              ? `Explore your knowledge in ${activeWorkspace.name}, discover insights, and get answers with AI.`
              : "Your knowledge hub is ready. Create a workspace and start adding knowledge."}
          </p>

          <div className="welcome-actions">
            <Link to="/chat" className="button button-primary">
              <Sparkles size={16} />
              Ask KnowHub AI
              <ArrowUpRight size={15} />
            </Link>

            <Link
              to="/documents"
              className="welcome-secondary-link"
            >
              Explore documents
              <ChevronRight size={15} />
            </Link>
          </div>
        </div>

        <div className="welcome-visual">
          <div className="welcome-orbit orbit-one" />
          <div className="welcome-orbit orbit-two" />

          <div className="welcome-brain">
            <BrainCircuit size={76} strokeWidth={1.2} />
          </div>

          <div className="welcome-floating-icon floating-one">
            <Files size={20} />
          </div>

          <div className="welcome-floating-icon floating-two">
            <Sparkles size={19} />
          </div>
        </div>
      </section>

      {/* Workspace Overview */}
      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <h2>Workspace Overview</h2>
            <p>
              {activeWorkspace
                ? `Live statistics for ${activeWorkspace.name}`
                : "Select a workspace to view your statistics"}
            </p>
          </div>
        </div>

        {loading && (
          <p className="dashboard-loading">
            <LoaderCircle
              size={17}
              className="dashboard-spin"
            />
            Loading workspace statistics...
          </p>
        )}

        <div className="stats-grid">
          <StatCard
            title="Total Documents"
            value={String(workspaceDocuments.length)}
            description="Documents in this workspace"
            icon={<Files size={19} />}
          />

          <StatCard
            title="Completed Documents"
            value={String(completedCount)}
            description="Successfully processed"
            icon={<CheckCircle2 size={19} />}
          />

          <StatCard
            title="Processing Documents"
            value={String(processingCount)}
            description={
              failedCount > 0
                ? `${failedCount} document(s) failed`
                : "Currently being processed"
            }
            icon={<LoaderCircle size={19} />}
          />

          <StatCard
            title="AI Conversations"
            value={String(workspaceConversations.length)}
            description="Conversations in this workspace"
            icon={<MessageSquare size={19} />}
          />
        </div>

        {(documentsError || conversationsError) && (
          <p className="dashboard-error">
            <AlertCircle size={16} />
            Some dashboard data could not be loaded. Please refresh.
          </p>
        )}
      </section>

      {/* Document Processing Overview */}
      <section className="card document-processing-panel">
        <div className="card-heading">
          <div>
            <h2>Document Processing Overview</h2>
            <p className="muted">
              Processing status of your workspace documents
            </p>
          </div>

          <Files size={20} />
        </div>

        {!activeWorkspaceId ? (
          <DashboardEmptyState
            icon={<BrainCircuit size={24} />}
            title="No workspace selected"
            description="Select a workspace to see its document processing statistics."
          />
        ) : documentsLoading && workspaceDocuments.length === 0 ? (
          <p className="dashboard-loading">
            <LoaderCircle size={17} className="dashboard-spin" />
            Loading document statistics...
          </p>
        ) : workspaceDocuments.length === 0 ? (
          <DashboardEmptyState
            icon={<Files size={24} />}
            title="Your knowledge base is empty"
            description="Upload your first document to start building your AI knowledge base."
            actionLabel="Upload a document"
            actionTo="/upload"
          />
        ) : (
          <>
            <div className="processing-summary">
              <div>
                <strong>{workspaceDocuments.length}</strong>
                <span>Total documents</span>
              </div>

              <div>
                <strong>
                  {getStatusPercentage(completedCount)}%
                </strong>
                <span>Successfully processed</span>
              </div>
            </div>

            <div className="processing-progress-list">

              {/* Completed */}
              <div className="processing-progress-item">
                <div className="processing-progress-heading">
                  <span>
                    <CheckCircle2 size={16} />
                    Completed
                  </span>

                  <strong>{completedCount}</strong>
                </div>

                <div className="processing-progress-track">
                  <div
                    className="processing-progress-fill completed-fill"
                    style={{
                      width: `${getStatusPercentage(completedCount)}%`,
                    }}
                  />
                </div>
              </div>

              {/* Processing */}
              <div className="processing-progress-item">
                <div className="processing-progress-heading">
                  <span>
                    <LoaderCircle size={16} />
                    Processing
                  </span>

                  <strong>{processingCount}</strong>
                </div>

                <div className="processing-progress-track">
                  <div
                    className="processing-progress-fill processing-fill"
                    style={{
                      width: `${getStatusPercentage(processingCount)}%`,
                    }}
                  />
                </div>
              </div>

              {/* Failed */}
              <div className="processing-progress-item">
                <div className="processing-progress-heading">
                  <span>
                    <AlertCircle size={16} />
                    Failed
                  </span>

                  <strong>{failedCount}</strong>
                </div>

                <div className="processing-progress-track">
                  <div
                    className="processing-progress-fill failed-fill"
                    style={{
                      width: `${getStatusPercentage(failedCount)}%`,
                    }}
                  />
                </div>
              </div>

              {/* Uploaded */}
              <div className="processing-progress-item">
                <div className="processing-progress-heading">
                  <span>
                    <Clock size={16} />
                    Uploaded
                  </span>

                  <strong>{uploadedCount}</strong>
                </div>

                <div className="processing-progress-track">
                  <div
                    className="processing-progress-fill uploaded-fill"
                    style={{
                      width: `${getStatusPercentage(uploadedCount)}%`,
                    }}
                  />
                </div>
              </div>

            </div>
          </>
        )}
      </section>

      {/* Quick Actions */}
      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <h2>Quick Actions</h2>
            <p>Get things done faster</p>
          </div>
        </div>

        <div className="quick-actions">
          <Link to="/upload" className="quick-action">
            <div className="quick-action-icon">
              <Upload size={20} />
            </div>

            <div>
              <strong>Upload Document</strong>
              <span>Add knowledge to your workspace</span>
            </div>

            <ChevronRight
              className="quick-action-arrow"
              size={17}
            />
          </Link>

          <Link to="/chat" className="quick-action">
            <div className="quick-action-icon">
              <MessageSquare size={20} />
            </div>

            <div>
              <strong>Start AI Chat</strong>
              <span>Ask questions about your files</span>
            </div>

            <ChevronRight
              className="quick-action-arrow"
              size={17}
            />
          </Link>

          <Link to="/search" className="quick-action">
            <div className="quick-action-icon">
              <Search size={20} />
            </div>

            <div>
              <strong>Search Knowledge</strong>
              <span>Discover relevant information</span>
            </div>

            <ChevronRight
              className="quick-action-arrow"
              size={17}
            />
          </Link>
        </div>
      </section>

      {/* Recent Workspace Data */}
      <div className="dashboard-grid">

        {/* Recent Documents */}
        <section className="card dashboard-panel">
          <div className="card-heading">
            <div>
              <h2>Recent Documents</h2>
              <p className="muted">
                Your recently added knowledge
              </p>
            </div>

            <Link
              to="/documents"
              className="dashboard-view-link"
            >
              View all <ArrowUpRight size={15} />
            </Link>
          </div>

          <div className="dashboard-document-list">
            {!activeWorkspaceId ? (
              <DashboardEmptyState
                icon={<Files size={24} />}
                title="Choose a workspace"
                description="Select a workspace to see its recent documents."
              />
            ) : documentsLoading && recentDocuments.length === 0 ? (
              <p className="dashboard-loading">
                <LoaderCircle
                  size={17}
                  className="dashboard-spin"
                />
                Loading recent documents...
              </p>
            ) : recentDocuments.length === 0 ? (
              <DashboardEmptyState
                icon={<Upload size={24} />}
                title="No documents yet"
                description="Add your first PDF, DOCX, TXT, or Markdown file to get started."
                actionLabel="Upload your first document"
                actionTo="/upload"
              />
            ) : (
              recentDocuments.map((document) => {
                const status = getDocumentStatus(document.status);

                return (
                  <div
                    className="document-row"
                    key={document.id}
                  >
                    <div className="document-info">
                      <div className="document-icon">
                        <FileText size={19} />
                      </div>

                      <div className="dashboard-document-details">
                        <strong>{document.originalName}</strong>

                        <span>
                          {formatFileSize(document.size)} ·{" "}
                          {formatDate(document.createdAt)}
                        </span>
                      </div>
                    </div>

                    <span className={status.className}>
                      {status.label}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          <Link
            to="/upload"
            className="button dashboard-add-button"
          >
            <Plus size={16} />
            Add New Document
          </Link>
        </section>

        {/* Recent Conversations */}
        <section className="card dashboard-panel">
          <div className="card-heading">
            <div>
              <h2>Recent Conversations</h2>
              <p className="muted">
                Your latest AI interactions
              </p>
            </div>

            <Clock size={18} color="#a1a1aa" />
          </div>

          <div className="dashboard-activity-list">
            {!activeWorkspaceId ? (
              <DashboardEmptyState
                icon={<MessageSquare size={24} />}
                title="Choose a workspace"
                description="Select a workspace to see its recent AI conversations."
              />
            ) : conversationsLoading && recentConversations.length === 0 ? (
              <p className="dashboard-loading">
                <LoaderCircle
                  size={17}
                  className="dashboard-spin"
                />
                Loading conversations...
              </p>
            ) : recentConversations.length === 0 ? (
              <DashboardEmptyState
                icon={<Sparkles size={24} />}
                title="Start your first conversation"
                description="Ask KnowHub AI questions and get answers grounded in your uploaded documents."
                actionLabel="Start chatting"
                actionTo="/chat"
              />
            ) : (
              recentConversations.map((conversation) => (
                <Link
                  to={`/chat?conversationId=${encodeURIComponent(
                    conversation.id
                  )}`}
                  className="activity-item dashboard-conversation-item"
                  key={conversation.id}
                >
                  <div className="activity-dot" />

                  <div>
                    <p>
                      {conversation.title || "New conversation"}
                    </p>

                    <span>
                      Updated {formatDate(conversation.updatedAt)}
                    </span>
                  </div>

                  <ChevronRight size={16} />
                </Link>
              ))
            )}
          </div>

          <Link
            to="/chat"
            className="button dashboard-add-button"
          >
            <MessageSquare size={16} />
            Start New Conversation
          </Link>
        </section>

      </div>
    </div>
  );
};

export default DashboardPage;
