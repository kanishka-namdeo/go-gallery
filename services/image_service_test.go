package services

import (
	"image"
	"image/png"
	"os"
	"path/filepath"
	"testing"
)

func TestNewImageService(t *testing.T) {
	svc := NewImageService()
	if svc == nil {
		t.Fatal("NewImageService returned nil")
	}
}

func TestListImages_EmptyPath(t *testing.T) {
	svc := NewImageService()
	result, err := svc.ListImages("")
	if err == nil {
		t.Error("Expected error for empty path, got nil")
	}
	if len(result) != 0 {
		t.Errorf("Expected empty slice for empty path, got %d items", len(result))
	}
}

func TestListImages_NonexistentPath(t *testing.T) {
	svc := NewImageService()
	result, err := svc.ListImages("/nonexistent/path/that/does/not/exist")
	if err == nil {
		t.Error("Expected error for nonexistent path, got nil")
	}
	if len(result) != 0 {
		t.Errorf("Expected empty slice for nonexistent path, got %d items", len(result))
	}
}
func TestListFolders_EmptyPath(t *testing.T) {
	svc := NewImageService()
	result, err := svc.ListFolders("")
	if err != nil {
		t.Errorf("Expected no error for empty path (drives should be listed), got %v", err)
	}
	if len(result) == 0 {
		t.Error("Expected non-empty slice for empty path (drives should be listed), got 0 items")
	}
}

func TestListFolders_NonexistentPath(t *testing.T) {
	svc := NewImageService()
	result, err := svc.ListFolders("/nonexistent/path/that/does/not/exist")
	if err == nil {
		t.Error("Expected error for nonexistent path, got nil")
	}
	if len(result) != 0 {
		t.Errorf("Expected empty slice for nonexistent path, got %d items", len(result))
	}
}
func TestGetImageBase64_NonexistentFile(t *testing.T) {
	svc := NewImageService()
	result, err := svc.GetImageBase64("/nonexistent/image.jpg")
	if err == nil {
		t.Error("Expected error for nonexistent file, got nil")
	}
	if result != "" {
		t.Errorf("Expected empty string for nonexistent file, got %q", result)
	}
}

func TestGetImageMetadata_NonexistentFile(t *testing.T) {
	svc := NewImageService()
	result, err := svc.GetImageMetadata("/nonexistent/image.jpg")
	if err == nil {
		t.Error("Expected error for nonexistent file, got nil")
	}
	if result.Width != 0 || result.Height != 0 || result.Size != 0 {
		t.Errorf("Expected zero metadata for nonexistent file, got %+v", result)
	}
}

func TestListImages_ValidFolder(t *testing.T) {
	// Create temp folder with test image
	tmpDir, err := os.MkdirTemp("", "gallery_test")
	if err != nil {
		t.Fatal(err)
	}
	defer os.RemoveAll(tmpDir)

	// Create a valid PNG file using Go's image package
	img := image.NewRGBA(image.Rect(0, 0, 10, 10))
	testFile := filepath.Join(tmpDir, "test.png")
	f, err := os.Create(testFile)
	if err != nil {
		t.Fatal(err)
	}
	if err := png.Encode(f, img); err != nil {
		f.Close()
		t.Fatal(err)
	}
	f.Close()

	svc := NewImageService()
	result, err := svc.ListImages(tmpDir)
	if err != nil {
		t.Fatalf("Expected no error, got %v", err)
	}

	if len(result) != 1 {
		t.Fatalf("Expected 1 image, got %d", len(result))
	}

	if result[0].Name != "test.png" {
		t.Errorf("Expected name 'test.png', got %q", result[0].Name)
	}

	if result[0].Width != 10 || result[0].Height != 10 {
		t.Errorf("Expected dimensions 10x10, got %dx%d", result[0].Width, result[0].Height)
	}
}
func TestThumbnailService_EmptyPath(t *testing.T) {
	svc := NewThumbnailService()
	result, err := svc.GenerateThumbnail("", 100)
	if err == nil {
		t.Error("Expected error for empty path, got nil")
	}
	if result != "" {
		t.Errorf("Expected empty string for empty path, got %q", result)
	}
}

func TestThumbnailService_NonexistentFile(t *testing.T) {
	svc := NewThumbnailService()
	result, err := svc.GenerateThumbnail("/nonexistent/image.jpg", 100)
	if err == nil {
		t.Error("Expected error for nonexistent file, got nil")
	}
	if result != "" {
		t.Errorf("Expected empty string for nonexistent file, got %q", result)
	}
}

func TestThumbnailService_InvalidSize(t *testing.T) {
	svc := NewThumbnailService()
	result, err := svc.GenerateThumbnail("/some/image.jpg", 0)
	if err == nil {
		t.Error("Expected error for size 0, got nil")
	}
	if result != "" {
		t.Errorf("Expected empty string for size 0, got %q", result)
	}

	result, err = svc.GenerateThumbnail("/some/image.jpg", -1)
	if err == nil {
		t.Error("Expected error for negative size, got nil")
	}
	if result != "" {
		t.Errorf("Expected empty string for negative size, got %q", result)
	}
}
func TestThumbnailService_ValidImage(t *testing.T) {
	// Create temp folder with test image
	tmpDir, err := os.MkdirTemp("", "gallery_test")
	if err != nil {
		t.Fatal(err)
	}
	defer os.RemoveAll(tmpDir)

	// Create a valid PNG file
	img := image.NewRGBA(image.Rect(0, 0, 100, 100))
	testFile := filepath.Join(tmpDir, "test.png")
	f, err := os.Create(testFile)
	if err != nil {
		t.Fatal(err)
	}
	if err := png.Encode(f, img); err != nil {
		f.Close()
		t.Fatal(err)
	}
	f.Close()

	svc := NewThumbnailService()
	result, err := svc.GenerateThumbnail(testFile, 50)
	if err != nil {
		t.Errorf("Expected no error, got %v", err)
	}
	if result == "" {
		t.Error("Expected thumbnail data URI, got empty string")
	}

	// Check that it starts with data:image
	if len(result) > 0 && result[:5] != "data:" {
		t.Errorf("Expected data URI to start with 'data:', got %q", result[:min(10, len(result))])
	}
}

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}

// Tests for file operations
func TestDeleteImage_ValidFile(t *testing.T) {
	svc := NewImageService()
	tmpDir, err := os.MkdirTemp("", "gallery_test")
	if err != nil {
		t.Fatalf("Failed to create temp dir: %v", err)
	}
	defer os.RemoveAll(tmpDir)

	testFile := filepath.Join(tmpDir, "test.png")
	if err := os.WriteFile(testFile, []byte("test"), 0644); err != nil {
		t.Fatalf("Failed to create test file: %v", err)
	}

	err = svc.DeleteImage(testFile)
	if err != nil {
		t.Errorf("DeleteImage returned error: %v", err)
	}

	// Verify file is gone
	if _, err := os.Stat(testFile); !os.IsNotExist(err) {
		t.Error("File should not exist after deletion")
	}
}

func TestDeleteImage_Nonexistent(t *testing.T) {
	svc := NewImageService()
	err := svc.DeleteImage("/nonexistent/file.png")
	if err == nil {
		t.Error("DeleteImage should return error for nonexistent file")
	}
}

func TestRenameImage_ValidRename(t *testing.T) {
	svc := NewImageService()
	tmpDir, err := os.MkdirTemp("", "gallery_test")
	if err != nil {
		t.Fatalf("Failed to create temp dir: %v", err)
	}
	defer os.RemoveAll(tmpDir)

	srcFile := filepath.Join(tmpDir, "src.png")
	dstFile := filepath.Join(tmpDir, "dst.png")
	if err := os.WriteFile(srcFile, []byte("test"), 0644); err != nil {
		t.Fatalf("Failed to create test file: %v", err)
	}

	err = svc.RenameImage(srcFile, dstFile)
	if err != nil {
		t.Errorf("RenameImage returned error: %v", err)
	}

	// Verify old file is gone and new exists
	if _, err := os.Stat(srcFile); !os.IsNotExist(err) {
		t.Error("Source file should not exist after rename")
	}
	if _, err := os.Stat(dstFile); os.IsNotExist(err) {
		t.Error("Destination file should exist after rename")
	}
}

func TestRenameImage_DestinationExists(t *testing.T) {
	svc := NewImageService()
	tmpDir, err := os.MkdirTemp("", "gallery_test")
	if err != nil {
		t.Fatalf("Failed to create temp dir: %v", err)
	}
	defer os.RemoveAll(tmpDir)

	srcFile := filepath.Join(tmpDir, "src.png")
	dstFile := filepath.Join(tmpDir, "dst.png")
	os.WriteFile(srcFile, []byte("src"), 0644)
	os.WriteFile(dstFile, []byte("dst"), 0644)

	err = svc.RenameImage(srcFile, dstFile)
	if err == nil {
		t.Error("RenameImage should error when destination exists")
	}
}

func TestCopyImage_ValidCopy(t *testing.T) {
	svc := NewImageService()
	tmpDir, err := os.MkdirTemp("", "gallery_test")
	if err != nil {
		t.Fatalf("Failed to create temp dir: %v", err)
	}
	defer os.RemoveAll(tmpDir)

	srcFile := filepath.Join(tmpDir, "src.png")
	dstFile := filepath.Join(tmpDir, "dst.png")
	content := []byte("test content")
	if err := os.WriteFile(srcFile, content, 0644); err != nil {
		t.Fatalf("Failed to create test file: %v", err)
	}

	err = svc.CopyImage(srcFile, dstFile)
	if err != nil {
		t.Errorf("CopyImage returned error: %v", err)
	}

	// Verify both files exist with same content
	srcData, _ := os.ReadFile(srcFile)
	dstData, _ := os.ReadFile(dstFile)
	if string(srcData) != string(dstData) {
		t.Error("Copied file content does not match source")
	}
}

func TestCreateFolder_ValidCreate(t *testing.T) {
	svc := NewImageService()
	tmpDir, err := os.MkdirTemp("", "gallery_test")
	if err != nil {
		t.Fatalf("Failed to create temp dir: %v", err)
	}
	defer os.RemoveAll(tmpDir)

	newFolder := filepath.Join(tmpDir, "newdir")
	err = svc.CreateFolder(newFolder)
	if err != nil {
		t.Errorf("CreateFolder returned error: %v", err)
	}

	// Verify folder exists
	info, err := os.Stat(newFolder)
	if err != nil {
		t.Error("Folder should exist after creation")
	}
	if !info.IsDir() {
		t.Error("Created path should be a directory")
	}
}

func TestCreateFolder_AlreadyExists(t *testing.T) {
	svc := NewImageService()
	tmpDir, err := os.MkdirTemp("", "gallery_test")
	if err != nil {
		t.Fatalf("Failed to create temp dir: %v", err)
	}
	defer os.RemoveAll(tmpDir)

	err = svc.CreateFolder(tmpDir)
	if err == nil {
		t.Error("CreateFolder should error when folder already exists")
	}
}

func TestDeleteFolder_ValidDelete(t *testing.T) {
	svc := NewImageService()
	tmpDir, err := os.MkdirTemp("", "gallery_test")
	if err != nil {
		t.Fatalf("Failed to create temp dir: %v", err)
	}
	defer os.RemoveAll(tmpDir)

	testFolder := filepath.Join(tmpDir, "todelete")
	os.Mkdir(testFolder, 0755)

	err = svc.DeleteFolder(testFolder)
	if err != nil {
		t.Errorf("DeleteFolder returned error: %v", err)
	}

	// Verify folder is gone
	if _, err := os.Stat(testFolder); !os.IsNotExist(err) {
		t.Error("Folder should not exist after deletion")
	}
}