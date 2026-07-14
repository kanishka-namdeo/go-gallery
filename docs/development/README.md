# Development Guide

## Prerequisites

### Required Software

- **Go 1.21+**: [Download Go](https://golang.org/dl/)
- **Node.js 18+**: [Download Node.js](https://nodejs.org/)
- **Wails CLI v2**: Install via `go install github.com/wailsapp/wails/v2/cmd/wails@latest`
- **Git**: [Download Git](https://git-scm.com/)

### System Requirements

- **Windows**: Windows 10/11 with WebView2 runtime (pre-installed on Windows 11)
- **macOS**: macOS 10.13+ with WebKit
- **Linux**: GTK 3 and WebKit2GTK 4.0

### Verify Installation

```bash
go version        # Should show go1.21 or higher
node --version    # Should show v18 or higher
wails version     # Should show v2.x.x
```

## Project Setup

### 1. Clone the Repository

```bash
git clone https://github.com/kanishka-namdeo/jocelyn-website.git
cd gallery_app
```

### 2. Install Dependencies

**Backend (Go):**
```bash
go mod download
```

**Frontend (Node.js):**
```bash
cd frontend
npm install
cd ..
```

### 3. Verify Setup

```bash
wails doctor
```

This checks that all dependencies are correctly installed.

## Development Workflow

### Running in Development Mode

```bash
wails dev
```

This command:
- Starts the Go backend with hot reload
- Starts the Vite dev server with hot module replacement
- Opens the application in a window
- Provides a dev server at `http://localhost:34115` for browser-based development

### Live Development Features

- **Hot Reload**: Changes to Go code automatically restart the backend
- **Hot Module Replacement**: React changes update instantly without full reload
- **DevTools Access**: Open browser devtools at `http://localhost:34115` to debug Go methods

### Browser-Based Development

For faster iteration, develop in the browser:

1. Run `wails dev`
2. Open `http://localhost:34115` in your browser
3. Use browser devtools for debugging
4. Access Go methods from the console:

```javascript
// In browser console
const images = await window.go.main.App.ListImages('/path');
console.log(images);
```

## Building for Production

### Build Command

```bash
wails build
```

This creates a platform-specific executable in the `build/bin/` directory.

### Build Options

**Windows:**
```bash
wails build -nsis  # Create Windows installer
```

**macOS:**
```bash
wails build -platform darwin/universal  # Universal binary
```

**Linux:**
```bash
wails build -platform linux/amd64  # AMD64 binary
```

### Build Output

- Executable: `build/bin/gallery_app` (or `gallery_app.exe` on Windows)
- Size: Typically 10-20 MB depending on platform

## Testing

### Go Tests

**Location:** `services/` directory

**Run All Tests:**
```bash
go test ./...
```

**Run Specific Test:**
```bash
go test ./services -run TestImageService
```

**Run with Coverage:**
```bash
go test -cover ./...
```

**Test Files:**
- `services/image_service_test.go`: Tests for ImageService
- `services/thumbnail_service_test.go`: Tests for ThumbnailService (if exists)

**Writing Tests:**

```go
func TestListImages(t *testing.T) {
    svc := NewImageService()
    
    // Create test directory
    tempDir := t.TempDir()
    
    // Test the function
    images, err := svc.ListImages(tempDir)
    if err != nil {
        t.Fatalf("ListImages failed: %v", err)
    }
    
    // Assertions
    if len(images) != 0 {
        t.Errorf("Expected 0 images, got %d", len(images))
    }
}
```

### Frontend Tests

Currently, the project does not have a frontend testing framework configured. Recommended setup:

**Install Testing Dependencies:**
```bash
cd frontend
npm install -D vitest @testing-library/react @testing-library/jest-dom
```

**Example Test:**
```javascript
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import App from './App';

describe('App', () => {
    it('renders without crashing', () => {
        render(<App />);
        expect(screen.getByText('Gallery App')).toBeInTheDocument();
    });
});
```

## Code Style and Conventions

### Go Backend

**Formatting:**
```bash
gofmt -w .
```

**Linting:**
```bash
golint ./...
```

**Conventions:**
- Use `gofmt` for formatting
- Follow [Effective Go](https://golang.org/doc/effective_go.html)
- Exported names should have doc comments
- Use `errors.New()` or `fmt.Errorf()` for errors
- Return `(result, error)` tuples

### React Frontend

**Formatting:**
```bash
cd frontend
npm run lint
```

**Conventions:**
- Use functional components with hooks
- Prefer `const` over `let`
- Use destructuring for props
- Keep components focused and small
- Use meaningful component and variable names

### Naming Conventions

**Go:**
- Exported: `CamelCase` (e.g., `ListImages`)
- Unexported: `camelCase` (e.g., `getImageDimensions`)
- Constants: `CamelCase` or `ALL_CAPS`

**JavaScript:**
- Components: `PascalCase` (e.g., `ThumbnailGrid`)
- Functions: `camelCase` (e.g., `loadFolder`)
- Constants: `UPPER_SNAKE_CASE` (e.g., `MAX_CACHE_SIZE`)

## Common Issues and Troubleshooting

### Issue: Wails Dev Server Not Starting

**Symptoms:**
```
Error: failed to start dev server
```

**Solutions:**
1. Check if port 34115 is in use: `netstat -ano | findstr :34115` (Windows)
2. Kill the process using the port
3. Run `wails dev` again

### Issue: Frontend Not Loading

**Symptoms:**
Blank window or "Failed to load resource" errors

**Solutions:**
1. Ensure frontend dependencies are installed: `cd frontend && npm install`
2. Check Vite dev server is running (check terminal output)
3. Clear browser cache and reload

### Issue: Go Methods Not Available in Frontend

**Symptoms:**
```javascript
window.go.main.App is undefined
```

**Solutions:**
1. Ensure method is exported (starts with capital letter)
2. Restart `wails dev` to regenerate bindings
3. Check `frontend/wailsjs/go/main/App.js` exists

### Issue: Images Not Loading

**Symptoms:**
Broken image icons or "Failed to load image" errors

**Solutions:**
1. Check file path uses forward slashes
2. Verify file exists and is readable
3. Check browser console for specific error messages
4. Ensure image format is supported (JPEG, PNG, GIF, WebP, BMP)

### Issue: Thumbnails Not Generating

**Symptoms:**
Empty thumbnail grid or "Failed to generate thumbnail" errors

**Solutions:**
1. Check image file is not corrupted
2. Verify image format is supported
3. Check memory usage (thumbnail cache limited to 500 items)
4. Restart application to clear cache

### Issue: Build Fails

**Symptoms:**
```
Error: build failed
```

**Solutions:**
1. Run `wails doctor` to check dependencies
2. Clean build cache: `wails build -clean`
3. Check Go compilation: `go build ./...`
4. Check frontend build: `cd frontend && npm run build`

### Issue: WebView2 Not Found (Windows)

**Symptoms:**
```
Error: WebView2 runtime not found
```

**Solutions:**
1. Download and install [WebView2 runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/)
2. Restart application after installation

## Debugging

### Backend Debugging

Add logging to Go code:

```go
func (a *App) ListImages(folderPath string) ([]services.ImageInfo, error) {
    fmt.Printf("ListImages called with path: %s\n", folderPath)
    images, err := a.imageSvc.ListImages(filepath.FromSlash(folderPath))
    if err != nil {
        fmt.Printf("ListImages error: %v\n", err)
    }
    return images, err
}
```

View logs in the terminal where `wails dev` is running.

### Frontend Debugging

Use browser devtools:

1. Open `http://localhost:34115` in browser
2. Open DevTools (F12)
3. Use Console tab for logging
4. Use Network tab to inspect API calls
5. Use React DevTools extension for component inspection

```javascript
// In React component
console.log('Current folder:', currentFolder);
console.log('Images:', images);
```

### Wails Runtime Debugging

Enable Wails debug mode:

```bash
wails dev -v
```

This provides verbose output about Wails internals.

## Project Structure

```
gallery_app/
├── main.go                 # Application entry point
├── app.go                  # Wails app struct and commands
├── go.mod                  # Go module definition
├── go.sum                  # Go dependency checksums
├── wails.json              # Wails configuration
├── services/               # Backend services
│   ├── image_service.go    # Image operations
│   ├── thumbnail_service.go # Thumbnail generation
│   └── image_service_test.go # Tests
├── frontend/               # React frontend
│   ├── src/
│   │   ├── main.jsx        # Entry point
│   │   ├── App.jsx         # Root component
│   │   ├── App.css         # App styles
│   │   ├── style.css       # Global styles
│   │   ├── components/     # React components
│   │   │   ├── FolderBrowser.jsx
│   │   │   ├── ImageViewer.jsx
│   │   │   ├── ThumbnailGrid.jsx
│   │   │   └── Toolbar.jsx
│   │   └── utils/          # Utility functions
│   │       └── path.js
│   ├── wailsjs/            # Generated Wails bindings
│   │   ├── go/             # Go method bindings
│   │   └── runtime/        # Wails runtime
│   ├── index.html          # HTML template
│   ├── package.json        # Node dependencies
│   └── vite.config.js      # Vite configuration
└── docs/                   # Documentation
    ├── DOX.md              # Main documentation
    ├── architecture/       # Architecture docs
    ├── backend/            # Backend docs
    ├── frontend/           # Frontend docs
    └── development/        # Development docs
```

## Deployment

### Windows

1. Build the application:
   ```bash
   wails build
   ```

2. Distribute `build/bin/gallery_app.exe`

3. Optionally create an installer:
   ```bash
   wails build -nsis
   ```

### macOS

1. Build for macOS:
   ```bash
   wails build -platform darwin/universal
   ```

2. Distribute `build/bin/gallery_app.app`

### Linux

1. Build for Linux:
   ```bash
   wails build -platform linux/amd64
   ```

2. Distribute `build/bin/gallery_app`

## Additional Resources

- [Wails Documentation](https://wails.io/docs/gettingstarted/installation)
- [React Documentation](https://react.dev/)
- [Go Documentation](https://golang.org/doc/)
- [Vite Documentation](https://vitejs.dev/)

## Support

For issues and questions:
- GitHub Issues: [Report a bug](https://github.com/kanishka-namdeo/jocelyn-website/issues)
- Wails Discord: [Join the community](https://discord.gg/wails)
