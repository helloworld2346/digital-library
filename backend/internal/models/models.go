package models

import "time"

type Section string

const (
	SectionBooks     Section = "books"
	SectionDocuments Section = "documents"
	SectionVideos    Section = "videos"
	SectionAudio     Section = "audio"
	SectionMovements Section = "movements"
)

func IsValidSection(s string) bool {
	switch Section(s) {
	case SectionBooks, SectionDocuments, SectionVideos, SectionAudio, SectionMovements:
		return true
	default:
		return false
	}
}

type Role string

const (
	RoleAdmin  Role = "admin"
	RoleReader Role = "reader"
)

type User struct {
	ID           string    `json:"id"`
	Username     string    `json:"username"`
	PasswordHash string    `json:"-"`
	FullName     string    `json:"full_name"`
	Role         Role      `json:"role"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type Category struct {
	ID          string      `json:"id"`
	Section     Section     `json:"section"`
	ParentID    *string     `json:"parent_id,omitempty"`
	Name        string      `json:"name"`
	Slug        string      `json:"slug"`
	Description string      `json:"description"`
	SortOrder   int         `json:"sort_order"`
	Children    []*Category `json:"children,omitempty"`
	CreatedAt   time.Time   `json:"created_at"`
	UpdatedAt   time.Time   `json:"updated_at"`
}

type Resource struct {
	ID              string     `json:"id"`
	Section         Section    `json:"section"`
	CategoryID      *string    `json:"category_id,omitempty"`
	CategoryName    string     `json:"category_name,omitempty"`
	Title           string     `json:"title"`
	Slug            string     `json:"slug"`
	Summary         string     `json:"summary"`
	Content         string     `json:"content"`
	Author          string     `json:"author"`
	Publisher       string     `json:"publisher"`
	PublishYear     *int       `json:"publish_year,omitempty"`
	DocNumber       string     `json:"doc_number,omitempty"`
	IssuedDate      *string    `json:"issued_date,omitempty"` // YYYY-MM-DD
	IssuingAgency   string     `json:"issuing_agency,omitempty"`
	CoverURL        string     `json:"cover_url"`
	FileURL         string     `json:"file_url"`
	AudioURL        string     `json:"audio_url"`
	VideoURL        string     `json:"video_url"`
	DurationSeconds int        `json:"duration_seconds"`
	IsFeatured      bool       `json:"is_featured"`
	ViewCount       int        `json:"view_count"`
	PublishedAt     time.Time  `json:"published_at"`
	CreatedBy       *string    `json:"created_by,omitempty"`
	CreatedAt       time.Time  `json:"created_at"`
	UpdatedAt       time.Time  `json:"updated_at"`
}

type BookChapter struct {
	ID            string    `json:"id"`
	ResourceID    string    `json:"resource_id"`
	ChapterNumber int       `json:"chapter_number"`
	Title         string    `json:"title"`
	Content       string    `json:"content"`
	SortOrder     int       `json:"sort_order"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type BookPage struct {
	ID         string    `json:"id"`
	ResourceID string    `json:"resource_id"`
	ChapterID  *string   `json:"chapter_id,omitempty"`
	PageNumber int       `json:"page_number"`
	Content    string    `json:"content"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`
}

type ResourceFilter struct {
	Section    string
	CategoryID string
	Query      string
	Featured   *bool
	Limit      int
	Offset     int
}

type ResourceDetail struct {
	Resource      Resource      `json:"resource"`
	Chapters      []BookChapter `json:"chapters"`
	PageCount     int           `json:"page_count"`
	SameCategory  []Resource    `json:"same_category"`
	Suggested     []Resource    `json:"suggested"`
	Newest        []Resource    `json:"newest"`
}
