
import React, { useEffect, useMemo, useState } from "react";
import {
  FileText,
  Search,
  Trash2,
  Plus,
  LoaderCircle,
  RefreshCw,
  Eye,
} from "lucide-react";
import { Link } from "react-router-dom";

import { useDocumentStore } from "../features/documents/document.store";
import { useWorkspaceStore } from "../features/workspaces/workspace.store";
import DocumentPreviewModal from "../components/DocumentPreviewModal";

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
};

const formatStatus = (status: string) =>
  status.charAt(0) + status.slice(1).toLowerCase();

const DocumentsPage = () => {
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [previewDocumentId, setPreviewDocumentId] = useState<string | null>(
    null
  );

  const activeWorkspaceId = useWorkspaceStore(
    (state) => state.activeWorkspaceId
  );

  const workspaces = useWorkspaceStore((state) => state.workspaces);

  const {
    documents,
    loading,
    error,
    fetchDocuments,
    deleteDocument,
  } = useDocumentStore();

  useEffect(() => {
    if (activeWorkspaceId) {
      void fetchDocuments(activeWorkspaceId).catch(() => undefined);
    }
  }, [activeWorkspaceId, fetchDocuments]);

  const filteredDocuments = useMemo(
    () =>
      documents.filter((doc) =>
        doc.name.toLowerCase().includes(search.trim().toLowerCase())
      ),
    [documents, search]
  );

  const handleDelete = async (id: string, name: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${name}"? This will also remove its indexed content.`
    );

    if (!confirmed) return;

    setDeletingId(id);

    try {
      await deleteDocument(id);
    } catch {
      window.alert("Unable to delete this document. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  const activeWorkspace = workspaces.find(
    (workspace) => workspace.id === activeWorkspaceId
  );

  return (
    <>
      <div className="documents-page">
        <div className="page-heading documents-page-heading">
          <div className="documents-heading-copy">
            <h1>Documents</h1>
            <p>Manage all your knowledge base documents.</p>
          </div>

          <Link
            to="/upload"
            className="button button-primary documents-add-button"
          >
            <Plus size={16} />
            <span>Add Document</span>
          </Link>
        </div>

        <div className="toolbar documents-toolbar">
          <div className="search-box documents-search-box">
            <Search size={17} color="#a1a1aa" />
            <input
              type="text"
              placeholder="Search documents..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search documents"
            />
          </div>
        </div>

        <section className="card documents-card">
          <div className="card-heading documents-card-heading">
            <div>
              <h2>All Documents</h2>
              {activeWorkspace && (
                <span className="muted">{activeWorkspace.name}</span>
              )}
            </div>

            <span className="muted">
              {filteredDocuments.length}{" "}
              {filteredDocuments.length === 1 ? "document" : "documents"}
            </span>
          </div>

          {!activeWorkspaceId && (
            <div className="empty-state documents-empty-state">
              Please select or create a workspace to view documents.
            </div>
          )}

          {activeWorkspaceId && loading && (
            <div className="empty-state documents-empty-state">
              <LoaderCircle size={20} className="spin" />
              <span>Loading documents...</span>
            </div>
          )}

          {activeWorkspaceId && !loading && error && (
            <div className="empty-state documents-empty-state">
              <p>{error}</p>
              <button
                type="button"
                className="button"
                onClick={() =>
                  void fetchDocuments(activeWorkspaceId).catch(() => undefined)
                }
              >
                <RefreshCw size={15} />
                Retry
              </button>
            </div>
          )}

          {activeWorkspaceId && !loading && !error && (
            <>
              <div className="documents-list">
                {filteredDocuments.map((doc) => (
                  <article className="document-row" key={doc.id}>
                    <div className="document-info">
                      <div className="document-icon">
                        <FileText size={19} />
                      </div>

                      <div className="document-copy">
                        <strong className="document-name" title={doc.name}>
                          {doc.name}
                        </strong>

                        <span className="document-metadata">
                          {doc.mimeType.split("/").pop()?.toUpperCase()}{" "}
                          {formatSize(doc.size)}{" "}
                          {new Date(doc.createdAt).toLocaleDateString()}
                        </span>

                        <span
                          className={`status document-status ${
                            doc.status === "PROCESSING"
                              ? "processing"
                              : doc.status.toLowerCase()
                          }`}
                        >
                          {formatStatus(doc.status)}
                        </span>

                        {doc.status === "FAILED" && doc.errorMessage && (
                          <span className="document-metadata">
                            {doc.errorMessage}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="document-actions">
                      <button
                        type="button"
                        className="button document-preview-button"
                        title="Preview document"
                        aria-label={`Preview ${doc.name}`}
                        onClick={() => setPreviewDocumentId(doc.id)}
                        disabled={doc.status === "PROCESSING"}
                      >
                        <Eye size={15} />
                        <span>Preview</span>
                      </button>

                      <button
                        type="button"
                        className="button document-action-button"
                        title="Delete document"
                        aria-label={`Delete ${doc.name}`}
                        disabled={deletingId === doc.id}
                        onClick={() => void handleDelete(doc.id, doc.name)}
                      >
                        {deletingId === doc.id ? (
                          <LoaderCircle size={15} className="spin" />
                        ) : (
                          <Trash2 size={15} />
                        )}
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {filteredDocuments.length === 0 && (
                <div className="empty-state documents-empty-state">
                  {documents.length === 0
                    ? "No documents uploaded to this workspace yet."
                    : "No documents match your search."}
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {previewDocumentId && (
        <DocumentPreviewModal
          documentId={previewDocumentId}
          onClose={() => setPreviewDocumentId(null)}
        />
      )}
    </>
  );
};

export default DocumentsPage;
