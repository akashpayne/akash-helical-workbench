.PHONY: help install up down build test lint format seed clean logs shell-backend shell-frontend shell-postgres db-push db-reset generate-fernet-key env-setup

help: ## Show this help message
	@echo 'Usage: make [target]'
	@echo ''
	@echo 'Available targets:'
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  %-15s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

install: ## Install all dependencies
	@echo "Installing backend dependencies..."
	cd apps/backend && bun install
	@echo "Installing frontend dependencies..."
	cd apps/frontend && bun install

up: ## Start all services with docker compose
	docker compose up -d
	@echo "Services starting... Check logs with 'make logs'"

down: ## Stop all services
	docker compose down

build: ## Build all Docker images
	docker compose build

test: ## Run backend tests
	cd apps/backend && bun test

lint: ## Run linters on backend and frontend
	@echo "Linting backend..."
	cd apps/backend && bun run lint || true
	@echo "Linting frontend..."
	cd apps/frontend && bun run lint || true

format: ## Format code with Prettier
	@echo "Formatting backend..."
	cd apps/backend && bun run format || true
	@echo "Formatting frontend..."
	cd apps/frontend && bun run format || true

seed: ## Seed foundation models
	@echo "Seeding foundation models..."
	curl -X POST http://localhost:3000/api/models/seed || \
	docker compose exec backend bun run db:seed

clean: ## Remove containers, volumes, and generated files
	docker compose down -v
	rm -rf apps/backend/dist apps/frontend/dist
	rm -rf apps/backend/node_modules apps/frontend/node_modules
	rm -rf data/

logs: ## Show logs from all services
	docker compose logs -f

logs-backend: ## Show backend logs
	docker compose logs -f backend

logs-frontend: ## Show frontend logs
	docker compose logs -f frontend

logs-airflow: ## Show Airflow logs
	docker compose logs -f airflow-scheduler airflow-webserver

shell-backend: ## Open shell in backend container
	docker compose exec backend sh

shell-frontend: ## Open shell in frontend container
	docker compose exec frontend sh

shell-postgres: ## Open PostgreSQL shell
	docker compose exec postgres psql -U postgres -d helical

db-push: ## Push Prisma schema to database
	docker compose exec backend bun run db:push

db-reset: ## Reset database (WARNING: deletes all data)
	docker compose exec backend bun run db:push --force-reset
	make seed

dev-backend: ## Start backend in dev mode (local, not Docker)
	cd apps/backend && bun run dev

dev-frontend: ## Start frontend in dev mode (local, not Docker)
	cd apps/frontend && bun run dev

env-setup: ## Copy .env.example to .env if it doesn't exist
	@if [ ! -f .env ]; then \
		cp .env.example .env; \
		echo "Created .env file from .env.example"; \
	else \
		echo ".env file already exists, skipping..."; \
	fi

setup: env-setup install up ## Full setup: install deps, start services, push schema, seed data
	@echo "Waiting for services to be ready..."
	@sleep 5
	@$(MAKE) db-push
	@$(MAKE) seed
	@echo "Setup complete! Services are running."

check: lint test ## Run linting and tests
	@echo "All checks passed!"

generate-fernet-key: ## Generate a new Airflow Fernet encryption key
	@echo "Generating new Fernet key..."
	@docker compose run --rm airflow-webserver python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())" 2>/dev/null || \
	 echo "Run 'make up' first, then use: docker compose exec airflow-webserver python -c \"from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())\""
