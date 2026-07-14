# Backend Documentation

## Overview

The backend is written in Go and provides image management services through the Wails framework. It consists of the main `App` struct that exposes commands to the frontend, and two service layers: `ImageService` and `ThumbnailService`.

## App Commands

All methods on the `App` struct are automatically exposed to the frontend via Wails bindings.

### Navigation Commands

#### ListImages
```go
func (a *App) ListImages(folderPath string) ([]services.ImageInfo, error)
```
Returns a list of images in the specified folder.

**Parameters:**
- `folderPath` (string): Path to the folder to scan

**Returns:**
- `[]ImageInfo`: Array of image metadata
- `error`: Error if folder cannot be read

**Frontend Usage:**
```javascript
const images = await ListImages('/path/to/images');
```

#### ListFolders
```go
func (a *App) ListFolders(parentPath string) ([]services.FolderInfo, error)
```
Returns a list of subdirectories in the specified parent folder.

**Parameters:**
- `parentPath` (string): Path to the parent folder

**Returns:**
- `[]FolderInfo`: Array of folder information
- `error`: Error if folder cannot be read

**Frontend Usage:**
```javascript
const folders = await ListFolders('/path/to/parent');
```

### Image Display Commands

#### GetImageBase64
```go
func (a *App) GetImageBase64(imagePath string) (string, error)
```
Returns the full image as a base64-encoded data URI.

**Parameters:**
- `imagePath` (string): Path to the image file

**Returns:**
- `string`: Data URI (e.g., `data:image/jpeg;base64,...`)
- `error`: Error if file cannot be read

**Frontend Usage:**
```javascript
const dataUri = await GetImageBase64('/path/to/image.jpg');
imgElement.src = dataUri;
```

#### GetThumbnail
```go
func (a *App) GetThumbnail(imagePath string, size int) (string, error)
```
Returns a thumbnail for the specified image at the given size.

**Parameters:**
- `imagePath` (string): Path to the image file
- `size` (int): Maximum dimension (width or height) in pixels

**Returns:**
- `string`: Base64 data URI of the thumbnail
- `error`: Error if thumbnail cannot be generated

**Frontend Usage:**
```javascript
const thumbnail = await GetThumbnail('/path/to/image.jpg', 200);
```

#### GetImageMetadata
```go
func (a *App) GetImageMetadata(imagePath string) (services.ImageMetadata, error)
```
Returns detailed metadata for an image file.

**Parameters:**
- `imagePath` (string): Path to the image file

**Returns:**
- `ImageMetadata`: Detailed image information
- `error`: Error if metadata cannot be read

**Frontend Usage:**
```javascript
const metadata = await GetImageMetadata('/path/to/image.jpg');
console.log(metadata.Width, metadata.Height, metadata.Format);
```

### File Operation Commands

#### DeleteImage
```go
func (a *App) DeleteImage(imagePath string) error
```
Deletes an image file.

**Parameters:**
- `imagePath` (string): Path to the image file

**Returns:**
- `error`: Error if file cannot be deleted

**Frontend Usage:**
```javascript
await DeleteImage('/path/to/image.jpg');
```

#### RenameImage
```go
func (a *App) RenameImage(oldPath, newPath string) error
```
Renames an image file.

**Parameters:**
- `oldPath` (string): Current path
- `newPath` (string): New path

**Returns:**
- `error`: Error if rename fails

**Frontend Usage:**
```javascript
await RenameImage('/path/old.jpg', '/path/new.jpg');
```

#### CopyImage
```go
func (a *App) CopyImage(srcPath, dstPath string) error
```
Copies an image file.

**Parameters:**
- `srcPath` (string): Source path
- `dstPath` (string): Destination path

**Returns:**
- `error`: Error if copy fails

**Frontend Usage:**
```javascript
await CopyImage('/source/image.jpg', '/dest/image.jpg');
```

#### MoveImage
```go
func (a *App) MoveImage(srcPath, dstPath string) error
```
Moves an image file (rename across directories).

**Parameters:**
- `srcPath` (string): Source path
- `dstPath` (string): Destination path

**Returns:**
- `error`: Error if move fails

**Frontend Usage:**
```javascript
await MoveImage('/source/image.jpg', '/dest/image.jpg');
```

#### GetImageDimensions
```go
func (a *App) GetImageDimensions(imagePath string) (int, int, error)
```
Returns the width and height of an image.

**Parameters:**
- `imagePath` (string): Path to the image file

**Returns:**
- `int`: Width in pixels
- `int`: Height in pixels
- `error`: Error if dimensions cannot be read

**Frontend Usage:**
```javascript
const [width, height] = await GetImageDimensions('/path/to/image.jpg');
```

### Folder Operation Commands

#### CreateFolder
```go
func (a *App) CreateFolder(folderPath string) error
```
Creates a new folder.

**Parameters:**
- `folderPath` (string): Path for the new folder

**Returns:**
- `error`: Error if folder cannot be created

**Frontend Usage:**
```javascript
await CreateFolder('/path/to/new/folder');
```

#### DeleteFolder
```go
func (a *App) DeleteFolder(folderPath string) error
```
Deletes a folder and all its contents.

**Parameters:**
- `folderPath` (string): Path to the folder

**Returns:**
- `error`: Error if folder cannot be deleted

**Frontend Usage:**
```javascript
await DeleteFolder('/path/to/folder');
```

#### RenameFolder
```go
func (a *App) RenameFolder(oldPath, newPath string) error
```
Renames a folder.

**Parameters:**
- `oldPath` (string): Current path
- `newPath` (string): New path

**Returns:**
- `error`: Error if rename fails

**Frontend Usage:**
```javascript
await RenameFolder('/path/old', '/path/new');
```

### Utility Commands

#### GetSupportedExtensions
```go
func (a *App) GetSupportedExtensions() []string
```
Returns a list of supported image file extensions.

**Returns:**
- `[]string`: Array of extensions (e.g., `[".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp"]`)

**Frontend Usage:**
```javascript
const extensions = await GetSupportedExtensions();
```

## Data Structures

### ImageInfo

Contains metadata about an image file.

```go
type ImageInfo struct {
    Name      string `json:"name"`
    Path      string `json:"path"`
    Size      int64  `json:"size"`
    Width     int    `json:"width"`
    Height    int    `json:"height"`
    Format    string `json:"format"`
    ModTime   int64  `json:"modTime"`
}
```

**Fields:**
- `Name`: Filename (e.g., "photo.jpg")
- `Path`: Full file path
- `Size`: File size in bytes
- `Width`: Image width in pixels
- `Height`: Image height in pixels
- `Format`: Image format (e.g., "jpeg", "png")
- `ModTime`: Modification time as Unix timestamp

### FolderInfo

Contains information about a folder.

```go
type FolderInfo struct {
    Name string `json:"name"`
    Path string `json:"path"`
}
```

**Fields:**
- `Name`: Folder name
- `Path`: Full folder path

### ImageMetadata

Contains detailed image metadata.

```go
type ImageMetadata struct {
    Width     int    `json:"width"`
    Height    int    `json:"height"`
    Format    string `json:"format"`
    MimeType  string `json:"mimeType"`
    FileSize  int64  `json:"fileSize"`
    ModTime   int64  `json:"modTime"`
}
```

**Fields:**
- `Width`: Image width in pixels
- `Height`: Image height in pixels
- `Format`: Image format (e.g., "jpeg", "png")
- `MimeType`: MIME type (e.g., "image/jpeg")
- `FileSize`: File size in bytes
- `ModTime`: Modification time as Unix timestamp

## Services

### ImageService

Located in `services/image_service.go`.

**Responsibilities:**
- Directory scanning and image discovery
- Image metadata extraction
- File operations (copy, move, delete, rename)
- Base64 encoding for image data
- MIME type detection

**Key Methods:**
- `ListImages(folderPath string)`: Scan folder for images
- `GetImageBase64(imagePath string)`: Encode image as data URI
- `ListFolders(parentPath string)`: List subdirectories
- `GetImageMetadata(imagePath string)`: Extract detailed metadata
- `DeleteImage(imagePath string)`: Delete file
- `RenameImage(oldPath, newPath string)`: Rename file
- `CopyImage(srcPath, dstPath string)`: Copy file
- `CreateFolder(folderPath string)`: Create directory
- `DeleteFolder(folderPath string)`: Delete directory

**Supported Formats:**
- JPEG (.jpg, .jpeg)
- PNG (.png)
- GIF (.gif)
- WebP (.webp)
- BMP (.bmp)

### ThumbnailService

Located in `services/thumbnail_service.go`.

**Responsibilities:**
- Thumbnail generation with aspect ratio preservation
- In-memory LRU caching
- Multi-format image decoding
- Base64 data URI output

**Key Methods:**
- `GenerateThumbnail(imagePath string, size int)`: Create thumbnail
- `resizeImage(img image.Image, maxSize int)`: Resize with aspect ratio
- `getCacheKey(imagePath string, size int)`: Generate cache key
- `ClearCache()`: Clear thumbnail cache

**Cache Configuration:**
- Maximum cache size: 500 items
- Cache key format: `imagePath:size`
- LRU eviction when cache is full

**Performance Notes:**
- Thumbnails are cached in memory
- Cache is shared across all thumbnail requests
- No persistent storage (cache cleared on app restart)

## Error Handling

All commands return errors that are automatically serialized to JavaScript:

```go
func (a *App) SomeCommand(param string) (Result, error) {
    result, err := a.service.DoSomething(param)
    if err != nil {
        return nil, fmt.Errorf("operation failed: %w", err)
    }
    return result, nil
}
```

**Common Error Types:**
- File not found
- Permission denied
- Invalid path
- Unsupported format
- I/O errors

**Frontend Error Handling:**
```javascript
try {
    const result = await SomeCommand('param');
} catch (error) {
    console.error('Command failed:', error);
    showErrorDialog(error.message);
}
```

## Path Handling

The backend uses `filepath.FromSlash()` to convert forward slashes to OS-specific path separators:

```go
func (a *App) ListImages(folderPath string) ([]services.ImageInfo, error) {
    return a.imageSvc.ListImages(filepath.FromSlash(folderPath))
}
```

This ensures cross-platform compatibility while maintaining a consistent API.
