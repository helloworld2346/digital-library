.PHONY: help db-up db-down backend-run backend-test backend-build

help: ## Hiển thị danh sách lệnh
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-18s\033[0m %s\n", $$1, $$2}'

db-up: ## Khởi động PostgreSQL qua Docker Compose
	docker compose -f deploy/docker-compose.yml up -d

db-down: ## Dừng PostgreSQL
	docker compose -f deploy/docker-compose.yml down

backend-run: ## Chạy Go backend server (dev)
	cd backend && go run ./cmd/server

backend-test: ## Chạy unit & E2E tests cho Go backend
	cd backend && go test -v ./...

backend-build: ## Build binary Go backend (bin/go-library-server)
	cd backend && go build -o bin/go-library-server ./cmd/server
