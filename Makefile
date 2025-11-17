.PHONY: help install test e2e coverage docker-up docker-down seed

help: ## Show this help message
	@echo 'Usage:'
	@echo '  make [target]'
	@echo ''
	@echo 'Targets:'
	@awk 'BEGIN {FS = ":.*## "} /^[a-zA-Z0-9_-]+:.*## / {printf "  \033[36m%-15s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

install: ## Install dependencies for backend and frontend
	npm install
	cd frontend/admin-panel && npm install

# Testing Commands
test: ## Run unit tests
	npm run test

e2e: ## Run E2E tests with isolated containers
	npm run test:e2e:containers

coverage: ## Run all tests with coverage
	npm run test:cov
	npm run test:e2e:containers --coverage

# Docker Commands
docker-up: ## Start all services with Docker (includes hot reload)
	docker-compose up -d

docker-down: ## Stop all Docker services
	docker-compose down

# Database Seeding Command
seed: ## Start Docker services and seed database with 100k records
	docker-compose up -d mongodb redis backend
	sleep 30
	docker-compose exec backend npm run seed:100k:docker