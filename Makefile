.PHONY: dev up down build clean test seed help

# Seed sample repositories for demo
seed:
	python scripts/seed_sample_repo.py

# Default target
help:
	@echo "Repo Guardian - AI Code Security Analyzer"
	@echo ""
	@echo "Usage:"
	@echo "  make dev     - Start development environment"
	@echo "  make up      - Start all services"
	@echo "  make down    - Stop all services"
	@echo "  make build   - Build all services"
	@echo "  make clean   - Clean build artifacts"
	@echo "  make test    - Run backend tests"
	@echo "  make seed    - Seed sample repositories"

# Development environment
dev:
	docker-compose up --build

# Start services
up:
	docker-compose up -d

# Stop services
down:
	docker-compose down

# Build services
build:
	docker-compose build

# Clean build artifacts
clean:
	docker-compose down -v
	rm -rf storage/workspace/*
	rm -rf storage/artifacts/*

# Run backend tests
test:
	docker-compose run --rm backend pytest

# Seed sample repositories (legacy)
seed:
	docker-compose run --rm backend python scripts/seed_repos.py

# Install backend dependencies
install-backend:
	cd backend && uv pip install -e .

# Install frontend dependencies
install-frontend:
	cd frontend && npm install

# Build frontend
build-frontend:
	cd frontend && npm run build
