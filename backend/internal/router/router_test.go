package router

import (
	"bytes"
	"context"
	"encoding/json"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"digital-library/backend/internal/auth"
	"digital-library/backend/internal/models"
	"digital-library/backend/internal/storage"
	"digital-library/backend/internal/store"

	"github.com/gin-gonic/gin"
)

// --- In-memory mock stores ---

type memUserStore struct {
	users map[string]*models.User
}

func (m *memUserStore) GetByUsername(_ context.Context, username string) (*models.User, error) {
	for _, u := range m.users {
		if u.Username == username {
			return u, nil
		}
	}
	return nil, store.ErrNotFound
}

func (m *memUserStore) GetByID(_ context.Context, id string) (*models.User, error) {
	if u, ok := m.users[id]; ok {
		return u, nil
	}
	return nil, store.ErrNotFound
}

type memCategoryStore struct {
	items []models.Category
}

func (m *memCategoryStore) List(_ context.Context, section string) ([]models.Category, error) {
	var out []models.Category
	for _, c := range m.items {
		if section == "" || string(c.Section) == section {
			out = append(out, c)
		}
	}
	return out, nil
}

func (m *memCategoryStore) GetByID(_ context.Context, id string) (*models.Category, error) {
	for i := range m.items {
		if m.items[i].ID == id {
			c := m.items[i]
			return &c, nil
		}
	}
	return nil, store.ErrNotFound
}

func (m *memCategoryStore) Create(_ context.Context, c *models.Category) error {
	c.ID = "cat-" + c.Slug
	m.items = append(m.items, *c)
	return nil
}

func (m *memCategoryStore) Update(_ context.Context, c *models.Category) error {
	for i := range m.items {
		if m.items[i].ID == c.ID {
			m.items[i] = *c
			return nil
		}
	}
	return store.ErrNotFound
}

func (m *memCategoryStore) Delete(_ context.Context, id string) error {
	for i := range m.items {
		if m.items[i].ID == id {
			m.items = append(m.items[:i], m.items[i+1:]...)
			return nil
		}
	}
	return store.ErrNotFound
}

type memResourceStore struct {
	items    []models.Resource
	chapters map[string][]models.BookChapter
	pages    map[string][]models.BookPage
}

func (m *memResourceStore) List(_ context.Context, f models.ResourceFilter) ([]models.Resource, int, error) {
	var out []models.Resource
	for _, r := range m.items {
		if f.Section != "" && string(r.Section) != f.Section {
			continue
		}
		out = append(out, r)
	}
	return out, len(out), nil
}

func (m *memResourceStore) GetByID(_ context.Context, id string) (*models.Resource, error) {
	for i := range m.items {
		if m.items[i].ID == id {
			r := m.items[i]
			return &r, nil
		}
	}
	return nil, store.ErrNotFound
}

func (m *memResourceStore) Create(_ context.Context, r *models.Resource) error {
	r.ID = "res-1"
	m.items = append(m.items, *r)
	return nil
}

func (m *memResourceStore) Update(_ context.Context, r *models.Resource) error { return nil }
func (m *memResourceStore) Delete(_ context.Context, id string) error           { return nil }
func (m *memResourceStore) IncrementViewCount(_ context.Context, _ string) error {
	return nil
}
func (m *memResourceStore) ListChapters(_ context.Context, id string) ([]models.BookChapter, error) {
	return m.chapters[id], nil
}
func (m *memResourceStore) ReplaceChapters(_ context.Context, id string, ch []models.BookChapter) error {
	m.chapters[id] = ch
	return nil
}
func (m *memResourceStore) ListPages(_ context.Context, id string) ([]models.BookPage, error) {
	return m.pages[id], nil
}
func (m *memResourceStore) CountPages(_ context.Context, id string) (int, error) {
	return len(m.pages[id]), nil
}
func (m *memResourceStore) ReplacePages(_ context.Context, id string, p []models.BookPage) error {
	m.pages[id] = p
	return nil
}
func (m *memResourceStore) ListRelated(_ context.Context, _ *models.Resource, _ int) ([]models.Resource, []models.Resource, []models.Resource, error) {
	return nil, nil, nil, nil
}

func TestRouterEndToEnd(t *testing.T) {
	gin.SetMode(gin.TestMode)

	hash, _ := auth.HashPassword("admin123")
	users := &memUserStore{users: map[string]*models.User{
		"u1": {ID: "u1", Username: "admin", PasswordHash: hash, FullName: "Admin", Role: models.RoleAdmin},
	}}
	cats := &memCategoryStore{}
	resStore := &memResourceStore{
		chapters: map[string][]models.BookChapter{},
		pages:    map[string][]models.BookPage{},
	}
	st, err := storage.NewLocalStorage(t.TempDir())
	if err != nil {
		t.Fatalf("storage: %v", err)
	}
	jwtMgr := auth.NewManager("test-secret", time.Hour)

	engine := New(Deps{
		Users:          users,
		Categories:     cats,
		Resources:      resStore,
		JWT:            jwtMgr,
		Storage:        st,
		MaxUploadBytes: 10 * 1024 * 1024,
		CORSOrigins:    []string{"http://localhost:5173"},
	})

	// 1. Health check
	w := httptest.NewRecorder()
	engine.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/api/v1/health", nil))
	if w.Code != http.StatusOK {
		t.Fatalf("health status = %d", w.Code)
	}

	// 2. Login as Admin
	loginBody := `{"username":"admin","password":"admin123"}`
	w = httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewBufferString(loginBody))
	req.Header.Set("Content-Type", "application/json")
	engine.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("login status = %d, body = %s", w.Code, w.Body.String())
	}
	var loginResp struct {
		Token string `json:"token"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &loginResp); err != nil || loginResp.Token == "" {
		t.Fatalf("expected jwt token, got %s", w.Body.String())
	}

	// 3. Create Category (unauthenticated -> 401, admin -> 201)
	catBody := `{"section":"documents","name":"Nghị quyết","sort_order":1}`
	w = httptest.NewRecorder()
	req = httptest.NewRequest(http.MethodPost, "/api/v1/categories", bytes.NewBufferString(catBody))
	req.Header.Set("Content-Type", "application/json")
	engine.ServeHTTP(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Fatalf("unauthenticated create category = %d, want 401", w.Code)
	}

	w = httptest.NewRecorder()
	req = httptest.NewRequest(http.MethodPost, "/api/v1/categories", bytes.NewBufferString(catBody))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+loginResp.Token)
	engine.ServeHTTP(w, req)
	if w.Code != http.StatusCreated {
		t.Fatalf("admin create category = %d, body = %s", w.Code, w.Body.String())
	}

	// 4. List Categories as tree
	w = httptest.NewRecorder()
	engine.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/api/v1/categories?section=documents&tree=true", nil))
	if w.Code != http.StatusOK {
		t.Fatalf("list categories = %d", w.Code)
	}

	// 5. Upload Audio + Stream with HTTP Range Request (206 Partial Content)
	var buf bytes.Buffer
	mw := multipart.NewWriter(&buf)
	_ = mw.WriteField("folder", "audio")
	fw, _ := mw.CreateFormFile("file", "chapter1.mp3")
	_, _ = fw.Write([]byte("0123456789ABCDEF"))
	_ = mw.Close()

	w = httptest.NewRecorder()
	req = httptest.NewRequest(http.MethodPost, "/api/v1/media/upload", &buf)
	req.Header.Set("Content-Type", mw.FormDataContentType())
	req.Header.Set("Authorization", "Bearer "+loginResp.Token)
	engine.ServeHTTP(w, req)
	if w.Code != http.StatusCreated {
		t.Fatalf("upload status = %d, body = %s", w.Code, w.Body.String())
	}
	var upResp struct {
		URL string `json:"url"`
	}
	_ = json.Unmarshal(w.Body.Bytes(), &upResp)

	w = httptest.NewRecorder()
	req = httptest.NewRequest(http.MethodGet, upResp.URL, nil)
	req.Header.Set("Range", "bytes=0-4")
	engine.ServeHTTP(w, req)
	if w.Code != http.StatusPartialContent {
		t.Fatalf("range request status = %d, want 206", w.Code)
	}
	if w.Body.String() != "01234" {
		t.Fatalf("range body = %q, want %q", w.Body.String(), "01234")
	}
}
