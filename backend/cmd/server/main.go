package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"digital-library/backend/internal/auth"
	"digital-library/backend/internal/config"
	"digital-library/backend/internal/db"
	"digital-library/backend/internal/router"
	"digital-library/backend/internal/storage"
	"digital-library/backend/internal/store"

	"github.com/gin-gonic/gin"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("config error: %v", err)
	}

	gin.SetMode(cfg.GinMode)

	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()

	pool, err := db.Connect(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("database connection error: %v", err)
	}
	defer pool.Close()

	if _, err := os.Stat("migrations"); err == nil {
		if err := db.RunMigrations(ctx, pool, "migrations"); err != nil {
			log.Fatalf("migration error: %v", err)
		}
	}

	if err := db.EnsureAdmin(ctx, pool, cfg.AdminUsername, cfg.AdminPassword, cfg.AdminFullName); err != nil {
		log.Fatalf("admin bootstrap error: %v", err)
	}

	localStorage, err := storage.NewLocalStorage(cfg.StorageDir)
	if err != nil {
		log.Fatalf("storage init error: %v", err)
	}

	pg := store.NewPostgresStore(pool)
	jwtMgr := auth.NewManager(cfg.JWTSecret, cfg.JWTExpiresIn)

	engine := router.New(router.Deps{
		Users:          pg,
		Categories:     store.CategoryRepo{PostgresStore: pg},
		Resources:      store.ResourceRepo{PostgresStore: pg},
		JWT:            jwtMgr,
		Storage:        localStorage,
		MaxUploadBytes: cfg.MaxUploadBytes,
		CORSOrigins:    cfg.CORSOrigins,
	})

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           engine,
		ReadHeaderTimeout: 10 * time.Second,
	}

	go func() {
		log.Printf("digital-library backend listening on :%s", cfg.Port)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("server error: %v", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer shutdownCancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Printf("graceful shutdown error: %v", err)
	}
}
