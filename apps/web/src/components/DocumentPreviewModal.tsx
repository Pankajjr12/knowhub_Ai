import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  FileText,
  LoaderCircle,
  X,
} from "lucide-react";

import {
  documentService,
  type DocumentContent,
} from "../features/documents/document.service";

import type { ChatSource } from "../features/chat/chat.types";

interface DocumentPreviewModalProps {
  documentId: string;
  onClose: () => void;
  highlightChunks?: ChatSource[];
}

interface HighlightRange {
  start: number;
  end: number;
}

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
};

const getHighlightRanges = (
  text: string,
  chunks: ChatSource[]
): HighlightRange[] => {
  if (
    typeof text !== "string" ||
    !Array.isArray(chunks) ||
    chunks.length === 0
  ) {
    return [];
  }

  const normalizedText: string[] = [];
  const originalIndexes: number[] = [];

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (/\s/.test(char)) {
      if (
        normalizedText.length > 0 &&
        normalizedText[normalizedText.length - 1] !== " "
      ) {
        normalizedText.push(" ");
        originalIndexes.push(i);
      }
    } else {
      normalizedText.push(char.toLowerCase());
      originalIndexes.push(i);
    }
  }

  const searchableText = normalizedText.join("");
  const ranges: HighlightRange[] = [];

  for (const chunk of chunks) {
    if (!chunk || typeof chunk.content !== "string" || !chunk.content.trim()) {
      continue;
    }

    const searchableChunk = chunk.content
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();

    if (!searchableChunk) continue;

    let position = 0;

    while (position < searchableText.length) {
      const index = searchableText.indexOf(searchableChunk, position);

      if (index === -1) break;

      const start = originalIndexes[index];

      const lastIndex = index + searchableChunk.length - 1;

      const end = originalIndexes[lastIndex] + 1;

      ranges.push({ start, end });

      position = index + searchableChunk.length;
    }
  }

  ranges.sort((a, b) => a.start - b.start);

  return ranges.reduce<HighlightRange[]>((merged, range) => {
    const last = merged[merged.length - 1];

    if (last && range.start <= last.end) {
      last.end = Math.max(last.end, range.end);
    } else {
      merged.push({ ...range });
    }

    return merged;
  }, []);
};

const renderHighlightedText = (
  text: string,
  ranges: HighlightRange[],
  activeIndex: number,
  setHighlightRef: (index: number, element: HTMLElement | null) => void
): React.ReactNode => {
  if (typeof text !== "string") {
    return null;
  }

  if (ranges.length === 0) {
    return text;
  }

  const parts: React.ReactNode[] = [];
  let currentIndex = 0;

  ranges.forEach((range, index) => {
    if (range.start > currentIndex) {
      parts.push(
        <React.Fragment key={`text-${index}`}>
          {text.slice(currentIndex, range.start)}
        </React.Fragment>
      );
    }

    const isActive = index === activeIndex;

    parts.push(
      <mark
        key={`highlight-${index}`}
        ref={(element) => setHighlightRef(index, element)}
        style={{
          background: isActive
            ? "rgba(139, 92, 246, 0.45)"
            : "rgba(139, 92, 246, 0.25)",
          color: "#e9ddff",
          borderRadius: "3px",
          padding: "2px 0",
          boxShadow: isActive
            ? "inset 0 -3px 0 #c4b5fd, 0 0 0 1px rgba(167,139,250,0.5)"
            : "inset 0 -2px 0 #a78bfa",
          transition: "background 0.2s ease",
        }}
      >
        {text.slice(range.start, range.end)}
      </mark>
    );

    currentIndex = range.end;
  });

  if (currentIndex < text.length) {
    parts.push(
      <React.Fragment key="text-end">{text.slice(currentIndex)}</React.Fragment>
    );
  }

  return parts;
};

const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  documentId,
  onClose,
  highlightChunks = [],
}) => {
  const [content, setContent] = useState<DocumentContent | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeHighlightIndex, setActiveHighlightIndex] = useState(0);

  const highlightRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    let active = true;

    const loadContent = async () => {
      setLoading(true);
      setError(null);
      setContent(null);
      setActiveHighlightIndex(0);
      highlightRefs.current = [];

      try {
        const result = await documentService.getContent(documentId);

        if (active) {
          setContent(result);
        }
      } catch {
        if (active) {
          setError("Unable to load this document. Please try again.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadContent();

    return () => {
      active = false;
    };
  }, [documentId]);

  useEffect(() => {
    const previousOverflow = window.document.body.style.overflow;

    window.document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }

      if (event.key === "ArrowRight") {
        setActiveHighlightIndex((current) =>
          Math.min(current + 1, highlightRanges.length - 1)
        );
      }

      if (event.key === "ArrowLeft") {
        setActiveHighlightIndex((current) => Math.max(current - 1, 0));
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.document.body.style.overflow = previousOverflow;

      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const validHighlightChunks = Array.isArray(highlightChunks)
    ? highlightChunks.filter(
        (chunk) =>
          chunk &&
          typeof chunk.content === "string" &&
          chunk.content.trim().length > 0
      )
    : [];

  const highlightRanges = content
    ? getHighlightRanges(content.text, validHighlightChunks)
    : [];

  console.log("===== HIGHLIGHT DEBUG =====");

  console.table(
    validHighlightChunks.map((chunk, index) => ({
      index,
      chunkIndex: chunk.chunkIndex,
      filename: chunk.filename,
      contentLength: chunk.content.length,
      preview: chunk.content.slice(0, 150),
    }))
  );

  console.table(
    highlightRanges.map((range, index) => ({
      passage: index + 1,
      start: range.start,
      end: range.end,
      length: range.end - range.start,
      text: content?.text.slice(range.start, range.end).slice(0, 150),
    }))
  );

  console.table(
    validHighlightChunks.map((chunk) => ({
      chunkIndex: chunk.chunkIndex,
      score: chunk.score,
      contentLength: chunk.content?.length,
      preview: chunk.content?.slice(0, 100),
    }))
  );

  // Keep the selected index valid if the document or
  // retrieved source passages change.
  useEffect(() => {
    if (activeHighlightIndex >= highlightRanges.length) {
      setActiveHighlightIndex(0);
    }
  }, [activeHighlightIndex, highlightRanges.length]);

  // Automatically scroll to the selected highlighted passage.
  useEffect(() => {
    if (loading || highlightRanges.length === 0) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      const element = highlightRefs.current[activeHighlightIndex];

      element?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [loading, activeHighlightIndex, highlightRanges.length, content]);

  const setHighlightRef = (index: number, element: HTMLElement | null) => {
    highlightRefs.current[index] = element;
  };

  const goToPreviousHighlight = () => {
    setActiveHighlightIndex((current) => Math.max(current - 1, 0));
  };

  const goToNextHighlight = () => {
    setActiveHighlightIndex((current) =>
      Math.min(current + 1, highlightRanges.length - 1)
    );
  };

  const panelStyle: React.CSSProperties = {
    width: "min(900px, 94vw)",
    maxHeight: "88vh",
    display: "flex",
    flexDirection: "column",
    background: "#15151b",
    border: "1px solid #30303a",
    borderRadius: "18px",
    boxShadow: "0 28px 90px rgba(0,0,0,0.65)",
    overflow: "hidden",
    color: "#f4f4f5",
  };

  return (
    <div
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        background: "rgba(0,0,0,0.68)",
        backdropFilter: "blur(9px)",
        WebkitBackdropFilter: "blur(9px)",
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Document preview"
        style={panelStyle}
      >
        {/* Header */}
        <header
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
            padding: "20px 24px",
            borderBottom: "1px solid #30303a",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "13px",
              minWidth: 0,
            }}
          >
            <div
              style={{
                width: "44px",
                height: "44px",
                flexShrink: 0,
                display: "grid",
                placeItems: "center",
                borderRadius: "12px",
                background: "rgba(139,92,246,0.16)",
                color: "#b69aff",
              }}
            >
              <FileText size={22} />
            </div>

            <div style={{ minWidth: 0 }}>
              <h2
                style={{
                  margin: 0,
                  fontSize: "16px",
                  fontWeight: 650,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {content?.originalName || content?.name || "Document preview"}
              </h2>

              <div
                style={{
                  marginTop: "5px",
                  color: "#a1a1aa",
                  fontSize: "12px",
                }}
              >
                {content
                  ? `${content.fileType.toUpperCase()} · ${formatSize(
                      content.size
                    )}`
                  : "Loading document information..."}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close document preview"
            title="Close preview"
            style={{
              width: "38px",
              height: "38px",
              flexShrink: 0,
              display: "grid",
              placeItems: "center",
              border: "1px solid #393943",
              borderRadius: "10px",
              background: "#202027",
              color: "#d4d4d8",
              cursor: "pointer",
            }}
          >
            <X size={19} />
          </button>
        </header>

        {/* Preview toolbar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
            padding: "13px 24px",
            borderBottom: "1px solid #292932",
            background: "#191920",
          }}
        >
          <span
            style={{
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "1.1px",
              color: "#a1a1aa",
            }}
          >
            {highlightRanges.length > 0
              ? "DOCUMENT CONTENT · AI SOURCE HIGHLIGHTS"
              : "DOCUMENT CONTENT"}
          </span>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            {highlightRanges.length > 0 && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "4px 7px 4px 11px",
                  borderRadius: "9px",
                  background: "rgba(139,92,246,0.12)",
                  border: "1px solid rgba(139,92,246,0.25)",
                }}
              >
                <span
                  style={{
                    color: "#c4b5fd",
                    fontSize: "12px",
                    fontWeight: 600,
                    whiteSpace: "nowrap",
                  }}
                >
                  {activeHighlightIndex + 1} of {highlightRanges.length}
                </span>

                <button
                  type="button"
                  onClick={goToPreviousHighlight}
                  disabled={activeHighlightIndex === 0}
                  aria-label="Previous highlighted passage"
                  title="Previous highlight (←)"
                  style={{
                    width: "27px",
                    height: "27px",
                    display: "grid",
                    placeItems: "center",
                    border: "1px solid #49405f",
                    borderRadius: "6px",
                    background: "#24202e",
                    color: activeHighlightIndex === 0 ? "#666" : "#ddd6fe",
                    cursor:
                      activeHighlightIndex === 0 ? "not-allowed" : "pointer",
                    opacity: activeHighlightIndex === 0 ? 0.45 : 1,
                  }}
                >
                  <ChevronLeft size={16} />
                </button>

                <button
                  type="button"
                  onClick={goToNextHighlight}
                  disabled={activeHighlightIndex === highlightRanges.length - 1}
                  aria-label="Next highlighted passage"
                  title="Next highlight (→)"
                  style={{
                    width: "27px",
                    height: "27px",
                    display: "grid",
                    placeItems: "center",
                    border: "1px solid #49405f",
                    borderRadius: "6px",
                    background: "#24202e",
                    color:
                      activeHighlightIndex === highlightRanges.length - 1
                        ? "#666"
                        : "#ddd6fe",
                    cursor:
                      activeHighlightIndex === highlightRanges.length - 1
                        ? "not-allowed"
                        : "pointer",
                    opacity:
                      activeHighlightIndex === highlightRanges.length - 1
                        ? 0.45
                        : 1,
                  }}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}

            {content && (
              <span
                style={{
                  padding: "5px 10px",
                  borderRadius: "20px",
                  background: "rgba(34,197,94,0.12)",
                  color: "#86efac",
                  fontSize: "11px",
                  fontWeight: 600,
                }}
              >
                Extracted
              </span>
            )}
          </div>
        </div>

        {/* Content */}
        <div
          style={{
            minHeight: "220px",
            overflowY: "auto",
            padding: "26px",
            background: "#111116",
          }}
        >
          {loading && (
            <div
              style={{
                minHeight: "220px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "12px",
                color: "#a1a1aa",
              }}
            >
              <LoaderCircle size={28} className="spin" color="#a78bfa" />
              <span>Extracting document content...</span>
            </div>
          )}

          {!loading && error && (
            <div
              style={{
                minHeight: "220px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "12px",
                color: "#fca5a5",
                textAlign: "center",
              }}
            >
              <AlertCircle size={30} />
              <p>{error}</p>
            </div>
          )}

          {!loading && !error && content && (
            <pre
              style={{
                margin: 0,
                color: "#e4e4e7",
                fontFamily: "inherit",
                fontSize: "14px",
                lineHeight: 1.85,
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
              }}
            >
              {content.text}
            </pre>
          )}
        </div>

        {/* Footer */}
        <footer
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            padding: "14px 24px",
            borderTop: "1px solid #30303a",
            background: "#191920",
          }}
        >
          <span
            style={{
              color: "#71717a",
              fontSize: "12px",
            }}
          >
            KnowHub AI · Document Viewer
          </span>

          <button
            type="button"
            onClick={onClose}
            style={{
              padding: "9px 18px",
              border: "none",
              borderRadius: "9px",
              background: "#8155e9",
              color: "#fff",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Close Preview
          </button>
        </footer>
      </section>
    </div>
  );
};

export default DocumentPreviewModal;
