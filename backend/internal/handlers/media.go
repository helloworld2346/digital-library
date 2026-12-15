package handlers

import (
	"errors"
	"net/http"
	"os"
	"path/filepath"

	"digital-library/backend/internal/storage"

	"github.com/gin-gonic/gin"
)

type MediaHandler struct {
	store          *storage.LocalStorage
	maxUploadBytes int64
}

func NewMediaHandler(store *storage.LocalStorage, maxUploadBytes int64) *MediaHandler {
	return &MediaHandler{
		store:          store,
		maxUploadBytes: maxUploadBytes,
	}
}

func (h *MediaHandler) Upload(c *gin.Context) {
	if h.maxUploadBytes > 0 {
		c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, h.maxUploadBytes)
	}

	folder := c.DefaultPostForm("folder", "covers")
	fileHeader, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "file field is required"})
		return
	}

	f, err := fileHeader.Open()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to open uploaded file"})
		return
	}
	defer f.Close()

	relPath, err := h.store.Save(folder, fileHeader.Filename, f)
	if err != nil {
		if errors.Is(err, storage.ErrInvalidCategory) || errors.Is(err, storage.ErrUnsupportedExt) {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to save file"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"path": relPath,
		"url":  "/api/v1/media/" + relPath,
		"size": fileHeader.Size,
	})
}

// Serve streams local files with full HTTP Range Request support (essential for seeking .mp3/.m4a/.mp4).
func (h *MediaHandler) Serve(c *gin.Context) {
	relPath := c.Param("filepath")
	fullPath, err := h.store.Resolve(relPath)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid file path"})
		return
	}

	f, err := os.Open(fullPath)
	if err != nil {
		if errors.Is(err, os.ErrNotExist) {
			c.JSON(http.StatusNotFound, gin.H{"error": "file not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to open file"})
		return
	}
	defer f.Close()

	stat, err := f.Stat()
	if err != nil || stat.IsDir() {
		c.JSON(http.StatusNotFound, gin.H{"error": "file not found"})
		return
	}

	c.Header("Accept-Ranges", "bytes")
	http.ServeContent(c.Writer, c.Request, filepath.Base(fullPath), stat.ModTime(), f)
}
