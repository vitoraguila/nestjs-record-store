# Record Store API

A high-performance NestJS application for managing record collections with enterprise-grade features including caching, external API integration, and comprehensive testing. 

Built with clean architecture principles using Repository pattern, Domain services, and proper separation of concerns.

## Features

- **High Performance**: 96% faster response times with intelligent caching and database optimization
- **Scalable Architecture**: Repository pattern with MongoDB and Redis adapters
- **External Integration**: MusicBrainz API integration for automatic track listing
- **Data Integrity**: Unique constraints and business logic validation
- **Full-Stack**: React admin panel with TypeScript and modern UI components
- **Production Ready**: Comprehensive error handling, logging, and monitoring

## Installation

### 1. Install dependencies:

```bash
$ npm install
````

### 2. Environment Configuration

#### Backend Environment Setup
Copy the environment template and configure your settings:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```bash
# Database Configuration
MONGO_URL=mongodb://localhost:27017/records

# Cache Configuration  
REDIS_HOST=localhost
REDIS_PORT=6379

# Server Configuration
PORT=3000
NODE_ENV=development

# External APIs
MUSICBRAINZ_BASE_URL=https://musicbrainz.org/ws/2
```

#### Frontend Environment Setup
```bash
cd frontend/admin-panel
cp .env.example .env
```

Edit `frontend/admin-panel/.env`:
```bash
# Backend API Configuration
VITE_API_URL=http://localhost:3000
```

> **Note**: The application will work with default values if no `.env` file is provided, but creating one allows for easy customization.

### Quick Start with Docker

#### Start Everything (MongoDB, Redis, Backend, Frontend)
```bash
make docker-up
```

This starts all services:
- MongoDB at `localhost:27017`
- Redis at `localhost:6379`
- Backend API at `http://localhost:3000`
- Swagger Documentation at `http://localhost:3000/swagger`
- Frontend at `http://localhost:5173`

#### Stop All Services
```bash
make docker-down
```

### MongoDB Data Setup

#### Option 1: Seed with Sample Data (data.json)
The data.json file contains example records to seed your database. The setup script will import the records from this file into MongoDB.

```bash
npm run setup:db
```
This will prompt the user to cleanup (Y/N) existing collection before importing data.json

#### Option 2: Seed with 100k Generated Records (Performance Testing)
For performance testing and development, you can populate the database with 100,000 generated records:

```bash
npm run seed:100k
# or
npm run seed:100k
```
This will generate 100k unique records with proper database indexes for optimal performance.


#### data.json Example
Here’s an example of the data.json file that contains records:
```
[
    {
        "artist": "Foo Fighters",
        "album": "Foo Fighers",
        "price": 8,
        "qty": 10,
        "format": "CD",
        "category": "Rock",
        "mbid": "d6591261-daaa-4bb2-81b6-544e499da727"
  },
  {
        "artist": "The Cure",
        "album": "Disintegration",
        "price": 23,
        "qty": 1,
        "format": "Vinyl",
        "category": "Alternative",
        "mbid": "11af85e2-c272-4c59-a902-47f75141dc97"
  },
]
```

## API Documentation

### 📚 Swagger/OpenAPI Documentation
The API includes interactive Swagger documentation for exploring and testing all endpoints.

**Access Swagger UI**: http://localhost:3000/swagger

Features available in Swagger:
- **Interactive API Explorer**: Test all endpoints directly from the browser
- **Request/Response Schemas**: View detailed models and data structures
- **Authentication**: Test protected endpoints with auth tokens
- **Try It Out**: Execute real API calls with custom parameters

### Available API Endpoints

#### Records Management
- `GET /records` - List all records with pagination
- `GET /records/:id` - Get a specific record by ID
- `POST /records` - Create a new record
- `PUT /records/:id` - Update a record
- `DELETE /records/:id` - Delete a record
- `GET /records/search` - Search records by artist

#### Orders Management
- `GET /orders` - List all orders
- `GET /orders/:id` - Get order details
- `POST /orders` - Create a new order
- `PATCH /orders/:id/status` - Update order status

#### Health Check
- `GET /health` - Application health status

## Quick Start

### 🚀 One-Command Setup
```bash
# Complete setup (dependencies + environment + infrastructure)
make setup

# Then seed database and start backend
npm run seed:100k
npm run start:dev
```

### Manual Setup
```bash
# 1. Install dependencies and set up environment
make install
make setup-env

# 2. Start infrastructure (MongoDB + Redis)
make docker-up

# 3. Seed database with 100k records
npm run seed:100k

# 4. Run backend in development mode
npm run start:dev

# API available at http://localhost:3000
# Swagger docs at http://localhost:3000/swagger
```

### Frontend
```bash
# 1. Navigate to frontend directory
cd frontend/admin-panel

# 2. Set up environment
cp .env.example .env

# 3. Install dependencies and start
npm install
npm run dev

# Frontend available at http://localhost:5173
```

### Full Stack Setup Options

#### Option 1: Local Development (Recommended)
```bash
# Start infrastructure only (MongoDB + Redis)
make docker-up

# Start backend in development mode
npm run start:dev

# Start frontend in development mode  
cd frontend/admin-panel && npm run dev

# Backend API: http://localhost:3000
# Swagger Docs: http://localhost:3000/swagger
# Frontend Admin: http://localhost:5173
```

#### Option 2: Full Docker Stack
```bash
# Build and start everything with Docker (Backend + Frontend + MongoDB + Redis)
docker-compose build
make docker-up

# OR combine both:
docker-compose build docker-up

# Stop everything
make docker-down

# View logs
docker-compose logs -f
```

#### Option 3: Hybrid (Infrastructure Docker + Local Dev)
```bash
# Start infrastructure (MongoDB + Redis) with Docker
make docker-up

# Start backend and frontend locally for development
npm run start:dev

# Stop everything
make docker-down
```

## Development

### Running the Backend
```bash
# Development mode (hot reload)
npm run start:dev

# Production mode
npm run build
npm run start:prod
```

### Running Tests

#### Unit Tests
```bash
# Run unit tests
npm run test

# Run with coverage
npm run test:cov
```

#### E2E Tests

```bash
# Option 1: Run E2E tests with automatic infrastructure (recommended)
make e2e

# Option 2: Manual infrastructure + E2E tests
make docker-up
npm run test:e2e
make docker-down

# Option 3: Isolated tests with Testcontainers (experimental)
make e2e

# Option 4: Traditional approach (requires infrastructure running)
npm run test:e2e
```

**E2E Test Approaches:**
- `make e2e`: Uses Testcontainers for complete isolation (recommended)
- `npm run test:e2e`: Traditional approach (requires running infrastructure)

#### Test Coverage
```bash
# Run all tests with coverage report
npm run test:cov

# Open coverage report in browser
open coverage/lcov-report/index.html
```

### Code Quality
```bash
# Run linting
npm run lint

# Auto-fix linting issues
npm run lint:fix
```

## Docker Deployment Options

### 🐳 Infrastructure Only (Recommended for Development)
Use Docker for MongoDB and Redis while running backend/frontend locally for faster development:

```bash
# Start infrastructure services
make docker-up

# Run backend locally  
npm run start:dev

# Run frontend locally
cd frontend/admin-panel && npm run dev
```

### 🚀 Full Docker Stack (Production-like)
Run everything in Docker containers:

```bash
# Build all images
docker-compose build

# Start all services
make docker-up

# Access applications:
# Backend API: http://localhost:3000
# Swagger Docs: http://localhost:3000/swagger
# Frontend Admin: http://localhost:5173 (dev) or http://localhost:80 (prod)
# MongoDB: localhost:27017
# Redis: localhost:6379
```

### 🔧 Docker Management Commands
```bash
# View all logs
docker-compose logs -f

# Restart services
make docker-restart

# Stop all services
make docker-down

# View infrastructure logs only
make infra-logs

# Check service status
docker-compose ps
```

### 📦 Docker Services Overview

| Service | Port | Description |
|---------|------|-------------|
| MongoDB | 27017 | Primary database |
| Redis | 6379 | Cache & session store |
| Backend | 3000 | NestJS API server |
| Frontend | 5173/80 | React admin panel |

### Environment Variables for Docker

#### Docker Environment Files
For Docker deployments, create environment files:

**Backend Docker Environment:**
```bash
# .env (for Docker)
NODE_ENV=production
MONGO_URL=mongodb://mongodb:27017/records
REDIS_HOST=redis
REDIS_PORT=6379
PORT=3000
```

**Frontend Docker Environment:**
```bash
# frontend/admin-panel/.env (for Docker)
VITE_API_URL=http://localhost:3000
```

#### Environment Variable Reference

| Variable | Default | Description |
|----------|---------|-------------|
| `MONGO_URL` | `mongodb://localhost:27017/records` | MongoDB connection string |
| `REDIS_HOST` | `localhost` | Redis host |
| `REDIS_PORT` | `6379` | Redis port |
| `PORT` | `3000` | Backend server port |
| `NODE_ENV` | `development` | Application environment |
| `VITE_API_URL` | `http://localhost:3000` | Frontend API endpoint |

## Project Structure

```
nestjs-challenge/
├── src/                          # Backend source code
│   ├── api/                      # API layer (controllers, DTOs, schemas)
│   ├── domain/                   # Business logic services
│   ├── shared/                   # Shared utilities, exceptions, filters
│   ├── repositories/             # Repository pattern implementations
│   ├── adapters/                 # Database and cache adapters
│   └── health/                   # Health check endpoints
├── frontend/admin-panel/         # React frontend application
├── docker-compose.yml            # Full stack Docker setup
├── docker-compose-mongo.yml      # Infrastructure only (MongoDB + Redis)
├── Dockerfile                    # Backend container
├── .env.example                  # Environment template
├── Makefile                      # Development commands
└── seed-100k.ts                  # Database seeding script
```

### Key Files

| File | Purpose |
|------|---------|
| `.env.example` | Environment variables template |
| `Makefile` | Development and deployment commands |
| `docker-compose.yml` | Full Docker stack configuration |
| `docker-compose-mongo.yml` | Infrastructure-only setup |
| `seed-100k.ts` | Performance testing data generator |

## Performance Outcome

### Key Improvements Achieved
- **Response Time**: Improved by 96% (1,406ms → 52ms)
- **Memory Usage**: Reduced by 98% (34.4MB → <500KB per request)
- **Scalability**: Increased from 5-10 to 500+ concurrent users
- **Data Transfer**: Reduced from 34.4MB to ~500KB per request

### Before vs After Comparison
| Metric | Before | After | Improvement |
|--------|--------|-------|-------------|
| Get Records API | 1,406ms | 52ms | 96% faster |
| Artist Search | 868ms | 164ms | 81% faster |
| Concurrent Users | 5-10 | 500+ | 50x increase |
| Memory per Request | 34.4MB | <500KB | 98% reduction |

**Root Cause**: Original API loaded entire 100k record database into memory for every query. Fixed by implementing proper MongoDB filtering, indexing, and pagination.

