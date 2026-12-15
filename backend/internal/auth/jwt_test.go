package auth

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"digital-library/backend/internal/models"

	"github.com/gin-gonic/gin"
)

func TestPasswordHashAndVerify(t *testing.T) {
	hash, err := HashPassword("s3cr3t-pass")
	if err != nil {
		t.Fatalf("HashPassword error: %v", err)
	}
	if !VerifyPassword(hash, "s3cr3t-pass") {
		t.Fatal("expected VerifyPassword to succeed")
	}
	if VerifyPassword(hash, "wrong-pass") {
		t.Fatal("expected VerifyPassword to fail for wrong password")
	}
}

func TestJWTMiddlewareRBAC(t *testing.T) {
	gin.SetMode(gin.TestMode)
	mgr := NewManager("test-secret-key", time.Hour)

	adminTok, err := mgr.GenerateToken(&models.User{ID: "u-admin", Username: "admin", Role: models.RoleAdmin})
	if err != nil {
		t.Fatalf("GenerateToken admin: %v", err)
	}
	readerTok, err := mgr.GenerateToken(&models.User{ID: "u-reader", Username: "reader", Role: models.RoleReader})
	if err != nil {
		t.Fatalf("GenerateToken reader: %v", err)
	}

	r := gin.New()
	r.GET("/admin", mgr.RequireAuth(), mgr.RequireAdmin(), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	cases := []struct {
		name   string
		header string
		want   int
	}{
		{"missing token", "", http.StatusUnauthorized},
		{"invalid token", "Bearer invalid.token", http.StatusUnauthorized},
		{"reader forbidden", "Bearer " + readerTok, http.StatusForbidden},
		{"admin allowed", "Bearer " + adminTok, http.StatusOK},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodGet, "/admin", nil)
			if tc.header != "" {
				req.Header.Set("Authorization", tc.header)
			}
			w := httptest.NewRecorder()
			r.ServeHTTP(w, req)
			if w.Code != tc.want {
				t.Fatalf("got status %d, want %d", w.Code, tc.want)
			}
		})
	}
}
