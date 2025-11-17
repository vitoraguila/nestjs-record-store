# Frontend - Record Store Admin Panel

React + TypeScript admin panel for the Record Store API.

## Quick Start

### Option 1: Docker (Recommended)
```bash
# From project root directory
make docker-up
```

### Option 2: Local Development
```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will be available at http://localhost:5173

## Commands

```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build

# Code Quality
npm run lint         # Run ESLint
npm run type-check   # Run TypeScript checks
```

## Features

- **Record Management**: Create, edit, search records with MusicBrainz integration
- **Order Management**: Create orders with record ID + quantity
- **Real-time Search**: Fast search with backend caching
- **Responsive Design**: Works on desktop and mobile
- **TypeScript**: Full type safety

## Screenshots

The admin panel provides a modern interface for managing records:

### Records Grid View
![Records Grid View](../docs/media/1.png)

### Records List View
![Records List View](../docs/media/2.png)

### Additional Features
![Frontend Screenshot 3](../docs/media/3.png)

### Interface Overview
![Frontend Screenshot 4](../docs/media/4.png)

## Requirements

- Node.js 20.19+ or 22.12+ (for Vite compatibility)
- Backend API running on http://localhost:3000