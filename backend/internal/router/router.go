package router

import (
	"net/http"
	"os"
	"path/filepath"

	"digital-library/backend/internal/auth"
	"digital-library/backend/internal/handlers"
	"digital-library/backend/internal/storage"
	"digital-library/backend/internal/store"

	"github.com/gin-gonic/gin"
)

type Deps struct {
	Users          store.UserStore
	Categories     store.CategoryStore
	Resources      store.ResourceStore
	JWT            *auth.Manager
	Storage        *storage.LocalStorage
	MaxUploadBytes int64
	CORSOrigins    []string
}

func New(d Deps) *gin.Engine {
	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery(), corsMiddleware(d.CORSOrigins))

	authH := handlers.NewAuthHandler(d.Users, d.JWT)
	catH := handlers.NewCategoryHandler(d.Categories)
	resH := handlers.NewResourceHandler(d.Resources)
	mediaH := handlers.NewMediaHandler(d.Storage, d.MaxUploadBytes)
	ttsModelsDir := os.Getenv("TTS_MODELS_DIR")
	if ttsModelsDir == "" {
		ttsModelsDir = filepath.Join("storage", "tts-models")
	}
	ttsH := handlers.NewTtsHandler(ttsModelsDir)

	v1 := r.Group("/api/v1")
	{
		v1.GET("/health", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{"status": "ok"})
		})

		// Auth
		v1.POST("/auth/login", authH.Login)
		v1.GET("/auth/me", d.JWT.RequireAuth(), authH.Me)

		// Public read endpoints
		v1.GET("/categories", catH.List)
		v1.GET("/resources", resH.List)
		v1.GET("/resources/:id", resH.GetDetail)
		v1.GET("/resources/:id/pages", resH.ListPages)
		v1.GET("/media/*filepath", mediaH.Serve)
		v1.GET("/tts/voices", ttsH.ListVoices)
		v1.POST("/tts/speak", ttsH.Speak)

		// Admin-protected write endpoints
		admin := v1.Group("")
		admin.Use(d.JWT.RequireAuth(), d.JWT.RequireAdmin())
		{
			admin.POST("/categories", catH.Create)
			admin.PUT("/categories/:id", catH.Update)
			admin.DELETE("/categories/:id", catH.Delete)

			admin.POST("/resources", resH.Create)
			admin.PUT("/resources/:id", resH.Update)
			admin.DELETE("/resources/:id", resH.Delete)
			admin.PUT("/resources/:id/chapters", resH.ReplaceChapters)
			admin.PUT("/resources/:id/pages", resH.ReplacePages)

			admin.POST("/media/upload", mediaH.Upload)
		}
	}

	return r
}

func corsMiddleware(allowedOrigins []string) gin.HandlerFunc {
	allowed := make(map[string]bool, len(allowedOrigins))
	allowAll := false
	for _, o := range allowedOrigins {
		if o == "*" {
			allowAll = true
		}
		allowed[o] = true
	}

	return func(c *gin.Context) {
		origin := c.GetHeader("Origin")
		if origin != "" && (allowAll || allowed[origin]) {
			c.Header("Access-Control-Allow-Origin", origin)
			c.Header("Vary", "Origin")
			c.Header("Access-Control-Allow-Credentials", "true")
			c.Header("Access-Control-Allow-Headers", "Authorization, Content-Type, Range")
			c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
			c.Header("Access-Control-Expose-Headers", "Content-Range, Accept-Ranges, Content-Length")
		}
		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	}
}
