package main

import (
	"context"
	"path/filepath"

	"gallery-app/services"
)

// App struct
type App struct {
	ctx       context.Context
	imageSvc  *services.ImageService
	thumbSvc  *services.ThumbnailService
}

// NewApp creates a new App application struct
func NewApp() *App {
	return &App{
		imageSvc: services.NewImageService(),
		thumbSvc: services.NewThumbnailService(),
	}
}

// startup is called when the app starts. The context is saved
// so we can call the runtime methods
func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
}

// ListImages returns a list of images in the given folder
func (a *App) ListImages(folderPath string) ([]services.ImageInfo, error) {
	// Convert frontend path (forward slashes) to OS-native
	osPath := filepath.FromSlash(folderPath)
	images, err := a.imageSvc.ListImages(osPath)
	if err != nil {
		return nil, err
	}
	// Normalize paths to forward slashes for frontend
	for i := range images {
		images[i].Path = filepath.ToSlash(images[i].Path)
	}
	return images, nil
}

// GetImageBase64 returns the base64 encoded image data URI
func (a *App) GetImageBase64(imagePath string) (string, error) {
	return a.imageSvc.GetImageBase64(filepath.FromSlash(imagePath))
}

// ListFolders returns a list of folders in the given parent path
func (a *App) ListFolders(parentPath string) ([]services.FolderInfo, error) {
	// Convert frontend path (forward slashes) to OS-native
	osPath := filepath.FromSlash(parentPath)
	folders, err := a.imageSvc.ListFolders(osPath)
	if err != nil {
		return nil, err
	}
	// Normalize paths to forward slashes for frontend
	for i := range folders {
		folders[i].Path = filepath.ToSlash(folders[i].Path)
	}
	return folders, nil
}

// GetThumbnail returns a thumbnail for the given image at the specified size
func (a *App) GetThumbnail(imagePath string, size int) (string, error) {
	return a.thumbSvc.GenerateThumbnail(filepath.FromSlash(imagePath), size)
}

// GetImageMetadata returns detailed metadata for an image file
func (a *App) GetImageMetadata(imagePath string) (services.ImageMetadata, error) {
	return a.imageSvc.GetImageMetadata(filepath.FromSlash(imagePath))
}

// DeleteImage removes an image file
func (a *App) DeleteImage(imagePath string) error {
	return a.imageSvc.DeleteImage(filepath.FromSlash(imagePath))
}

// RenameImage renames an image file
func (a *App) RenameImage(oldPath, newPath string) error {
	return a.imageSvc.RenameImage(filepath.FromSlash(oldPath), filepath.FromSlash(newPath))
}

// CopyImage copies an image file
func (a *App) CopyImage(srcPath, dstPath string) error {
	return a.imageSvc.CopyImage(filepath.FromSlash(srcPath), filepath.FromSlash(dstPath))
}

// CreateFolder creates a new folder
func (a *App) CreateFolder(folderPath string) error {
	return a.imageSvc.CreateFolder(filepath.FromSlash(folderPath))
}

// DeleteFolder removes a folder and its contents
func (a *App) DeleteFolder(folderPath string) error {
	return a.imageSvc.DeleteFolder(filepath.FromSlash(folderPath))
}
