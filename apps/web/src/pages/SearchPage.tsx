
import React, { useEffect, useMemo, useState } from "react";

import {
  Search,
  FileText,
  Sparkles,
  LoaderCircle,
  AlertCircle,
  X,
  CheckCircle2,
} from "lucide-react";

import { useWorkspaceStore } from "../features/workspaces/workspace.store";
import { useDocumentStore } from "../features/documents/document.store";
import { searchService } from "../features/search/search.service";

import type { SearchResult } from "../features/search/search.service";

const SearchPage = () => {
  const activeWorkspaceId = useWorkspaceStore(
    (state) => state.activeWorkspaceId
  );

  const documents = useDocumentStore((state) => state.documents);
  const documentsLoading = useDocumentStore((state) => state.loading);

  const fetchDocuments = useDocumentStore(
    (state) => state.fetchDocuments
  );

  const [selectedDocumentId, setSelectedDocumentId] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const completedDocuments = useMemo(
    () =>
      documents.filter(
        (document) => document.status === "COMPLETED"
      ),
    [documents]
  );

  const selectedDocument = completedDocuments.find(
    (document) => document.id === selectedDocumentId
  );

  useEffect(() => {
    setSelectedDocumentId("");
    setQuery("");
    setResults([]);
    setSearched(false);
    setError(null);

    if (activeWorkspaceId) {
      fetchDocuments(activeWorkspaceId).catch((err) => {
        console.error("Unable to load workspace documents:", err);
      });
    }
  }, [activeWorkspaceId, fetchDocuments]);

  useEffect(() => {
    if (!selectedDocumentId && completedDocuments.length > 0) {
      setSelectedDocumentId(completedDocuments[0].id);
    }
  }, [completedDocuments, selectedDocumentId]);

  const handleSearch = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!activeWorkspaceId) {
      setError("Please select a workspace.");
      return;
    }

    if (!selectedDocumentId) {
      setError("Please select a document.");
      return;
    }

    if (!query.trim()) {
      setError("Please enter your question.");
      return;
    }

    setLoading(true);
    setError(null);
    setSearched(true);
    setResults([]);

    try {
      const response = await searchService.search(
        activeWorkspaceId,
        selectedDocumentId,
        query.trim(),
        5
      );

      setResults(
        response.results.filter(
          (result) => result.documentId === selectedDocumentId
        )
      );
    } catch (err) {
      console.error("Document search failed:", err);
      setError("Unable to search this document. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const clearSearch = () => {
    setQuery("");
    setResults([]);
    setError(null);
    setSearched(false);
  };

  const changeDocument = (documentId: string) => {
    setSelectedDocumentId(documentId);
    setResults([]);
    setSearched(false);
    setError(null);
  };

  return (
    <div className="search-page">
      <div className="page-heading">
        <div>
          <h1>Document Search</h1>
          <p>
            Find answers directly from your uploaded knowledge base.
          </p>
        </div>
      </div>

      <section className="card search-main-card">
        <form onSubmit={handleSearch}>
          <div className="search-document-header">
            <div>
              <label htmlFor="search-document">
                Select document
              </label>
              <p>
                Choose which document KnowHub AI should search.
              </p>
            </div>

            <span className="search-document-count">
              <FileText size={14} />
              {completedDocuments.length} available
            </span>
          </div>

          <div className="search-document-select-wrap">
            <FileText size={19} />

            <select
              id="search-document"
              value={selectedDocumentId}
              onChange={(event) =>
                changeDocument(event.target.value)
              }
              disabled={documentsLoading || loading}
            >
              <option value="">
                {documentsLoading
                  ? "Loading documents..."
                  : "Choose a document"}
              </option>

              {completedDocuments.map((document) => (
                <option key={document.id} value={document.id}>
                  {document.originalName || document.name}
                </option>
              ))}
            </select>
          </div>

          {selectedDocument && (
            <div className="search-selected-document">
              <CheckCircle2 size={16} />
              <span>
                Searching inside{" "}
                <strong>
                  {selectedDocument.originalName ||
                    selectedDocument.name}
                </strong>
              </span>
            </div>
          )}

          <div className="search-input-label">
            <label htmlFor="document-search-query">
              Ask a question
            </label>
          </div>

          <div className="search-box">
            <Sparkles size={19} />

            <input
              id="document-search-query"
              type="text"
              placeholder="e.g. What is the password reset process?"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              disabled={loading || !selectedDocumentId}
            />

            {query && (
              <button
                type="button"
                className="search-clear-button"
                onClick={clearSearch}
                disabled={loading}
                aria-label="Clear search"
              >
                <X size={17} />
              </button>
            )}

            <button
              type="submit"
              className="search-submit-button"
              disabled={
                loading ||
                !query.trim() ||
                !activeWorkspaceId ||
                !selectedDocumentId
              }
            >
              {loading ? (
                <LoaderCircle size={18} className="spin" />
              ) : (
                <Search size={18} />
              )}
              <span>{loading ? "Searching..." : "Search"}</span>
            </button>
          </div>
        </form>

        <div className="search-scope-note">
          <AlertCircle size={15} />
          <span>
            Search is restricted to the selected document. Other
            workspace documents are excluded.
          </span>
        </div>

        {!activeWorkspaceId && (
          <div className="search-workspace-warning">
            <AlertCircle size={20} />
            <div>
              <strong>No workspace selected</strong>
              <p>Select a workspace before searching.</p>
            </div>
          </div>
        )}

        {activeWorkspaceId &&
          !documentsLoading &&
          completedDocuments.length === 0 && (
            <div className="search-workspace-warning">
              <AlertCircle size={20} />
              <div>
                <strong>No completed documents</strong>
                <p>
                  Upload a document and wait until processing is completed.
                </p>
              </div>
            </div>
          )}
      </section>

      {error && (
        <div className="search-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="search-loading">
          <LoaderCircle size={25} className="spin" />
          <div>
            <strong>Searching your document</strong>
            <p>Finding the most relevant information...</p>
          </div>
        </div>
      )}

      {searched && !loading && !error && (
        <section className="search-results">
          <div className="search-results-heading">
            <div>
              <span className="search-section-eyebrow">
                DOCUMENT SEARCH
              </span>

              <h2>Search Results</h2>

              <p className="muted">
                Source:{" "}
                <strong>
                  {selectedDocument?.originalName ||
                    selectedDocument?.name}
                </strong>
              </p>

              <p className="search-question">
                <Search size={15} />
                {query.trim()}
              </p>
            </div>

            {results.length > 0 && (
              <span className="search-result-count">
                {results.length}{" "}
                {results.length === 1 ? "result" : "results"}
              </span>
            )}
          </div>

          {results.length > 0 ? (
            <div className="search-group-list">
              {results.map((result) => (
                <article
                  className="card search-chunk"
                  key={`${result.documentId}-${result.chunkIndex}`}
                >
                  <div className="search-chunk-heading">
                    <span className="search-chunk-file">
                      <FileText size={17} />
                      {result.filename}
                    </span>

                    <span className="search-match-score">
                      Similarity: {result.score.toFixed(3)}
                    </span>
                  </div>

                  <p className="search-result-content">
                    {result.content}
                  </p>

                  <div className="search-chunk-footer">
                    <span>
                      <Sparkles size={14} />
                      Relevant document passage
                    </span>

                    <span>Chunk #{result.chunkIndex + 1}</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="card search-empty-state">
              <div className="search-empty-icon">
                <Search size={27} />
              </div>

              <h3>No relevant information found</h3>

              <p>
                We couldn't find a sufficiently relevant passage in{" "}
                <strong>
                  {selectedDocument?.originalName ||
                    selectedDocument?.name}
                </strong>
                .
              </p>

              <span>
                Try using different words or asking a more specific question.
              </span>
            </div>
          )}
        </section>
      )}

      {!searched && !loading && (
        <div className="search-initial-state">
          <div className="search-initial-icon">
            <Sparkles size={30} />
          </div>

          <h3>Search inside your documents</h3>

          <p>
            Select a document, ask a question, and discover relevant
            information from its contents.
          </p>
        </div>
      )}
    </div>
  );
};

export default SearchPage;
