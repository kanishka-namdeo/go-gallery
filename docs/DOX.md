# Gallery App Documentation

## Overview

Gallery App is a desktop image gallery application built with Wails v2, featuring a Go backend and React frontend. It provides folder-based image browsing, thumbnail generation, and image management capabilities.

## Quick Start

### Prerequisites
- Go 1.21+
- Node.js 18+
- Wails CLI v2

### Development
```bash
# Install dependencies
cd frontend && npm install

# Run in development mode
wails dev
```

### Build
```bash
wails build
```

## Documentation Structure

### Architecture
- [Architecture Overview](./architecture/README.md) - System design and Wails integration patterns

### Backend
- [Backend Documentation](./backend/README.md) - Go services API and command reference

### Frontend
- [Frontend Documentation](./frontend/README.md) - React components and Wails JS bindings

### Development
- [Development Guide](./development/README.md) - Setup, testing, and conventions

## Project Structure

```
gallery_app/
├── main.go                 # Application entry point
├── app.go                  # Wails app struct and commands
├── services/               # Backend services
│   ├── image_service.go    # Image operations
│   └── thumbnail_service.go # Thumbnail generation
├── frontend/               # React frontend
│   ├── src/
│   │   ├── App.jsx         # Main application component
│   │   ├── components/     # React components
│   │   └── utils/          # Utility functions
│   └── wailsjs/            # Generated Wails bindings
└── wails.json              # Wails configuration
```

## Key Features

- **Folder Navigation**: Browse images organized in folders
- **Thumbnail Grid**: Fast thumbnail generation with caching
- **Image Viewer**: Full-size image display with navigation
- **File Operations**: Copy, move, rename, delete images
- **Metadata Display**: View image dimensions, format, and file size
- **Multi-format Support**: JPEG, PNG, GIF, WebP, BMP
