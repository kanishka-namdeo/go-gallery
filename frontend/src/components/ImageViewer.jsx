import { useState, useEffect, useCallback, useRef } from 'react';
import { GetImageBase64, GetImageMetadata } from '../../wailsjs/go/main/App';
import { WindowFullscreen, WindowUnfullscreen, WindowIsFullscreen, BrowserOpenURL, ClipboardSetText } from '../../wailsjs/runtime/runtime';

function ImageViewer({ image, images, onClose, onNavigate, isFavorite, onToggleFavorite }) {
  const [imageData, setImageData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [zoom, setZoom] = useState(1.0);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [metadata, setMetadata] = useState(null);
  const [showMetadata, setShowMetadata] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [slideshowSpeed, setSlideshowSpeed] = useState(3000);
  const slideshowIntervalRef = useRef(null);

  const currentIndex = images.findIndex(img => img.path === image?.path);

  useEffect(() => {
    if (!image) return;

    setLoading(true);
    setImageData(null);
    setLoadError(null);
    setZoom(1.0);
    setOffsetX(0);
    setOffsetY(0);
    setMetadata(null);

    GetImageBase64(image.path)
      .then((data) => {
        setImageData(data);
        setLoading(false);
      })
      .catch((err) => {
        setLoadError(err.message || 'Failed to load image');
        setLoading(false);
      });

    GetImageMetadata(image.path)
      .then((data) => {
        setMetadata(data);
      })
      .catch(() => {
        setMetadata(null);
      });
  }, [image]);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      setIsPlaying(false);
      onNavigate(images[currentIndex - 1]);
    }
  }, [currentIndex, images, onNavigate]);

  const handleNext = useCallback(() => {
    if (currentIndex < images.length - 1) {
      setIsPlaying(false);
      onNavigate(images[currentIndex + 1]);
    }
  }, [currentIndex, images, onNavigate]);

  const toggleFullscreen = async () => {
    if (isFullscreen) {
      await WindowUnfullscreen();
    } else {
      await WindowFullscreen();
    }
    const actualState = await WindowIsFullscreen();
    setIsFullscreen(actualState);
  };

  const handleKeyDown = useCallback((e) => {
    switch (e.key) {
      case 'ArrowLeft':
        handlePrev();
        break;
      case 'ArrowRight':
        handleNext();
        break;
      case 'Escape':
        setIsPlaying(false);
        onClose();
        break;
      case ' ':
        e.preventDefault();
        setIsPlaying((prev) => !prev);
        break;
      case 'm':
      case 'M':
        setShowMetadata((prev) => !prev);
        break;
      case 'F11':
        e.preventDefault();
        toggleFullscreen();
        break;
    }
  }, [handlePrev, handleNext, onClose, isFullscreen]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Slideshow effect
  useEffect(() => {
    if (isPlaying) {
      slideshowIntervalRef.current = setInterval(() => {
        const nextIndex = (currentIndex + 1) % images.length;
        onNavigate(images[nextIndex]);
      }, slideshowSpeed);
    }
    
    return () => {
      clearInterval(slideshowIntervalRef.current);
      slideshowIntervalRef.current = null;
    };
  }, [isPlaying, currentIndex, images, onNavigate, slideshowSpeed]);

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setZoom((prev) => Math.min(5.0, Math.max(0.5, prev + delta)));
  };

  const handleMouseDown = (e) => {
    if (zoom > 1) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - offsetX, y: e.clientY - offsetY });
    }
  };

  const handleMouseMove = (e) => {
    if (isDragging && zoom > 1) {
      setOffsetX(e.clientX - dragStart.x);
      setOffsetY(e.clientY - dragStart.y);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!image) return null;

  return (
    <div 
      className="image-viewer-overlay"
      role="dialog"
      aria-modal="true"
      onClick={handleBackdropClick}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <div className="image-viewer-header">
        <div className="header-left">
          <button 
            className="icon-button" 
            onClick={() => setIsPlaying((prev) => !prev)}
            title={isPlaying ? "Pause slideshow (Space)" : "Play slideshow (Space)"}
          >
            {isPlaying ? '⏸' : '▶'}
          </button>
          <button 
            className="icon-button slideshow-speed"
            onClick={() => setSlideshowSpeed((prev) => {
              const speeds = [5000, 3000, 1000];
              const idx = speeds.indexOf(prev);
              return speeds[(idx + 1) % speeds.length];
            })}
            title={`Slideshow speed: ${(slideshowSpeed/1000).toFixed(1)}s (click to change)`}
          >
            {slideshowSpeed / 1000}s
          </button>
          <button 
            className={`icon-button favorite-button ${isFavorite ? 'active' : ''}`}
            onClick={onToggleFavorite}
            title={isFavorite ? "Remove from favorites" : "Add to favorites"}
          >
            {isFavorite ? '★' : '☆'}
          </button>
          <button 
            className={`icon-button ${showMetadata ? 'active' : ''}`}
            onClick={() => setShowMetadata((prev) => !prev)}
            title="Toggle metadata (M)"
          >
            ℹ
          </button>
          <button 
            className="icon-button"
            onClick={async () => {
              try {
                await ClipboardSetText(image.path);
              } catch (err) {
                console.error('Failed to copy path:', err);
              }
            }}
            title="Copy image path to clipboard"
          >
            📋
          </button>
          <button 
            className="icon-button"
            onClick={() => BrowserOpenURL(`file://${image.path}`)}
            title="Open in default image viewer"
          >
            🔗
          </button>
          <button 
            className={`icon-button fullscreen-button ${isFullscreen ? 'active' : ''}`}
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit fullscreen (F11)" : "Enter fullscreen (F11)"}
          >
            {isFullscreen ? '⊡' : '⛶'}
          </button>
        </div>
        <span className="image-title">{image.name}</span>
        <span className="image-counter">{currentIndex + 1} / {images.length}</span>
        <button className="close-button" onClick={() => { setIsPlaying(false); onClose(); }} aria-label="Close viewer">×</button>
      </div>
      
      {loadError && (
        <div className="image-error">
          <span className="error-icon-large">⚠</span>
          <span className="error-message">{loadError}</span>
          <button className="retry-button" onClick={() => {
            setLoading(true);
            setLoadError(null);
            GetImageBase64(image.path)
              .then((data) => { setImageData(data); setLoading(false); })
              .catch((err) => { setLoadError(err.message || 'Failed to load image'); setLoading(false); });
          }}>
            Retry
          </button>
        </div>
      )}

      {loading && !loadError && (
        <div className="image-loading">
          <div className="spinner"></div>
          <span>Loading image...</span>
        </div>
      )}
      
      {imageData && (
        <div 
          className="image-container"
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          style={{ cursor: zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default' }}
        >
          <img 
            src={imageData} 
            alt={image.name}
            style={{
              transform: `scale(${zoom}) translate(${offsetX / zoom}px, ${offsetY / zoom}px)`,
              transition: isDragging ? 'none' : 'transform 0.1s ease-out'
            }}
            draggable={false}
          />
        </div>
      )}
      
      <div className="zoom-controls">
        <span className="zoom-level">{Math.round(zoom * 100)}%</span>
      </div>
      
      {showMetadata && metadata && (
        <div className="metadata-panel" role="region" aria-label="Image metadata">
          <div className="metadata-header">
            <h3>Image Details</h3>
            <button className="metadata-close" onClick={() => setShowMetadata(false)}>×</button>
          </div>
          <div className="metadata-section">
            <h4>File Info</h4>
            <div className="metadata-row">
              <span className="metadata-label">Dimensions</span>
              <span className="metadata-value">{metadata.width} × {metadata.height}</span>
            </div>
            <div className="metadata-row">
              <span className="metadata-label">Format</span>
              <span className="metadata-value">{metadata.format?.toUpperCase()}</span>
            </div>
            <div className="metadata-row">
              <span className="metadata-label">File Size</span>
              <span className="metadata-value">{(metadata.size / 1024).toFixed(1)} KB</span>
            </div>
            <div className="metadata-row">
              <span className="metadata-label">Modified</span>
              <span className="metadata-value">{new Date(metadata.modTime).toLocaleString()}</span>
            </div>
          </div>
        </div>
      )}
      
      {currentIndex > 0 && (
        <button 
          className="nav-button nav-prev"
          onClick={handlePrev}
          aria-label="Previous image"
        >
          ‹
        </button>
      )}
      
      {currentIndex < images.length - 1 && (
        <button 
          className="nav-button nav-next"
          onClick={handleNext}
          aria-label="Next image"
        >
          ›
        </button>
      )}
    </div>
  );
}

export default ImageViewer;