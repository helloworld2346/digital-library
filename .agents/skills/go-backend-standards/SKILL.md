---
name: go-backend-standards
description: Go (Gin + pgx/v5) backend architecture, RBAC, local storage streaming, and verification rules.
---

# Go Backend Standards (`digital-library`)

Use when writing or modifying Go code, SQL migrations, handlers, or tests in `backend/`.

## Architecture
- **Stack**: Go + `Gin` + `pgx/v5` + PostgreSQL + local disk storage.
- **Keep it lean** (`karpathy-guidelines`): Flat, clean packages (`internal/config`, `internal/db`, `internal/models`, `internal/auth`, `internal/handlers`, `internal/storage`). Avoid unnecessary abstraction layers.
- **Sections**: Navbar section keys are `books`, `documents`, `videos`, `audio`, `movements`.
- **Dynamic Categories**: `categories` supports hierarchical `parent_id` tree scoped by `section`.
- **Resources**: Unified `resources` table with typed metadata (e.g., `doc_number`, `issued_date`, `issuing_agency` for `documents`; `author`, `publisher`, `publish_year` for `books`; `duration_seconds` for `audio`/`videos`). Book content stored in `book_chapters` / `book_pages`.
- **Media Streaming**: Serve uploaded files via `http.ServeContent` (supports HTTP `Range` requests for instant seeking on `.mp3`, `.m4a`, `.mp4`). Validate/sanitize file paths to prevent traversal.
- **Security**: Load `JWT_SECRET`, DB URL, and admin bootstrap credentials from `.env`/environment variables. Protect all mutating category/resource/upload routes with JWT + Admin role middleware.
- **Verification**: Always run `go test ./...` and `go build ./...` before reporting completion.
