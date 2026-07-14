# Frontend Documentation

## Overview

The frontend is a React-based single-page application that provides the user interface for the gallery app. It communicates with the Go backend through Wails-generated JavaScript bindings.

## Architecture

```mermaid
graph TB
    A[main.jsx] --> B[App.jsx]
    B --> C[Toolbar.jsx]
    B --> D[FolderBrowser.jsx]
    B --> E[ThumbnailGrid.jsx]
    B --> F[ImageViewer.jsx]
    B --> G[Wails JS Bindings]
    G --> H[Go Backend]
```

## Entry Point

### main.jsx

```javascript
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './style.css';

const container = document.getElementById('root');
const root = createRoot(container);
root.render(<App />);
```

Mounts the React application to the DOM and imports global styles.

## Components

### App.jsx

The root component that manages global state and coordinates child components.

**State:**
```javascript
const [currentFolder, setCurrentFolder] = useState('');
const [images, setImages] = useState([]);
const [folders, setFolders] = useState([]);
const [selectedImage, setSelectedImage] = useState(null);
const [loading, setLoading] = useState(false);
const [error, setError] = useState(null);
```

**Key Responsibilities:**
- Manage application state
- Handle folder navigation
- Coordinate image selection
- Error handling and display

**Key Functions:**

#### loadFolder
```javascript
const loadFolder = async (folderPath) => {
    setLoading(true);
    try {
        const [imageList, folderList] = await Promise.all([
            ListImages(folderPath),
            ListFolders(folderPath)
        ]);
        setImages(imageList);
        setFolders(folderList);
        setCurrentFolder(folderPath);
        setError(null);
    } catch (err) {
        setError(`Failed to load folder: ${err}`);
    } finally {
        setLoading(false);
    }
};
```

Loads images and folders from the specified path.

#### selectImage
```javascript
const selectImage = (image) => {
    setSelectedImage(image);
};
```

Sets the currently selected image for viewing.

**Layout:**
```
+------------------------------------------+
| Toolbar                                   |
+------------------------------------------+
| FolderBrowser | ThumbnailGrid/ImageViewer|
|               |                          |
|               |                          |
+------------------------------------------+
```

### FolderBrowser.jsx

Displays the folder hierarchy and allows navigation.

**Props:**
```javascript
{
    folders: FolderInfo[],
    currentFolder: string,
    onFolderSelect: (path: string) => void,
    onNavigateUp: () => void
}
```

**Features:**
- Display list of subfolders
- Navigate to parent folder
- Show current folder path
- Create new folder dialog

**Key Functions:**

#### handleFolderClick
```javascript
const handleFolderClick = (folder) => {
    onFolderSelect(folder.Path);
};
```

Navigates to the selected folder.

#### handleNavigateUp
```javascript
const handleNavigateUp = () => {
    onNavigateUp();
};
```

Navigates to the parent folder.

#### handleCreateFolder
```javascript
const handleCreateFolder = async () => {
    const folderName = prompt('Enter folder name:');
    if (folderName) {
        const newPath = joinPath(currentFolder, folderName);
        await CreateFolder(newPath);
        // Reload folder list
    }
};
```

Creates a new folder in the current directory.

### ThumbnailGrid.jsx

Displays a grid of image thumbnails.

**Props:**
```javascript
{
    images: ImageInfo[],
    onImageSelect: (image: ImageInfo) => void,
    selectedImage: ImageInfo | null
}
```

**Features:**
- Lazy-load thumbnails
- Highlight selected image
- Responsive grid layout
- Show image name on hover

**Key Functions:**

#### loadThumbnail
```javascript
const loadThumbnail = async (image) => {
    try {
        const thumbnail = await GetThumbnail(image.Path, 200);
        return thumbnail;
    } catch (err) {
        console.error('Failed to load thumbnail:', err);
        return null;
    }
};
```

Loads a thumbnail for the specified image.

#### handleImageClick
```javascript
const handleImageClick = (image) => {
    onImageSelect(image);
};
```

Selects the clicked image for viewing.

**Rendering:**
```javascript
{images.map((image) => (
    <div
        key={image.Path}
        className={`thumbnail-item ${selectedImage?.Path === image.Path ? 'selected' : ''}`}
        onClick={() => handleImageClick(image)}
    >
        <img src={thumbnails[image.Path]} alt={image.Name} />
        <div className="thumbnail-name">{image.Name}</div>
    </div>
))}
```

### ImageViewer.jsx

Displays the full-size selected image.

**Props:**
```javascript
{
    image: ImageInfo | null,
    onClose: () => void,
    onPrevious: () => void,
    onNext: () => void,
    hasPrevious: boolean,
    hasNext: boolean
}
```

**Features:**
- Display full-size image
- Navigation controls (previous/next)
- Close button
- Show image metadata
- Zoom and pan (future enhancement)

**Key Functions:**

#### loadImage
```javascript
const loadImage = async (image) => {
    setLoading(true);
    try {
        const dataUri = await GetImageBase64(image.Path);
        setImageData(dataUri);
        setError(null);
    } catch (err) {
        setError(`Failed to load image: ${err}`);
    } finally {
        setLoading(false);
    }
};
```

Loads the full-size image data.

#### handleDelete
```javascript
const handleDelete = async () => {
    if (confirm('Delete this image?')) {
        await DeleteImage(image.Path);
        onClose();
    }
};
```

Deletes the current image after confirmation.

#### handleRename
```javascript
const handleRename = async () => {
    const newName = prompt('Enter new name:', image.Name);
    if (newName && newName !== image.Name) {
        const newPath = joinPath(dirname(image.Path), newName);
        await RenameImage(image.Path, newPath);
        onClose();
    }
};
```

Renames the current image.

### Toolbar.jsx

Provides action buttons and controls.

**Props:**
```javascript
{
    currentFolder: string,
    onRefresh: () => void,
    onCreateFolder: () => void
}
```

**Features:**
- Refresh button
- Create folder button
- Display current folder path
- Settings button (future enhancement)

**Layout:**
```
[Refresh] [New Folder] Current Path: /path/to/folder
```

## Wails JS Bindings

### Import Pattern

Wails automatically generates JavaScript bindings for all Go methods:

```javascript
import { ListImages, GetImageBase64, GetThumbnail } from '../wailsjs/go/main/App';
```

### Available Commands

All commands from `app.go` are available:

**Navigation:**
- `ListImages(folderPath)`
- `ListFolders(parentPath)`

**Image Display:**
- `GetImageBase64(imagePath)`
- `GetThumbnail(imagePath, size)`
- `GetImageMetadata(imagePath)`
- `GetImageDimensions(imagePath)`

**File Operations:**
- `DeleteImage(imagePath)`
- `RenameImage(oldPath, newPath)`
- `CopyImage(srcPath, dstPath)`
- `MoveImage(srcPath, dstPath)`

**Folder Operations:**
- `CreateFolder(folderPath)`
- `DeleteFolder(folderPath)`
- `RenameFolder(oldPath, newPath)`

**Utility:**
- `GetSupportedExtensions()`

### Error Handling

All Wails commands return Promises:

```javascript
try {
    const images = await ListImages('/path/to/folder');
    setImages(images);
} catch (error) {
    console.error('Failed to load images:', error);
    setError(error.message);
}
```

## Utility Functions

### utils/path.js

Provides path manipulation utilities:

```javascript
/**
 * Join path segments using forward slashes
 */
export const joinPath = (...segments) => {
    return segments.join('/').replace(/\/+/g, '/');
};

/**
 * Get the directory name from a path
 */
export const dirname = (path) => {
    const parts = path.split('/');
    parts.pop();
    return parts.join('/') || '/';
};

/**
 * Get the base name from a path
 */
export const basename = (path) => {
    const parts = path.split('/');
    return parts[parts.length - 1];
};

/**
 * Get the file extension
 */
export const extension = (filename) => {
    const parts = filename.split('.');
    return parts.length > 1 ? '.' + parts.pop() : '';
};
```

## State Management

State is managed locally in `App.jsx` using React hooks:

```javascript
const [currentFolder, setCurrentFolder] = useState('');
const [images, setImages] = useState([]);
const [folders, setFolders] = useState([]);
const [selectedImage, setSelectedImage] = useState(null);
```

**State Flow:**
1. User selects folder → `loadFolder()` updates `currentFolder`, `images`, `folders`
2. User clicks thumbnail → `selectImage()` updates `selectedImage`
3. User navigates → state updates trigger re-renders

## Styling

### Global Styles

`style.css` provides base styles:
- CSS reset
- Typography
- Color variables
- Layout utilities

### Component Styles

`App.css` contains component-specific styles:
- `.folder-browser`: Folder navigation panel
- `.thumbnail-grid`: Image grid layout
- `.image-viewer`: Full-size image display
- `.toolbar`: Action bar

**CSS Variables:**
```css
:root {
    --primary-color: #2563eb;
    --background-color: #1a1a1a;
    --surface-color: #2a2a2a;
    --text-color: #ffffff;
    --border-color: #3a3a3a;
}
```

## Performance Optimization

### Lazy Loading

Thumbnails are loaded on-demand using React's `useEffect`:

```javascript
useEffect(() => {
    const loadThumbnails = async () => {
        for (const image of images) {
            const thumbnail = await GetThumbnail(image.Path, 200);
            setThumbnails(prev => ({ ...prev, [image.Path]: thumbnail }));
        }
    };
    loadThumbnails();
}, [images]);
```

### Memoization

Expensive computations are memoized:

```javascript
const sortedImages = useMemo(() => {
    return [...images].sort((a, b) => a.Name.localeCompare(b.Name));
}, [images]);
```

### Virtual Scrolling

For large image collections, consider implementing virtual scrolling to render only visible thumbnails.

## Accessibility

### Keyboard Navigation

- Tab: Navigate between interactive elements
- Enter/Space: Activate buttons and select images
- Arrow keys: Navigate image grid (future enhancement)
- Escape: Close image viewer

### ARIA Labels

```javascript
<button aria-label="Delete image" onClick={handleDelete}>
    <DeleteIcon />
</button>
```

## Browser Compatibility

The app uses WebView2 on Windows, WebKit on macOS, and WebKitGTK on Linux. All modern JavaScript features are supported.

**Supported Features:**
- ES2020+ syntax
- Async/await
- Optional chaining
- Nullish coalescing
- CSS Grid and Flexbox
