package services

import (
	"encoding/base64"
	"fmt"
	"image"
	_ "image/gif"
	_ "image/jpeg"
	_ "image/png"
	"os"
	"path/filepath"
	"strings"
	"time"

	"golang.org/x/image/bmp"
	"golang.org/x/image/webp"
)

// ImageInfo contains metadata about an image file
type ImageInfo struct {
	Name    string `json:"name"`
	Path    string `json:"path"`
	Size    int64  `json:"size"`
	ModTime string `json:"modTime"`
	Width   int    `json:"width"`
	Height  int    `json:"height"`
}

// FolderInfo contains information about a folder
type FolderInfo struct {
	Name string `json:"name"`
	Path string `json:"path"`
}

// ImageMetadata contains detailed image metadata
type ImageMetadata struct {
	Width   int    `json:"width"`
	Height  int    `json:"height"`
	Format  string `json:"format"`
	Size    int64  `json:"size"`
	ModTime string `json:"modTime"`
}

// ImageService provides image-related operations
type ImageService struct {
	supportedExtensions map[string]bool
}

// NewImageService creates a new ImageService
func NewImageService() *ImageService {
	return &ImageService{
		supportedExtensions: map[string]bool{
			".jpg":  true,
			".jpeg": true,
			".png":  true,
			".gif":  true,
			".webp": true,
			".bmp":  true,
		},
	}
}

// ListImages scans a folder for image files and returns their metadata
func (s *ImageService) ListImages(folderPath string) ([]ImageInfo, error) {
	if folderPath == "" {
		return nil, fmt.Errorf("folder path is empty")
	}

	// Check if folder exists
	info, err := os.Stat(folderPath)
	if err != nil {
		return nil, fmt.Errorf("cannot access folder: %w", err)
	}
	if !info.IsDir() {
		return nil, fmt.Errorf("not a directory: %s", folderPath)
	}

	entries, err := os.ReadDir(folderPath)
	if err != nil {
		return nil, fmt.Errorf("cannot read folder: %w", err)
	}

	var images []ImageInfo
	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}

		ext := strings.ToLower(filepath.Ext(entry.Name()))
		if !s.supportedExtensions[ext] {
			continue
		}

		fullPath := filepath.Join(folderPath, entry.Name())
		fileInfo, err := entry.Info()
		if err != nil {
			continue
		}

		width, height := s.getImageDimensions(fullPath)

		images = append(images, ImageInfo{
			Name:    entry.Name(),
			Path:    fullPath,
			Size:    fileInfo.Size(),
			ModTime: fileInfo.ModTime().Format(time.RFC3339),
			Width:   width,
			Height:  height,
		})
	}

	return images, nil
}

// GetImageBase64 reads an image file and returns it as a base64 data URI
func (s *ImageService) GetImageBase64(imagePath string) (string, error) {
	if imagePath == "" {
		return "", fmt.Errorf("image path is empty")
	}

	data, err := os.ReadFile(imagePath)
	if err != nil {
		return "", fmt.Errorf("cannot read image: %w", err)
	}

	mimeType := s.getMimeType(imagePath)
	if mimeType == "" {
		return "", fmt.Errorf("unsupported image format")
	}

	base64Data := base64.StdEncoding.EncodeToString(data)
	return fmt.Sprintf("data:%s;base64,%s", mimeType, base64Data), nil
}

// ListFolders returns a list of subdirectories in the given parent path
func (s *ImageService) ListFolders(parentPath string) ([]FolderInfo, error) {
	if parentPath == "" {
		// On Windows, "/" lists drive roots (C:\, D:\, etc.)
		// On Unix, "/" lists the filesystem root
		entries, err := os.ReadDir("/")
		if err != nil {
			return nil, fmt.Errorf("cannot list drives: %w", err)
		}
		var folders []FolderInfo
		for _, entry := range entries {
			if entry.IsDir() {
				folders = append(folders, FolderInfo{
					Name: entry.Name(),
					Path: entry.Name() + string(os.PathSeparator),
				})
			}
		}
		return folders, nil
	}

	// Check if folder exists
	info, err := os.Stat(parentPath)
	if err != nil {
		return nil, fmt.Errorf("cannot access path: %w", err)
	}
	if !info.IsDir() {
		return nil, fmt.Errorf("not a directory: %s", parentPath)
	}

	entries, err := os.ReadDir(parentPath)
	if err != nil {
		return nil, fmt.Errorf("cannot read directory: %w", err)
	}

	var folders []FolderInfo
	for _, entry := range entries {
		if !entry.IsDir() {
			continue
		}

		fullPath := filepath.Join(parentPath, entry.Name())
		folders = append(folders, FolderInfo{
			Name: entry.Name(),
			Path: fullPath,
		})
	}

	return folders, nil
}

// GetImageMetadata returns detailed metadata for an image file
func (s *ImageService) GetImageMetadata(imagePath string) (ImageMetadata, error) {
	if imagePath == "" {
		return ImageMetadata{}, fmt.Errorf("image path is empty")
	}

	fileInfo, err := os.Stat(imagePath)
	if err != nil {
		return ImageMetadata{}, fmt.Errorf("cannot access file: %w", err)
	}

	width, height := s.getImageDimensions(imagePath)
	format := s.getImageFormat(imagePath)

	return ImageMetadata{
		Width:   width,
		Height:  height,
		Format:  format,
		Size:    fileInfo.Size(),
		ModTime: fileInfo.ModTime().Format(time.RFC3339),
	}, nil
}

// DeleteImage removes an image file
func (s *ImageService) DeleteImage(imagePath string) error {
	if imagePath == "" {
		return fmt.Errorf("image path is empty")
	}
	info, err := os.Stat(imagePath)
	if err != nil {
		return fmt.Errorf("cannot access file: %w", err)
	}
	if info.IsDir() {
		return fmt.Errorf("path is a directory, not a file: %s", imagePath)
	}
	return os.Remove(imagePath)
}

// RenameImage renames an image file
func (s *ImageService) RenameImage(oldPath, newPath string) error {
	if oldPath == "" || newPath == "" {
		return fmt.Errorf("paths cannot be empty")
	}
	info, err := os.Stat(oldPath)
	if err != nil {
		return fmt.Errorf("cannot access source file: %w", err)
	}
	if info.IsDir() {
		return fmt.Errorf("source is a directory: %s", oldPath)
	}
	// Check if destination exists
	if _, err := os.Stat(newPath); err == nil {
		return fmt.Errorf("destination already exists: %s", newPath)
	}
	return os.Rename(oldPath, newPath)
}

// CopyImage copies an image file
func (s *ImageService) CopyImage(srcPath, dstPath string) error {
	if srcPath == "" || dstPath == "" {
		return fmt.Errorf("paths cannot be empty")
	}
	data, err := os.ReadFile(srcPath)
	if err != nil {
		return fmt.Errorf("cannot read source file: %w", err)
	}
	// Check if destination exists
	if _, err := os.Stat(dstPath); err == nil {
		return fmt.Errorf("destination already exists: %s", dstPath)
	}
	return os.WriteFile(dstPath, data, 0644)
}

// CreateFolder creates a new folder
func (s *ImageService) CreateFolder(folderPath string) error {
	if folderPath == "" {
		return fmt.Errorf("folder path is empty")
	}
	// Check if already exists
	if info, err := os.Stat(folderPath); err == nil {
		if info.IsDir() {
			return fmt.Errorf("folder already exists: %s", folderPath)
		}
		return fmt.Errorf("path exists but is not a directory: %s", folderPath)
	}
	return os.MkdirAll(folderPath, 0755)
}

// DeleteFolder removes a folder and its contents
func (s *ImageService) DeleteFolder(folderPath string) error {
	if folderPath == "" {
		return fmt.Errorf("folder path is empty")
	}
	info, err := os.Stat(folderPath)
	if err != nil {
		return fmt.Errorf("cannot access folder: %w", err)
	}
	if !info.IsDir() {
		return fmt.Errorf("path is not a directory: %s", folderPath)
	}
	return os.RemoveAll(folderPath)
}

// getImageDimensions returns the width and height of an image
func (s *ImageService) getImageDimensions(imagePath string) (int, int) {
	file, err := os.Open(imagePath)
	if err != nil {
		return 0, 0
	}
	defer file.Close()

	var img image.Image
	ext := strings.ToLower(filepath.Ext(imagePath))

	switch ext {
	case ".webp":
		var decodeErr error
		img, decodeErr = webp.Decode(file)
		if decodeErr != nil {
			return 0, 0
		}
	case ".bmp":
		var decodeErr error
		img, decodeErr = bmp.Decode(file)
		if decodeErr != nil {
			return 0, 0
		}
	default:
		var decodeErr error
		img, _, decodeErr = image.Decode(file)
		if decodeErr != nil {
			return 0, 0
		}
	}

	bounds := img.Bounds()
	return bounds.Dx(), bounds.Dy()
}

// getImageFormat returns the format of an image file
func (s *ImageService) getImageFormat(imagePath string) string {
	ext := strings.ToLower(filepath.Ext(imagePath))
	switch ext {
	case ".jpg", ".jpeg":
		return "JPEG"
	case ".png":
		return "PNG"
	case ".gif":
		return "GIF"
	case ".webp":
		return "WebP"
	case ".bmp":
		return "BMP"
	default:
		return "Unknown"
	}
}

// getMimeType returns the MIME type for an image file
func (s *ImageService) getMimeType(imagePath string) string {
	ext := strings.ToLower(filepath.Ext(imagePath))
	switch ext {
	case ".jpg", ".jpeg":
		return "image/jpeg"
	case ".png":
		return "image/png"
	case ".gif":
		return "image/gif"
	case ".webp":
		return "image/webp"
	case ".bmp":
		return "image/bmp"
	default:
		return ""
	}
}