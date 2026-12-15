package handlers

import (
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"

	"digital-library/backend/internal/auth"
	"digital-library/backend/internal/models"
	"digital-library/backend/internal/store"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type ResourceHandler struct {
	resources store.ResourceStore
}

func NewResourceHandler(resources store.ResourceStore) *ResourceHandler {
	return &ResourceHandler{resources: resources}
}

type resourceInput struct {
	Section         string  `json:"section" binding:"required"`
	CategoryID      *string `json:"category_id"`
	Title           string  `json:"title" binding:"required"`
	Slug            string  `json:"slug"`
	Summary         string  `json:"summary"`
	Content         string  `json:"content"`
	Author          string  `json:"author"`
	Publisher       string  `json:"publisher"`
	PublishYear     *int    `json:"publish_year"`
	DocNumber       string  `json:"doc_number"`
	IssuedDate      *string `json:"issued_date"` // YYYY-MM-DD
	IssuingAgency   string  `json:"issuing_agency"`
	CoverURL        string  `json:"cover_url"`
	FileURL         string  `json:"file_url"`
	AudioURL        string  `json:"audio_url"`
	VideoURL        string  `json:"video_url"`
	DurationSeconds int     `json:"duration_seconds"`
	IsFeatured      bool    `json:"is_featured"`
	PublishedAt     *string `json:"published_at"` // RFC3339
}

func (h *ResourceHandler) List(c *gin.Context) {
	section := strings.TrimSpace(c.Query("section"))
	if section != "" && !models.IsValidSection(section) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid section"})
		return
	}

	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))
	offset, _ := strconv.Atoi(c.DefaultQuery("offset", "0"))

	var featured *bool
	if raw := c.Query("featured"); raw != "" {
		b := raw == "true" || raw == "1"
		featured = &b
	}

	items, total, err := h.resources.List(c.Request.Context(), models.ResourceFilter{
		Section:    section,
		CategoryID: strings.TrimSpace(c.Query("category_id")),
		Query:      strings.TrimSpace(c.Query("q")),
		Featured:   featured,
		Limit:      limit,
		Offset:     offset,
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to list resources"})
		return
	}
	if items == nil {
		items = []models.Resource{}
	}

	c.JSON(http.StatusOK, gin.H{
		"items":  items,
		"total":  total,
		"limit":  limit,
		"offset": offset,
	})
}

func (h *ResourceHandler) GetDetail(c *gin.Context) {
	id := c.Param("id")
	ctx := c.Request.Context()

	res, err := h.resources.GetByID(ctx, id)
	if err != nil {
		if errors.Is(err, store.ErrNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "resource not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to load resource"})
		return
	}

	_ = h.resources.IncrementViewCount(ctx, id)
	res.ViewCount++

	chapters, err := h.resources.ListChapters(ctx, id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to load chapters"})
		return
	}
	if chapters == nil {
		chapters = []models.BookChapter{}
	}

	pageCount, err := h.resources.CountPages(ctx, id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to count pages"})
		return
	}

	sameCat, suggested, newest, err := h.resources.ListRelated(ctx, res, 6)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to load related resources"})
		return
	}
	if sameCat == nil {
		sameCat = []models.Resource{}
	}
	if suggested == nil {
		suggested = []models.Resource{}
	}
	if newest == nil {
		newest = []models.Resource{}
	}

	c.JSON(http.StatusOK, models.ResourceDetail{
		Resource:     *res,
		Chapters:     chapters,
		PageCount:    pageCount,
		SameCategory: sameCat,
		Suggested:    suggested,
		Newest:       newest,
	})
}

func (h *ResourceHandler) Create(c *gin.Context) {
	var req resourceInput
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "section and title are required"})
		return
	}
	if !models.IsValidSection(req.Section) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid section"})
		return
	}

	slug := strings.TrimSpace(req.Slug)
	if slug == "" {
		slug = slugify(req.Title) + "-" + uuid.NewString()[:8]
	}

	publishedAt := time.Now()
	if req.PublishedAt != nil && strings.TrimSpace(*req.PublishedAt) != "" {
		if t, err := time.Parse(time.RFC3339, strings.TrimSpace(*req.PublishedAt)); err == nil {
			publishedAt = t
		}
	}

	var createdBy *string
	if claims, ok := auth.GetClaims(c); ok {
		uid := claims.UserID
		createdBy = &uid
	}

	res := &models.Resource{
		Section:         models.Section(req.Section),
		CategoryID:      normalizeOptionalID(req.CategoryID),
		Title:           strings.TrimSpace(req.Title),
		Slug:            slug,
		Summary:         strings.TrimSpace(req.Summary),
		Content:         req.Content,
		Author:          strings.TrimSpace(req.Author),
		Publisher:       strings.TrimSpace(req.Publisher),
		PublishYear:     req.PublishYear,
		DocNumber:       strings.TrimSpace(req.DocNumber),
		IssuedDate:      normalizeOptionalID(req.IssuedDate),
		IssuingAgency:   strings.TrimSpace(req.IssuingAgency),
		CoverURL:        strings.TrimSpace(req.CoverURL),
		FileURL:         strings.TrimSpace(req.FileURL),
		AudioURL:        strings.TrimSpace(req.AudioURL),
		VideoURL:        strings.TrimSpace(req.VideoURL),
		DurationSeconds: req.DurationSeconds,
		IsFeatured:      req.IsFeatured,
		PublishedAt:     publishedAt,
		CreatedBy:       createdBy,
	}

	if err := h.resources.Create(c.Request.Context(), res); err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "failed to create resource: " + err.Error()})
		return
	}
	c.JSON(http.StatusCreated, res)
}

func (h *ResourceHandler) Update(c *gin.Context) {
	id := c.Param("id")
	existing, err := h.resources.GetByID(c.Request.Context(), id)
	if err != nil {
		if errors.Is(err, store.ErrNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "resource not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to load resource"})
		return
	}

	var req resourceInput
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "section and title are required"})
		return
	}
	if !models.IsValidSection(req.Section) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid section"})
		return
	}

	if req.PublishedAt != nil && strings.TrimSpace(*req.PublishedAt) != "" {
		if t, err := time.Parse(time.RFC3339, strings.TrimSpace(*req.PublishedAt)); err == nil {
			existing.PublishedAt = t
		}
	}

	existing.Section = models.Section(req.Section)
	existing.CategoryID = normalizeOptionalID(req.CategoryID)
	existing.Title = strings.TrimSpace(req.Title)
	if s := strings.TrimSpace(req.Slug); s != "" {
		existing.Slug = s
	}
	existing.Summary = strings.TrimSpace(req.Summary)
	existing.Content = req.Content
	existing.Author = strings.TrimSpace(req.Author)
	existing.Publisher = strings.TrimSpace(req.Publisher)
	existing.PublishYear = req.PublishYear
	existing.DocNumber = strings.TrimSpace(req.DocNumber)
	existing.IssuedDate = normalizeOptionalID(req.IssuedDate)
	existing.IssuingAgency = strings.TrimSpace(req.IssuingAgency)
	existing.CoverURL = strings.TrimSpace(req.CoverURL)
	existing.FileURL = strings.TrimSpace(req.FileURL)
	existing.AudioURL = strings.TrimSpace(req.AudioURL)
	existing.VideoURL = strings.TrimSpace(req.VideoURL)
	existing.DurationSeconds = req.DurationSeconds
	existing.IsFeatured = req.IsFeatured

	if err := h.resources.Update(c.Request.Context(), existing); err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "failed to update resource: " + err.Error()})
		return
	}
	c.JSON(http.StatusOK, existing)
}

func (h *ResourceHandler) Delete(c *gin.Context) {
	if err := h.resources.Delete(c.Request.Context(), c.Param("id")); err != nil {
		if errors.Is(err, store.ErrNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "resource not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to delete resource"})
		return
	}
	c.Status(http.StatusNoContent)
}

func (h *ResourceHandler) ListPages(c *gin.Context) {
	pages, err := h.resources.ListPages(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to load book pages"})
		return
	}
	if pages == nil {
		pages = []models.BookPage{}
	}
	c.JSON(http.StatusOK, gin.H{"items": pages})
}

func (h *ResourceHandler) ReplaceChapters(c *gin.Context) {
	var body struct {
		Chapters []models.BookChapter `json:"chapters"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid chapters payload"})
		return
	}
	if err := h.resources.ReplaceChapters(c.Request.Context(), c.Param("id"), body.Chapters); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to save chapters"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}

func (h *ResourceHandler) ReplacePages(c *gin.Context) {
	var body struct {
		Pages []models.BookPage `json:"pages"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid pages payload"})
		return
	}
	if err := h.resources.ReplacePages(c.Request.Context(), c.Param("id"), body.Pages); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to save pages"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}
