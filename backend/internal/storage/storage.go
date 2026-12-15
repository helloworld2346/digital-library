package storage

import (
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"

	"github.com/google/uuid"
)

var (
	ErrInvalidCategory = errors.New("invalid media folder")
	ErrUnsupportedExt  = errors.New("unsupported file extension")
	ErrInvalidPath     = errors.New("invalid file path")
)

var allowedFolders = map[string]map[string]bool{
	"covers":    {".jpg": true, ".jpeg": true, ".png": true, ".webp": true},
	"books":     {".pdf": true, ".epub": true},
	"documents": {".pdf": true, ".doc": true, ".docx": true},
	"audio":     {".mp3": true, ".m4a": true, ".wav": true, ".ogg": true},
	"videos":    {".mp4": true, ".webm": true, ".mov": true},
}

type LocalStorage struct {
	baseDir string
}

func NewLocalStorage(baseDir string) (*LocalStorage, error) {
	abs, err := filepath.Abs(baseDir)
	if err != nil {
		return nil, err
	}
	if err := os.MkdirAll(abs, 0o755); err != nil {
		return nil, err
	}
	return &LocalStorage{baseDir: abs}, nil
}

// Save writes content from r into <baseDir>/<folder>/<uuid><ext> and returns the relative path "<folder>/<filename>".
func (s *LocalStorage) Save(folder, originalFilename string, r io.Reader) (string, error) {
	exts, ok := allowedFolders[folder]
	if !ok {
		return "", ErrInvalidCategory
	}
	ext := strings.ToLower(filepath.Ext(originalFilename))
	if !exts[ext] {
		return "", fmt.Errorf("%w: %s", ErrUnsupportedExt, ext)
	}

	dir := filepath.Join(s.baseDir, folder)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return "", err
	}

	filename := uuid.NewString() + ext
	fullPath := filepath.Join(dir, filename)

	dst, err := os.Create(fullPath)
	if err != nil {
		return "", err
	}
	defer dst.Close()

	if _, err := io.Copy(dst, r); err != nil {
		_ = os.Remove(fullPath)
		return "", err
	}

	return filepath.ToSlash(filepath.Join(folder, filename)), nil
}

// Resolve safely resolves a relative path inside baseDir, preventing directory traversal.
func (s *LocalStorage) Resolve(relPath string) (string, error) {
	cleaned := filepath.Clean(strings.TrimPrefix(relPath, "/"))
	if cleaned == "." || cleaned == "" || strings.HasPrefix(cleaned, "..") || filepath.IsAbs(cleaned) {
		return "", ErrInvalidPath
	}

	fullPath := filepath.Join(s.baseDir, cleaned)
	rel, err := filepath.Rel(s.baseDir, fullPath)
	if err != nil || strings.HasPrefix(rel, "..") {
		return "", ErrInvalidPath
	}
	return fullPath, nil
}
