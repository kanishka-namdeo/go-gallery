package services

import (
	"bytes"
	"encoding/base64"
	"fmt"
	"image"
	"image/color"
	"image/gif"
	"image/jpeg"
	"image/png"
	"os"
	"strings"
	"sync"

	"golang.org/x/image/bmp"
	"golang.org/x/image/draw"
	"golang.org/x/image/webp"
)

const maxCacheSize = 500

// ThumbnailService provides thumbnail generation with caching
type ThumbnailService struct {
	cache     map[string]string
	cacheLock sync.RWMutex
}

// NewThumbnailService creates a new ThumbnailService
func NewThumbnailService() *ThumbnailService {
	return &ThumbnailService{
		cache: make(map[string]string),
	}
}

// GenerateThumbnail creates a thumbnail for the given image at the specified size
// Returns a base64 data URI string
func (s *ThumbnailService) GenerateThumbnail(imagePath string, size int) (string, error) {
	if imagePath == "" {
		return "", fmt.Errorf("image path is empty")
	}
	if size <= 0 {
		return "", fmt.Errorf("invalid thumbnail size: %d", size)
	}

	// Create cache key from path and size
	cacheKey := s.getCacheKey(imagePath, size)

	// Check cache first
	s.cacheLock.RLock()
	if cached, ok := s.cache[cacheKey]; ok {
		s.cacheLock.RUnlock()
		return cached, nil
	}
	s.cacheLock.RUnlock()

	// Generate thumbnail
	file, err := os.Open(imagePath)
	if err != nil {
		return "", fmt.Errorf("cannot open image: %w", err)
	}
	defer file.Close()

	var img image.Image
	ext := strings.ToLower(imagePath[len(imagePath)-4:])
	if len(imagePath) >= 5 && strings.ToLower(imagePath[len(imagePath)-5:]) == ".webp" {
		ext = ".webp"
	} else if strings.ToLower(imagePath[len(imagePath)-5:]) == ".jpeg" {
		ext = ".jpeg"
	}

	switch ext {
	case ".webp":
		img, err = webp.Decode(file)
	case ".bmp":
		img, err = bmp.Decode(file)
	case ".gif":
		img, err = gif.Decode(file)
	default:
		img, _, err = image.Decode(file)
	}

	if err != nil {
		return "", fmt.Errorf("cannot decode image: %w", err)
	}

	// Resize the image
	thumbnail := s.resizeImage(img, size)

	// Encode to appropriate format based on original
	var buf bytes.Buffer
	mimeType := ""
	switch ext {
	case ".png":
		png.Encode(&buf, thumbnail)
		mimeType = "image/png"
	case ".gif":
		// GIF thumbnails are saved as PNG for simplicity
		png.Encode(&buf, thumbnail)
		mimeType = "image/png"
	case ".webp":
		// WebP thumbnails are saved as PNG
		png.Encode(&buf, thumbnail)
		mimeType = "image/png"
	default:
		// Default to JPEG for JPEG and BMP
		jpeg.Encode(&buf, thumbnail, &jpeg.Options{Quality: 85})
		mimeType = "image/jpeg"
	}

	// Create base64 data URI
	base64Data := base64.StdEncoding.EncodeToString(buf.Bytes())
	dataURI := "data:" + mimeType + ";base64," + base64Data

	// Store in cache
	s.cacheLock.Lock()
	// Check if cache is full, if so clear it (simple LRU would be better but this is simpler)
	if len(s.cache) >= maxCacheSize {
		s.cache = make(map[string]string)
	}
	s.cache[cacheKey] = dataURI
	s.cacheLock.Unlock()

	return dataURI, nil
}
// resizeImage resizes an image to fit within the given size while maintaining aspect ratio
func (s *ThumbnailService) resizeImage(img image.Image, maxSize int) *image.RGBA {
	bounds := img.Bounds()
	srcWidth := bounds.Dx()
	srcHeight := bounds.Dy()

	// Calculate new dimensions maintaining aspect ratio
	var newWidth, newHeight int
	if srcWidth > srcHeight {
		newWidth = maxSize
		newHeight = (srcHeight * maxSize) / srcWidth
	} else {
		newHeight = maxSize
		newWidth = (srcWidth * maxSize) / srcHeight
	}

	// Ensure minimum size of 1
	if newWidth < 1 {
		newWidth = 1
	}
	if newHeight < 1 {
		newHeight = 1
	}

	// Create new RGBA image
	dst := image.NewRGBA(image.Rect(0, 0, newWidth, newHeight))

	// Use bilinear interpolation for high-quality resizing
	draw.BiLinear.Scale(dst, dst.Bounds(), img, bounds, draw.Over, nil)

	return dst
}

// getCacheKey generates a cache key from the image path and size
func (s *ThumbnailService) getCacheKey(imagePath string, size int) string {
	return fmt.Sprintf("%s:%d", imagePath, size)
}

// ClearCache clears the thumbnail cache
func (s *ThumbnailService) ClearCache() {
	s.cacheLock.Lock()
	s.cache = make(map[string]string)
	s.cacheLock.Unlock()
}

// Helper to get NRGBA or RGBA as RGBA
func toRGBA(img image.Image) *image.RGBA {
	if rgba, ok := img.(*image.RGBA); ok {
		return rgba
	}
	bounds := img.Bounds()
	rgba := image.NewRGBA(bounds)
	for y := bounds.Min.Y; y < bounds.Max.Y; y++ {
		for x := bounds.Min.X; x < bounds.Max.X; x++ {
			rgba.Set(x, y, color.RGBAModel.Convert(img.At(x, y)))
		}
	}
	return rgba
}