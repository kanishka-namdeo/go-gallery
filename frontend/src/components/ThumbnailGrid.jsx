import { useState, useEffect, useRef, useCallback } from 'react';
import { GetThumbnail, DeleteImage, RenameImage } from '../../wailsjs/go/main/App';
import { ClipboardSetText } from '../../wailsjs/runtime/runtime';

function ThumbnailGrid({ images, favorites, onToggleFavorite, onImageSelect, error, onRefresh }) {
  const [thumbnails, setThumbnails] = useState({});
  const [errors, setErrors] = useState({});
  const [contextMenu, setContextMenu] = useState(null);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const gridRef = useRef(null);
  const observerRef = useRef(null);
  const loadedRef = useRef(new Set());
  const itemRefs = useRef([]);

  // Individual thumbnail loader
  const loadThumbnail = useCallback((imagePath) => {
    // Skip if already loaded or failed
    if (loadedRef.current.has(imagePath)) return;
    
    GetThumbnail(imagePath, 200)
      .then((data) => {
        loadedRef.current.add(imagePath);
        setThumbnails((prev) => ({ ...prev, [imagePath]: data }));
      })
      .catch((err) => {
        loadedRef.current.add(imagePath); // Prevent retry loops
        setErrors((prev) => ({ ...prev, [imagePath]: err.message || 'Failed' }));
      });
  }, []);

  // Set up IntersectionObserver for lazy loading
  useEffect(() => {
    if (!gridRef.current || !images || images.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const imgPath = entry.target.dataset.imagePath;
            if (imgPath && !loadedRef.current.has(imgPath)) {
              loadThumbnail(imgPath);
            }
            observer.unobserve(entry.target);
          }
        });
      },
      { root: gridRef.current, rootMargin: '200px' }
    );

    observerRef.current = observer;

    // Observe all image items
    gridRef.current.querySelectorAll('.thumbnail-item').forEach((el) => {
      observer.observe(el);
    });

    return () => observer.disconnect();
  }, [images, loadThumbnail]);

  // Reset state when images change
  useEffect(() => {
    setThumbnails({});
    setErrors({});
    loadedRef.current.clear();
  }, [images]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!gridRef.current?.contains(document.activeElement)) return;

      switch (e.key) {
        case 'ArrowRight':
          e.preventDefault();
          setFocusedIndex(prev => Math.min(prev + 1, images.length - 1));
          break;
        case 'ArrowLeft':
          e.preventDefault();
          setFocusedIndex(prev => Math.max(prev - 1, 0));
          break;
        case 'Enter':
        case ' ':
          e.preventDefault();
          if (focusedIndex >= 0 && focusedIndex < images.length) {
            onImageSelect(images[focusedIndex]);
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [images, focusedIndex, onImageSelect]);

  // Focus management
  useEffect(() => {
    itemRefs.current[focusedIndex]?.focus();
  }, [focusedIndex]);

  if (error) {
    return <div className="thumbnail-grid-error">{error}</div>;
  }

  if (!images || images.length === 0) {
    return <div className="thumbnail-grid-empty">No images to display</div>;
  }

  const handleFavoriteClick = (e, imagePath) => {
    e.stopPropagation();
    if (onToggleFavorite) {
      onToggleFavorite(imagePath);
    }
  };

  return (
    <div ref={gridRef} className="thumbnail-grid" role="grid" aria-label="Image thumbnails">
      {images.map((image, index) => (
        <div 
          key={`${image.path}-${index}`}
          className="thumbnail-item"
          data-image-path={image.path}
          role="button"
          aria-label={`Select ${image.name}`}
          tabIndex={index === focusedIndex ? 0 : -1}
          ref={el => itemRefs.current[index] = el}
          onClick={() => onImageSelect(image)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onImageSelect(image);
            }
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setContextMenu({ x: e.clientX, y: e.clientY, imagePath: image.path, imageName: image.name });
          }}
        >
          <div className="thumbnail-preview">
            {errors[image.path] ? (
              <div className="thumbnail-error" title={errors[image.path]}>
                <span className="error-icon">⚠</span>
                <button
                  className="retry-button"
                  onClick={(e) => {
                    e.stopPropagation();
                    loadedRef.current.delete(image.path);
                    setErrors(prev => {
                      const next = { ...prev };
                      delete next[image.path];
                      return next;
                    });
                    loadThumbnail(image.path);
                  }}
                  aria-label={`Retry loading ${image.name}`}
                >
                  ↻
                </button>
              </div>
            ) : thumbnails[image.path] ? (
              <img src={thumbnails[image.path]} alt={image.name} />
            ) : (
              <div className="thumbnail-loading">
                <div className="spinner-small"></div>
              </div>
            )}
            <button 
              className={`thumbnail-favorite ${favorites && favorites.has(image.path) ? 'active' : ''}`}
              onClick={(e) => handleFavoriteClick(e, image.path)}
              aria-label={favorites && favorites.has(image.path) ? "Remove from favorites" : "Add to favorites"}
              title={favorites && favorites.has(image.path) ? "Remove from favorites" : "Add to favorites"}
            >
              {favorites && favorites.has(image.path) ? '★' : '☆'}
            </button>
          </div>
          <div className="thumbnail-name">{image.name}</div>
        </div>
      ))}
      {contextMenu && (
        <div
          className="context-menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={() => setContextMenu(null)}
        >
          <button onClick={(e) => {
            e.stopPropagation();
            const newName = prompt('Rename to:', contextMenu.imageName);
            if (newName && newName !== contextMenu.imageName) {
              const lastSlash = contextMenu.imagePath.lastIndexOf('/');
              const dir = lastSlash >= 0 ? contextMenu.imagePath.substring(0, lastSlash) : '';
              const newPath = dir ? `${dir}/${newName}` : newName;
              RenameImage(contextMenu.imagePath, newPath)
                .then(() => {
                  setContextMenu(null);
                  if (onRefresh) onRefresh();
                })
                .catch(err => alert(`Failed to rename: ${err.message}`));
            }
          }}>Rename</button>
          <button onClick={(e) => {
            e.stopPropagation();
            if (confirm(`Delete "${contextMenu.imageName}"? This cannot be undone.`)) {
              DeleteImage(contextMenu.imagePath)
                .then(() => {
                  setContextMenu(null);
                  if (onRefresh) onRefresh();
                })
                .catch(err => alert(`Failed to delete: ${err.message}`));
            }
          }}>Delete</button>
          <button onClick={(e) => {
            e.stopPropagation();
            ClipboardSetText(contextMenu.imagePath)
              .then(() => setContextMenu(null))
              .catch(err => console.error('Failed to copy:', err));
          }}>Copy path</button>
        </div>
      )}
    </div>
  );
}

export default ThumbnailGrid;
