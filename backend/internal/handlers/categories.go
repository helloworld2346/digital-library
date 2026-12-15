package handlers

import (
	"errors"
	"net/http"
	"regexp"
	"strings"

	"digital-library/backend/internal/models"
	"digital-library/backend/internal/store"

	"github.com/gin-gonic/gin"
)

type CategoryHandler struct {
	categories store.CategoryStore
}

func NewCategoryHandler(categories store.CategoryStore) *CategoryHandler {
	return &CategoryHandler{categories: categories}
}

type categoryInput struct {
	Section     string  `json:"section" binding:"required"`
	ParentID    *string `json:"parent_id"`
	Name        string  `json:"name" binding:"required"`
	Slug        string  `json:"slug"`
	Description string  `json:"description"`
	SortOrder   int     `json:"sort_order"`
}

func (h *CategoryHandler) List(c *gin.Context) {
	section := strings.TrimSpace(c.Query("section"))
	if section != "" && !models.IsValidSection(section) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid section"})
		return
	}

	items, err := h.categories.List(c.Request.Context(), section)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to list categories"})
		return
	}
	if items == nil {
		items = []models.Category{}
	}

	if c.Query("tree") == "true" {
		tree := store.BuildCategoryTree(items)
		if tree == nil {
			tree = []*models.Category{}
		}
		c.JSON(http.StatusOK, gin.H{"items": tree})
		return
	}

	c.JSON(http.StatusOK, gin.H{"items": items})
}

func (h *CategoryHandler) Create(c *gin.Context) {
	var req categoryInput
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "section and name are required"})
		return
	}
	if !models.IsValidSection(req.Section) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid section"})
		return
	}

	slug := strings.TrimSpace(req.Slug)
	if slug == "" {
		slug = slugify(req.Name)
	}

	cat := &models.Category{
		Section:     models.Section(req.Section),
		ParentID:    normalizeOptionalID(req.ParentID),
		Name:        strings.TrimSpace(req.Name),
		Slug:        slug,
		Description: strings.TrimSpace(req.Description),
		SortOrder:   req.SortOrder,
	}

	if err := h.categories.Create(c.Request.Context(), cat); err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "failed to create category: " + err.Error()})
		return
	}
	c.JSON(http.StatusCreated, cat)
}

func (h *CategoryHandler) Update(c *gin.Context) {
	id := c.Param("id")
	existing, err := h.categories.GetByID(c.Request.Context(), id)
	if err != nil {
		if errors.Is(err, store.ErrNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "category not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to load category"})
		return
	}

	var req categoryInput
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "section and name are required"})
		return
	}
	if !models.IsValidSection(req.Section) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid section"})
		return
	}

	parentID := normalizeOptionalID(req.ParentID)
	if parentID != nil && *parentID == id {
		c.JSON(http.StatusBadRequest, gin.H{"error": "category cannot be its own parent"})
		return
	}

	slug := strings.TrimSpace(req.Slug)
	if slug == "" {
		slug = slugify(req.Name)
	}

	existing.Section = models.Section(req.Section)
	existing.ParentID = parentID
	existing.Name = strings.TrimSpace(req.Name)
	existing.Slug = slug
	existing.Description = strings.TrimSpace(req.Description)
	existing.SortOrder = req.SortOrder

	if err := h.categories.Update(c.Request.Context(), existing); err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "failed to update category: " + err.Error()})
		return
	}
	c.JSON(http.StatusOK, existing)
}

func (h *CategoryHandler) Delete(c *gin.Context) {
	if err := h.categories.Delete(c.Request.Context(), c.Param("id")); err != nil {
		if errors.Is(err, store.ErrNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "category not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to delete category"})
		return
	}
	c.Status(http.StatusNoContent)
}

var nonSlugChars = regexp.MustCompile(`[^a-z0-9]+`)

var viReplacer = strings.NewReplacer(
	"à", "a", "á", "a", "ạ", "a", "ả", "a", "ã", "a",
	"â", "a", "ầ", "a", "ấ", "a", "ậ", "a", "ẩ", "a", "ẫ", "a",
	"ă", "a", "ằ", "a", "ắ", "a", "ặ", "a", "ẳ", "a", "ẵ", "a",
	"è", "e", "é", "e", "ẹ", "e", "ẻ", "e", "ẽ", "e",
	"ê", "e", "ề", "e", "ế", "e", "ệ", "e", "ể", "e", "ễ", "e",
	"ì", "i", "í", "i", "ị", "i", "ỉ", "i", "ĩ", "i",
	"ò", "o", "ó", "o", "ọ", "o", "ỏ", "o", "õ", "o",
	"ô", "o", "ồ", "o", "ố", "o", "ộ", "o", "ổ", "o", "ỗ", "o",
	"ơ", "o", "ờ", "o", "ớ", "o", "ợ", "o", "ở", "o", "ỡ", "o",
	"ù", "u", "ú", "u", "ụ", "u", "ủ", "u", "ũ", "u",
	"ư", "u", "ừ", "u", "ứ", "u", "ự", "u", "ử", "u", "ữ", "u",
	"ỳ", "y", "ý", "y", "ỵ", "y", "ỷ", "y", "ỹ", "y",
	"đ", "d",
)

func slugify(input string) string {
	s := strings.ToLower(strings.TrimSpace(input))
	s = viReplacer.Replace(s)
	s = nonSlugChars.ReplaceAllString(s, "-")
	s = strings.Trim(s, "-")
	if s == "" {
		return "item"
	}
	return s
}

func normalizeOptionalID(p *string) *string {
	if p == nil {
		return nil
	}
	trimmed := strings.TrimSpace(*p)
	if trimmed == "" {
		return nil
	}
	return &trimmed
}
