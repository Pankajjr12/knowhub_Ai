# KnowHub AI

**KnowHub AI** is an AI-powered knowledge management platform that helps
people organize documents, search their content, and ask questions in
natural language. It uses Retrieval-Augmented Generation (RAG) to find
relevant information in uploaded documents and generate answers grounded
in that content.

The goal is simple: instead of manually opening and reading many files,
users can upload their knowledge base, ask a question, and receive a
concise answer with source references.

------------------------------------------------------------------------

## Table of Contents

-   [What KnowHub AI Does](#what-knowhub-ai-does)
-   [Key Features](#key-features)
-   [How It Works](#how-it-works)
-   [Technology Stack](#technology-stack)
-   [Project Structure](#project-structure)
-   [Application Flow](#application-flow)
-   [Local Development Setup](#local-development-setup)
-   [Environment Configuration](#environment-configuration)
-   [Useful Commands](#useful-commands)
-   [Security](#security)
-   [Current Scope](#current-scope)
-   [Future Improvements](#future-improvements)

------------------------------------------------------------------------

## What KnowHub AI Does

KnowHub AI gives each user a private place to manage documents and
retrieve knowledge from them.

A typical use case:

1.  A user signs in and creates or selects a workspace.
2.  The user uploads a PDF, DOCX, TXT, or Markdown document.
3.  The backend extracts the text and divides it into smaller chunks.
4.  The application creates embeddings for those chunks and stores them
    in Qdrant.
5.  The user asks a question in AI Chat or searches within a selected
    document.
6.  The system retrieves relevant chunks and uses them as context for an
    AI-generated answer.
7.  The response can include source information so the user can trace
    the answer back to the uploaded material.

KnowHub AI is designed to answer from the documents available in the
selected workspace, rather than treating the uploaded files as ordinary
attachments.

## Key Features

### Authentication and account management

-   User registration and login.
-   JWT-based access and refresh token authentication.
-   HTTP-only refresh-token cookie handling.
-   Profile updates and password changes.
-   Refresh-token session storage and revocation.

### Workspaces

-   Create and manage separate workspaces.
-   Keep documents and conversations associated with a workspace.
-   Select the active workspace when using the application.
-   Enforce workspace ownership in protected API operations.

### Document management

-   Upload PDF, DOCX, TXT, and Markdown files.
-   Enforce a 10 MB upload limit.
-   View document lists and processing status.
-   Preview extracted document content.
-   Delete documents and their associated vector data.
-   Track document processing states such as `UPLOADED`, `PROCESSING`,
    `COMPLETED`, and `FAILED`.

### AI chat

-   Ask questions using natural language.
-   Retrieve relevant document chunks from the selected workspace.
-   Generate answers using the retrieved context.
-   Display source information with answers.
-   Save conversations and messages so users can revisit chat history.
-   Return a clear response when the available documents do not contain
    the requested information.

### Semantic search

-   Search document content by meaning, not only by exact keyword.
-   Select a specific completed document for targeted search.
-   Return relevant text chunks with similarity scores.
-   Scope retrieval to the selected workspace and document.

### Dashboard and user experience

-   Workspace-aware dashboard information.
-   Recent documents and conversations.
-   Responsive application layout.
-   Light, dark, and system theme options.

------------------------------------------------------------------------

## How It Works

KnowHub AI uses a Retrieval-Augmented Generation (RAG) pipeline.

``` text
                 DOCUMENT UPLOAD
                       |
                       v
              Express API / Multer
                       |
                       v
               File validation
                       |
                       v
             Text extraction
          (PDF / DOCX / TXT / MD)
                       |
                       v
                Text chunking
                       |
                       v
             Ollama embeddings
                       |
                       v
                 Qdrant
             Vector collection
                       |
                       |
                       v
USER QUESTION ---> Express API
                       |
                       v
              Query embedding
                       |
                       v
            Qdrant similarity search
                       |
                       v
             Relevant text chunks
                       |
                       v
              RAG prompt building
                       |
                       v
                Ollama LLM
                       |
                       v
             Answer with sources
```

### Document indexing

1.  The API receives an authenticated upload request.
2.  Multer checks the allowed file type, extension, and upload size.
3.  A validation middleware checks the file contents at a basic
    signature/encoding level.
4.  The document processor extracts text from the file.
5.  The text is split into smaller chunks suitable for retrieval.
6.  Ollama creates an embedding vector for each chunk.
7.  The vectors and associated metadata are stored in Qdrant.
8.  The document status is updated as processing completes or fails.

### Question answering

1.  The user submits a question from a workspace.
2.  The backend creates an embedding for the question.
3.  Qdrant searches for similar chunks, scoped to the workspace.
4.  The backend filters and ranks the retrieved results.
5.  The RAG prompt combines the question with the retrieved document
    context.
6.  The configured language model generates an answer.
7.  The API returns the answer and source metadata.

**Important:** RAG improves grounding, but it does not guarantee that
every generated statement is correct. Users should check the cited
source material for important decisions.

------------------------------------------------------------------------

## Technology Stack

  Area                                   Technologies
  -------------------------------------- --------------------------------
  Frontend                               React, TypeScript, Vite
  Routing                                React Router
  State management                       Zustand
  Server state and data fetching         TanStack Query
  HTTP client                            Axios
  Backend                                Node.js, Express, TypeScript
  Database                               MySQL
  ORM                                    Prisma
  Vector database                        Qdrant
  AI orchestration                       LangChain.js
  Local embeddings                       Ollama, `qwen3-embedding:0.6b`
  Local language model                   Ollama, `qwen2.5:1.5b`
  Document extraction                    `pdf-parse`, `mammoth`
  File uploads                           Multer
  Validation                             Zod
  Authentication                         JWT, bcrypt
  Infrastructure for local development   Docker, Redis, Qdrant, MySQL

The application currently uses Ollama for local model inference. The
architecture can be extended to use hosted model providers for a
production deployment.

------------------------------------------------------------------------

## Project Structure

The repository is organized as a monorepo with separate frontend and
backend applications.

``` text
knowhub-ai/
|
|-- apps/
|   |
|   |-- web/                         # React frontend
|   |   |-- src/
|   |       |-- components/
|   |       |-- layouts/
|   |       |-- pages/
|   |       |-- features/
|   |       |   |-- auth/
|   |       |   |-- dashboard/
|   |       |   |-- documents/
|   |       |   |-- workspaces/
|   |       |   |-- chat/
|   |       |   |-- search/
|   |       |-- hooks/
|   |       |-- services/
|   |       |-- store/
|   |       |-- types/
|   |
|   |-- api/                         # Express backend
|       |-- src/
|           |-- config/
|           |-- lib/
|           |-- middleware/
|           |-- modules/
|           |   |-- auth/
|           |   |-- users/
|           |   |-- workspaces/
|           |   |-- documents/
|           |   |-- chat/
|           |   |-- search/
|           |   |-- rag/
|           |-- scripts/
|
|-- prisma/
|   |-- schema.prisma
|   |-- migrations/
|
|-- .gitignore
|-- package.json
|-- README.md
```

The exact contents may evolve as the project grows. The API's RAG module
contains the retrieval, prompt, embedding, vector-store, and
language-model logic.

------------------------------------------------------------------------

## Application Flow

### Frontend

The React application provides the user interface for authentication,
workspace selection, document management, chat, and search.

The frontend communicates with the Express API through service modules.
Zustand stores client-side application state, while TanStack Query can
manage server-state fetching and caching.

### Backend

The Express API handles: - Authentication and authorization. - Workspace
and document operations. - File uploads and document processing. - Chat
and conversation history. - Semantic search. - RAG retrieval and answer
generation.

### Data storage

-   **MySQL** stores relational application data such as users,
    sessions, workspaces, documents, conversations, and messages.
-   **Qdrant** stores document chunk embeddings and metadata for
    semantic retrieval.
-   **Local file storage** holds uploaded source documents during local
    development.
-   **Redis** is included in the development infrastructure for
    background-job capabilities.

------------------------------------------------------------------------

## Local Development Setup

### Prerequisites

Install or prepare:

-   Node.js and npm.
-   Docker Desktop.
-   Ollama.
-   Git (optional, for version control).
-   The required Ollama models.

### 1. Clone the repository

``` bash
git clone <your-repository-url>
cd knowhub-ai
```

If you already have the project locally, open a terminal in the project
root.

### 2. Install dependencies

``` bash
npm install
```

### 3. Start infrastructure services

Start the project's configured Docker services for MySQL, Redis, and
Qdrant.

If your repository contains a Docker Compose file, use the service
definitions in that file. Otherwise, use the container configuration you
have set up locally.

Confirm that MySQL, Redis, and Qdrant are running before starting the
API.

### 4. Configure environment variables

Create the required local environment files using the variable names
expected by the application. See [Environment
Configuration](#environment-configuration).

Never commit real passwords, tokens, or API keys.

### 5. Start Ollama

Start the Ollama service and make sure the configured embedding and chat
models are available.

For the current local setup, the model names are:

``` text
qwen3-embedding:0.6b
qwen2.5:1.5b
```

If they are not installed, pull them with:

``` bash
ollama pull qwen3-embedding:0.6b
ollama pull qwen2.5:1.5b
```

### 6. Prepare the database

Run the Prisma migration workflow configured for this repository. Ensure
that the database exists and that the API's database user has the
required permissions.

Do not run destructive database reset commands against a database
containing data you want to keep.

### 7. Start the backend

From the repository root:

``` bash
npm run dev:api
```

The API health endpoint is:

``` text
http://localhost:5000/api/health
```

### 8. Start the frontend

In a second terminal:

``` bash
npm run dev -w apps/web
```

Open the local URL printed by Vite in the terminal.

------------------------------------------------------------------------

## Environment Configuration

The project uses environment variables for database access,
authentication secrets, service URLs, and AI configuration.

Typical configuration areas include:

  Area                  Configuration
  --------------------- -----------------------------------------------------------
  Database              MySQL host, port, username, password, and database name
  Authentication        Access-token and refresh-token secrets
  Frontend connection   Allowed web application URL
  Qdrant                URL, collection name, and embedding dimensions
  Ollama                Base URL, embedding model, and chat model
  RAG                   Retrieval limits and relevance thresholds
  Redis                 Redis connection settings, if background jobs are enabled

The API's current local setup uses MySQL on host port `3307`, Qdrant on
`6333`, and Ollama on `11434`. Your local configuration may differ.

Use the actual variable names in your `.env` files and source code when
creating `.env.example` templates. Put placeholder values in example
files, never real secrets.

**Never publish these files:** - `.env` - `apps/api/.env` -
`apps/web/.env`

------------------------------------------------------------------------

## Useful Commands

Run commands from the repository root unless stated otherwise.

  Purpose                         Command
  ------------------------------- ------------------------------------
  Install dependencies            `npm install`
  Start API in development        `npm run dev:api`
  Start frontend in development   `npm run dev -w apps/web`
  Build API                       `npm run build -w apps/api`
  Build frontend                  `npm run build -w apps/web`
  Check API health                `http://localhost:5000/api/health`

------------------------------------------------------------------------

## Security

Security controls implemented in the API include:

-   Protected routes using authentication middleware.
-   Workspace ownership checks for workspace-scoped operations.
-   JWT access and refresh tokens signed and verified with HS256.
-   HTTP-only refresh-token cookies.
-   Password hashing with bcrypt.
-   Refresh-token hashes stored in the database.
-   Helmet security headers.
-   Restricted CORS configuration.
-   JSON request body size limit.
-   General API and authentication rate limiting.
-   File upload size, extension, and MIME-type checks.
-   Basic file-content validation for PDF, DOCX, TXT, and Markdown
    uploads.
-   Centralized API error handling that avoids returning internal server
    error details.

These controls are a foundation, not a substitute for a full production
security review. Before public deployment, review proxy configuration,
HTTPS, secret management, file storage, malware scanning, backups,
logging, dependency vulnerabilities, and rate limits.

------------------------------------------------------------------------

## Current Scope

KnowHub AI is being developed incrementally. The current project
includes the core authentication, workspace, document, RAG chat, and
semantic search workflows.

Some infrastructure and architecture components may be present before
their full production workflows are enabled. In particular, Redis is
available in the development stack for background processing, and
deployment-specific configuration still needs to be completed for a
production environment.

------------------------------------------------------------------------

## Future Improvements

Possible next improvements include:

-   Production deployment with managed database and vector storage.
-   Background document processing with Redis and BullMQ.
-   More robust file inspection and malware scanning.
-   Improved observability, structured logging, and automated tests.
-   Document re-indexing and processing retry workflows.
-   More advanced retrieval, reranking, and evaluation.
-   Workspace-level roles and permissions.
-   Improved export, sharing, and administration features.

------------------------------------------------------------------------

## Project Goal

KnowHub AI aims to make organizational knowledge easier to store,
search, and use. By combining document management with semantic
retrieval and language models, it turns static files into a searchable,
conversational knowledge base.
