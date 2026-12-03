import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Upload,
  FileText,
  X,
  CheckCircle,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import { useDocumentStore } from "../features/documents/document.store";
import { useWorkspaceStore } from "../features/workspaces/workspace.store";

interface UploadResult {
  name: string;
  success: boolean;
  message: string;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".txt", ".md"];

const getExtension = (filename: string) =>
  filename.slice(filename.lastIndexOf(".")).toLowerCase();

const UploadPage = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadResults, setUploadResults] = useState<UploadResult[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [validationError, setValidationError] = useState("");

  const activeWorkspaceId = useWorkspaceStore(
    (state) => state.activeWorkspaceId
  );

  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const setActiveWorkspace = useWorkspaceStore(
    (state) => state.setActiveWorkspace
  );

  const uploadDocument = useDocumentStore(
    (state) => state.uploadDocument
  );

  const activeWorkspace = workspaces.find(
    (workspace) => workspace.id === activeWorkspaceId
  );

  const handleFiles = (files: FileList | null) => {
    if (!files) return;

    setValidationError("");

    const incomingFiles = Array.from(files);
    const validFiles: File[] = [];
    const errors: string[] = [];

    for (const file of incomingFiles) {
      const extension = getExtension(file.name);

      if (!ALLOWED_EXTENSIONS.includes(extension)) {
        errors.push(`${file.name}: Unsupported file format.`);
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        errors.push(`${file.name}: File exceeds the 10 MB limit.`);
        continue;
      }

      if (
        selectedFiles.some(
          (existing) =>
            existing.name === file.name &&
            existing.size === file.size &&
            existing.lastModified === file.lastModified
        ) ||
        validFiles.some(
          (existing) =>
            existing.name === file.name &&
            existing.size === file.size &&
            existing.lastModified === file.lastModified
        )
      ) {
        continue;
      }

      validFiles.push(file);
    }

    setSelectedFiles((previous) => [...previous, ...validFiles]);

    if (errors.length > 0) {
      setValidationError(errors.join(" "));
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  const handleUpload = async () => {
    if (!activeWorkspaceId) {
      setValidationError("Please select a workspace before uploading.");
      return;
    }

    if (selectedFiles.length === 0) {
      setValidationError("Please select at least one document.");
      return;
    }

    setIsUploading(true);
    setValidationError("");
    setUploadResults([]);

    const results: UploadResult[] = [];

    for (const file of selectedFiles) {
      try {
        await uploadDocument(file, activeWorkspaceId);

        results.push({
          name: file.name,
          success: true,
          message: "Uploaded successfully. Processing started.",
        });
      } catch (error: any) {
        results.push({
          name: file.name,
          success: false,
          message:
            error.response?.data?.message ||
            "Upload failed. Please try again.",
        });
      }

      setUploadResults([...results]);
    }

    const successfulUploads = results.filter(
      (result) => result.success
    ).length;

    setSelectedFiles((previous) =>
      previous.filter(
        (file) =>
          !results.some(
            (result) =>
              result.success && result.name === file.name
          )
      )
    );

    setIsUploading(false);

    if (successfulUploads > 0) {
      const allSuccessful = successfulUploads === results.length;

      if (allSuccessful) {
        setTimeout(() => navigate("/documents"), 1200);
      }
    }
  };

  return (
    <div>
      <div className="page-heading">
        <div>
          <h1>Upload Documents</h1>
          <p>Add documents to your AI knowledge base.</p>
        </div>
      </div>

      <section className="card">
        <div style={{ marginBottom: 22 }}>
          <label
            htmlFor="upload-workspace"
            style={{
              display: "block",
              marginBottom: 8,
              fontWeight: 600,
            }}
          >
            Select Workspace
          </label>

          <select
            id="upload-workspace"
            className="input"
            value={activeWorkspaceId || ""}
            disabled={isUploading}
            onChange={(event) => {
              if (event.target.value) {
                setActiveWorkspace(event.target.value);
              }
            }}
          >
            <option value="">Choose a workspace</option>

            {workspaces.map((workspace) => (
              <option key={workspace.id} value={workspace.id}>
                {workspace.name}
              </option>
            ))}
          </select>

          {!activeWorkspace && (
            <p className="muted" style={{ marginTop: 8 }}>
              Please create or select a workspace before uploading.
            </p>
          )}
        </div>

        <div
          className="upload-zone"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();

            if (!isUploading) {
              handleFiles(event.dataTransfer.files);
            }
          }}
          onClick={() => {
            if (!isUploading) {
              fileInputRef.current?.click();
            }
          }}
          style={{
            cursor: isUploading ? "not-allowed" : "pointer",
            opacity: isUploading ? 0.6 : 1,
          }}
        >
          <Upload size={38} />

          <h3>Drag and drop your files here</h3>

          <p>Or click to browse files from your computer.</p>

          <span className="button button-primary">
            Browse Files
          </span>

          <p style={{ marginTop: 18 }}>
            Supported formats: PDF, DOCX, TXT, MD  Maximum 10 MB per file
          </p>

          <input
            ref={fileInputRef}
            type="file"
            hidden
            multiple
            accept=".pdf,.docx,.txt,.md"
            disabled={isUploading}
            onChange={(event) => {
              handleFiles(event.target.files);
              event.target.value = "";
            }}
          />
        </div>

        {validationError && (
          <div
            role="alert"
            style={{ color: "#dc2626", marginTop: 16 }}
          >
            <AlertCircle size={16} style={{ verticalAlign: "middle" }} />{" "}
            {validationError}
          </div>
        )}

        {selectedFiles.length > 0 && (
          <div style={{ marginTop: 25 }}>
            <div className="card-heading">
              <h2>Selected Files</h2>

              <span className="muted">
                {selectedFiles.length} files
              </span>
            </div>

            {selectedFiles.map((file, index) => (
              <div
                className="document-row"
                key={`${file.name}-${file.lastModified}-${index}`}
              >
                <div className="document-info">
                  <div className="document-icon">
                    <FileText size={18} />
                  </div>

                  <div>
                    <strong>{file.name}</strong>

                    <span>
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  className="button"
                  disabled={isUploading}
                  aria-label={`Remove ${file.name}`}
                  onClick={() => removeFile(index)}
                >
                  <X size={16} />
                </button>
              </div>
            ))}

            <button
              type="button"
              className="button button-primary"
              style={{ marginTop: 20 }}
              disabled={isUploading || !activeWorkspaceId}
              onClick={() => void handleUpload()}
            >
              {isUploading ? (
                <>
                  <LoaderCircle size={16} className="spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload size={16} />
                  Upload Documents
                </>
              )}
            </button>
          </div>
        )}

        {uploadResults.length > 0 && (
          <div style={{ marginTop: 25 }}>
            <h2>Upload Results</h2>

            {uploadResults.map((result, index) => (
              <div
                className="document-row"
                key={`${result.name}-${index}`}
              >
                <div className="document-info">
                  {result.success ? (
                    <CheckCircle size={19} color="#16a34a" />
                  ) : (
                    <AlertCircle size={19} color="#dc2626" />
                  )}

                  <div>
                    <strong>{result.name}</strong>
                    <span>{result.message}</span>
                  </div>
                </div>
              </div>
            ))}

            {!isUploading &&
              uploadResults.some((result) => !result.success) && (
                <p className="muted">
                  Failed files remain selected so you can retry them.
                </p>
              )}
          </div>
        )}
      </section>
    </div>
  );
};

export default UploadPage;
