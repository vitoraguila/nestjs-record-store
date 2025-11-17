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

## Prerequisites

### 📋 Make Installation (Required)

The project uses a Makefile for simplified development commands. Install `make` on your system:

#### macOS
```bash
# Using Homebrew
brew install make

# Using Xcode Command Line Tools
xcode-select --install
```

#### Ubuntu/Debian
```bash
sudo apt update
sudo apt install make
```

#### Windows
```bash
# Using Chocolatey
choco install make

# Using Windows Subsystem for Linux (WSL) - Recommended
wsl --install
# Then install make inside WSL using Ubuntu commands above
```

#### Arch Linux
```bash
sudo pacman -S make
```

Verify installation:
```bash
make --version
```

## 🚀 Quick Start with Make

### 1. Install Dependencies
```bash
# Install all dependencies for backend and frontend
make install
```

### 2. Start Development Environment
```bash
# Start infrastructure (MongoDB + Redis + Backend + Frontend)
make docker-up

# Seed database with 100k records for testing
make seed
```

**Services will be available at:**
- Backend API: http://localhost:3000
- Swagger Documentation: http://localhost:3000/swagger
- Frontend Admin Panel: http://localhost:5173

### 3. Running Tests
```bash
# Run all tests with coverage
make coverage

# Run unit tests only
make test

# Run E2E tests (with automatic infrastructure setup)
make e2e
```

### 4. Available Make Commands

Use `make help` to see all available commands.

#### Development
```bash
make install        # Install dependencies for backend and frontend
make help          # Show all available commands
```

#### Database
```bash
make seed          # Start Docker services and seed database with 100k records
```

#### Infrastructure
```bash
make docker-up     # Start all services with Docker (includes hot reload)
make docker-down   # Stop all Docker services
```

#### Testing
```bash
make test          # Run unit tests
make coverage      # Run all tests with coverage
make e2e           # Run E2E tests with isolated containers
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

## Frontend Screenshots

The React admin panel provides a modern interface for managing records. Here are screenshots of the key features:

### Records Grid View
![Records Grid View](docs/media/1.png)

### Records List View
![Records List View](docs/media/2.png)

### Additional Features
![Frontend Screenshot 3](docs/media/3.png)

### Interface Overview
![Frontend Screenshot 4](docs/media/4.png)

**Access the frontend at: <http://localhost:5173>** (after running `make docker-up`)

## Manual Installation (Alternative to Make Commands)

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Configuration

#### Backend Environment Setup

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

### 3. Start Development Environment

#### Start Infrastructure (MongoDB + Redis)

```bash
docker-compose -f docker-compose-mongo.yml up -d
```

#### Start Backend

```bash
npm run start:dev
```

#### Start Frontend

```bash
cd frontend/admin-panel
npm install
npm run dev
```

### 4. Database Setup

#### Option 1: Sample Data

```bash
npm run setup:db
```

#### Option 2: Performance Testing Data

```bash
npm run seed:100k
```

### 5. Running Tests

#### Unit Tests

```bash
npm run test
npm run test:cov
```

#### E2E Tests

```bash
docker-compose -f docker-compose-mongo.yml up -d
npm run test:e2e
docker-compose -f docker-compose-mongo.yml down
```

### 6. Code Quality

```bash
npm run lint
npm run lint:fix
```

### 7. Docker Deployment (Full Stack)

#### Start Everything with Docker

```bash
docker-compose build
docker-compose up -d
```

#### Docker Environment Files

**Backend (.env for Docker):**

```bash
NODE_ENV=production
MONGO_URL=mongodb://mongodb:27017/records
REDIS_HOST=redis
REDIS_PORT=6379
PORT=3000
```

**Frontend (frontend/admin-panel/.env for Docker):**

```bash
VITE_API_URL=http://localhost:3000
```

#### Docker Services

| Service | Port | Description |
|---------|------|-------------|
| MongoDB | 27017 | Primary database |
| Redis | 6379 | Cache & session store |
| Backend | 3000 | NestJS API server |
| Frontend | 5173/80 | React admin panel |

#### Docker Management

```bash
# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Check status
docker-compose ps
```

### Environment Variable Reference

| Variable | Default | Description |
|----------|---------|-------------|
| `MONGO_URL` | `mongodb://localhost:27017/records` | MongoDB connection string |
| `REDIS_HOST` | `localhost` | Redis host |
| `REDIS_PORT` | `6379` | Redis port |
| `PORT` | `3000` | Backend server port |
| `NODE_ENV` | `development` | Application environment |
| `VITE_API_URL` | `http://localhost:3000` | Frontend API endpoint |

### Sample Data Format (data.json)

The data.json file contains example records to seed your database:

```json
[
  {
    "artist": "Foo Fighters",
    "album": "Foo Fighters",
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
  }
]
```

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

