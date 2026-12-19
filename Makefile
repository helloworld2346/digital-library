.PHONY: help db-up db-down backend-run backend-test backend-build tts-setup tts-run frontend-install frontend-dev frontend-build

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

tts-setup: ## Cài đặt bộ đọc AI Tiếng Việt Offline (VieNeu-TTS: Nam/Nữ Miền Bắc & Miền Nam)
	@if [ "$$(uname)" = "Darwin" ] && ! command -v espeak-ng >/dev/null 2>&1; then brew install espeak-ng; fi
	python3 -m venv backend/tts-service/.venv
	backend/tts-service/.venv/bin/pip install --upgrade pip
	backend/tts-service/.venv/bin/pip install -r backend/tts-service/requirements.txt

tts-run: ## Chạy dịch vụ đọc AI Tiếng Việt Offline (http://127.0.0.1:8090)
	backend/tts-service/.venv/bin/python backend/tts-service/server.py


frontend-install: ## Cài đặt dependencies cho Frontend
	cd frontend && npm install

frontend-dev: ## Chạy Vite dev server (http://localhost:5173)
	cd frontend && npm run dev

frontend-build: ## Kiểm tra TypeScript & build production bundle cho Frontend
	cd frontend && npm run build
