-- Initial schema for Cổng Thư viện Số Điện tử (digital-library)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users (Admin & Reader)
CREATE TABLE IF NOT EXISTS users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username      VARCHAR(64) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name     VARCHAR(160) NOT NULL DEFAULT '',
    role          VARCHAR(20) NOT NULL DEFAULT 'reader' CHECK (role IN ('admin', 'reader')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Dynamic hierarchical categories grouped by Navbar section
CREATE TABLE IF NOT EXISTS categories (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    section     VARCHAR(32) NOT NULL CHECK (section IN ('books', 'documents', 'videos', 'audio', 'movements')),
    parent_id   UUID REFERENCES categories(id) ON DELETE CASCADE,
    name        VARCHAR(160) NOT NULL,
    slug        VARCHAR(180) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    sort_order  INT NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (section, slug)
);

CREATE INDEX IF NOT EXISTS idx_categories_section_parent ON categories(section, parent_id, sort_order);

-- Unified resources: Sách, Tài liệu (Văn bản), Videos, Phòng Audio, Phong trào
CREATE TABLE IF NOT EXISTS resources (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    section          VARCHAR(32) NOT NULL CHECK (section IN ('books', 'documents', 'videos', 'audio', 'movements')),
    category_id      UUID REFERENCES categories(id) ON DELETE SET NULL,
    title            VARCHAR(300) NOT NULL,
    slug             VARCHAR(320) NOT NULL UNIQUE,
    summary          TEXT NOT NULL DEFAULT '',
    content          TEXT NOT NULL DEFAULT '',
    author           VARCHAR(200) NOT NULL DEFAULT '',
    publisher        VARCHAR(200) NOT NULL DEFAULT '',
    publish_year     INT,
    -- Document-specific metadata (Văn bản điều hành)
    doc_number       VARCHAR(100) NOT NULL DEFAULT '',
    issued_date      DATE,
    issuing_agency   VARCHAR(240) NOT NULL DEFAULT '',
    -- Local media / file paths (served via /api/v1/media/...)
    cover_url        TEXT NOT NULL DEFAULT '',
    file_url         TEXT NOT NULL DEFAULT '',
    audio_url        TEXT NOT NULL DEFAULT '',
    video_url        TEXT NOT NULL DEFAULT '',
    duration_seconds INT NOT NULL DEFAULT 0,
    is_featured      BOOLEAN NOT NULL DEFAULT FALSE,
    view_count       INT NOT NULL DEFAULT 0,
    published_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by       UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_resources_section_category ON resources(section, category_id);
CREATE INDEX IF NOT EXISTS idx_resources_featured ON resources(is_featured, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_resources_published ON resources(published_at DESC);

-- Book chapters (Mục lục chương)
CREATE TABLE IF NOT EXISTS book_chapters (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource_id    UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
    chapter_number INT NOT NULL,
    title          VARCHAR(240) NOT NULL,
    content        TEXT NOT NULL DEFAULT '',
    sort_order     INT NOT NULL DEFAULT 0,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (resource_id, chapter_number)
);

CREATE INDEX IF NOT EXISTS idx_book_chapters_resource ON book_chapters(resource_id, sort_order);

-- Book pages (Trang sách cho trình đọc lật trang 3D)
CREATE TABLE IF NOT EXISTS book_pages (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
    chapter_id  UUID REFERENCES book_chapters(id) ON DELETE SET NULL,
    page_number INT NOT NULL,
    content     TEXT NOT NULL DEFAULT '',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (resource_id, page_number)
);

CREATE INDEX IF NOT EXISTS idx_book_pages_resource ON book_pages(resource_id, page_number);
