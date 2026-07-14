# Architecture Overview

## System Architecture

Gallery App follows a client-server architecture using Wails v2 framework:

```mermaid
graph TB
    A[React Frontend] -->|Wails JS Bindings| B[Go Backend]
    B --> C[Image Service]
    B --> D[Thumbnail Service]
    C --> E[File System]
    D --> E
    D --> F[Memory Cache]
```

## Wails v2 Integration

### Backend (Go)

The backend is structured around the `App` struct in `app.go`:

```go
type App struct {
    ctx      context.Context
    imageSvc *services.ImageService
    thumbSvc *services.ThumbnailService
}
```

**Key Components:**
- `main.go`: Application entry point, Wails initialization
- `app.go`: Exposes commands to frontend via method binding
- `services/`: Business logic separated into focused services

### Frontend (React)

The frontend is a single-page React application:

- **Entry Point**: `main.jsx`
- **Root Component**: `App.jsx` manages global state
- **Components**: Modular UI components in `src/components/`
- **Wails Bindings**: Auto-generated in `frontend/wailsjs/`

## Data Flow

### Image Loading Flow

```mermaid
sequenceDiagram
    participant F as Frontend
    participant A as App (Go)
    participant IS as ImageService
    participant TS as ThumbnailService
    participant FS as File System

    F->>A: ListImages(folderPath)
    A->>IS: ListImages(folderPath)
    IS->>FS: Scan directory
    FS-->>IS: File list
    IS-->>A: []ImageInfo
    A-->>F: Image list

    F->>A: GetThumbnail(imagePath, size)
    A->>TS: GenerateThumbnail(path, size)
    TS->>FS: Read image
    FS-->>TS: Image data
    TS-->>A: Base64 thumbnail
    A-->>F: Data URI
```

### Command Binding Pattern

Wails automatically exposes Go methods to the frontend:

**Go Side:**
```go
func (a *App) ListImages(folderPath string) ([]services.ImageInfo, error) {
    return a.imageSvc.ListImages(filepath.FromSlash(folderPath))
}
```

**Frontend Side:**
```javascript
import { ListImages } from '../wailsjs/go/main/App';

const images = await ListImages('/path/to/folder');
```

## Service Layer

### ImageService

Handles image file operations:
- Directory scanning
- Image metadata extraction
- File operations (copy, move, delete, rename)
- Base64 encoding

### ThumbnailService

Provides optimized thumbnail generation:
- In-memory LRU cache (max 500 items)
- Aspect ratio preservation
- Multi-format support (JPEG, PNG, GIF, WebP, BMP)
- Base64 data URI output

## Path Handling

The app uses forward slashes (`/`) in the frontend and converts to OS-specific paths in the backend using `filepath.FromSlash()`. This ensures cross-platform compatibility.

## State Management

Frontend state is managed in `App.jsx`:
- `currentFolder`: Current directory path
- `images`: List of images in current folder
- `selectedImage`: Currently selected image
- `folders`: Available folders

## Error Handling

Errors propagate from services through the App layer to the frontend:
- Go methods return `(result, error)` tuples
- Wails serializes errors to JavaScript
- Frontend displays user-friendly error messages

## Performance Considerations

- **Thumbnail Caching**: LRU cache prevents redundant image processing
- **Lazy Loading**: Thumbnails generated on-demand
- **Path Conversion**: Minimal overhead from `filepath.FromSlash()`
- **Memory Management**: Cache size limited to 500 items
