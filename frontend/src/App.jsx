import { useState, useEffect, useMemo } from 'react';
import { ListImages } from '../wailsjs/go/main/App';
import FolderBrowser from './components/FolderBrowser';
import ThumbnailGrid from './components/ThumbnailGrid';
import ImageViewer from './components/ImageViewer';
import Toolbar from './components/Toolbar';
import { normalizePath } from './utils/path';
import './App.css';

const FAVORITES_KEY = 'gallery_app_favorites';
const RECENT_FOLDERS_KEY = 'gallery_app_recent_folders';
const SEARCH_QUERY_KEY = 'gallery_app_search_query';
const SORT_BY_KEY = 'gallery_app_sort_by';
const SHOW_FAVORITES_KEY = 'gallery_app_show_favorites';
const MAX_RECENT_FOLDERS = 5;

function loadFavorites() {
  try {
    const stored = localStorage.getItem(FAVORITES_KEY);
    return stored ? new Set(JSON.parse(stored)) : new Set();
  } catch {
    return new Set();
  }
}

function saveFavorites(favorites) {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites]));
  } catch {
    // ignore
  }
}

function loadRecentFolders() {
  try {
    const stored = localStorage.getItem(RECENT_FOLDERS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveRecentFolders(folders) {
  try {
    localStorage.setItem(RECENT_FOLDERS_KEY, JSON.stringify(folders));
  } catch {
    // ignore
  }
}

function loadSearchQuery() {
  try {
    return localStorage.getItem(SEARCH_QUERY_KEY) || '';
  } catch {
    return '';
  }
}

function saveSearchQuery(query) {
  try {
    localStorage.setItem(SEARCH_QUERY_KEY, query);
  } catch {
    // ignore
  }
}

function loadSortBy() {
  try {
    const saved = localStorage.getItem(SORT_BY_KEY);
    return ['name', 'date', 'size'].includes(saved) ? saved : 'name';
  } catch {
    return 'name';
  }
}

function saveSortBy(sort) {
  try {
    localStorage.setItem(SORT_BY_KEY, sort);
  } catch {
    // ignore
  }
}

function loadShowFavoritesOnly() {
  try {
    return localStorage.getItem(SHOW_FAVORITES_KEY) === 'true';
  } catch {
    return false;
  }
}

function saveShowFavoritesOnly(show) {
  try {
    localStorage.setItem(SHOW_FAVORITES_KEY, String(show));
  } catch {
    // ignore
  }
}

function App() {
  const [currentFolder, setCurrentFolder] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [images, setImages] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [searchQuery, setSearchQuery] = useState(loadSearchQuery);
  const [sortBy, setSortBy] = useState(loadSortBy);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(loadShowFavoritesOnly);
  const [favorites, setFavorites] = useState(loadFavorites);
  const [recentFolders, setRecentFolders] = useState(loadRecentFolders);

  useEffect(() => {
    saveFavorites(favorites);
  }, [favorites]);
  useEffect(() => {
    saveSearchQuery(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    saveSortBy(sortBy);
  }, [sortBy]);

  useEffect(() => {
    saveShowFavoritesOnly(showFavoritesOnly);
  }, [showFavoritesOnly]);

  const filteredImages = useMemo(() => {
    let result = images;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(img => img.name.toLowerCase().includes(query));
    }

    if (showFavoritesOnly) {
      result = result.filter(img => favorites.has(img.path));
    }

    result = [...result].sort((a, b) => {
      switch (sortBy) {
        case 'date':
          return new Date(b.modTime) - new Date(a.modTime);
        case 'size':
          return b.size - a.size;
        case 'name':
        default:
          return a.name.localeCompare(b.name);
      }
    });

    return result;
  }, [images, searchQuery, sortBy, showFavoritesOnly, favorites]);

  useEffect(() => {
    if (!currentFolder) {
      setImages([]);
      setLoadError(null);
      return;
    }
    ListImages(currentFolder)
      .then((result) => {
        setImages(result || []);
        setLoadError(null);
      })
      .catch((err) => {
        if (err.message?.includes('cannot access')) {
          setLoadError(`Folder no longer accessible: ${currentFolder}`);
          setImages([]);
          setTimeout(() => {
            setCurrentFolder('');
            setLoadError(null);
          }, 3000);
        } else {
          setImages([]);
          setLoadError(err.message || 'Failed to load images');
        }
      });
  }, [currentFolder]);

  const refreshImages = () => {
    if (!currentFolder) return;
    ListImages(currentFolder)
      .then((result) => {
        setImages(result || []);
      })
      .catch((err) => {
        console.error('Failed to refresh images:', err);
      });
  };
  const handleFolderSelect = (path) => {
    const normalizedPath = normalizePath(path);
    if (normalizedPath) {
      setRecentFolders((prev) => {
        const filtered = prev.filter((p) => p !== normalizedPath);
        const updated = [normalizedPath, ...filtered].slice(0, MAX_RECENT_FOLDERS);
        saveRecentFolders(updated);
        return updated;
      });
    }
    setCurrentFolder(normalizedPath);
    setSelectedImage(null);
    setSearchQuery('');
  };

  const handleImageSelect = (image) => {
    setSelectedImage(image);
  };

  const handleImageNavigate = (image) => {
    setSelectedImage(image);
  };

  const handleViewerClose = () => {
    setSelectedImage(null);
  };

  const handleToggleFavorite = (path) => {
    setFavorites(prev => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  };

  return (
    <div id="App">
      <aside className="sidebar">
        <FolderBrowser 
          onFolderSelect={handleFolderSelect}
          currentPath={currentFolder}
          recentFolders={recentFolders}
        />
      </aside>
      
      <main className="main-content">
        <Toolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortBy={sortBy}
          onSortChange={setSortBy}
          showFavoritesOnly={showFavoritesOnly}
          onToggleFavorites={() => setShowFavoritesOnly(!showFavoritesOnly)}
          imageCount={filteredImages.length}
          totalImages={images.length}
        />
        {!selectedImage && (
          <ThumbnailGrid 
            images={filteredImages}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            onImageSelect={handleImageSelect}
            onRefresh={refreshImages}
          />
        )}
      </main>
      
      {selectedImage && (
        <ImageViewer 
          image={selectedImage}
          images={filteredImages}
          isFavorite={favorites.has(selectedImage.path)}
          onToggleFavorite={() => handleToggleFavorite(selectedImage.path)}
          onClose={handleViewerClose}
          onNavigate={handleImageNavigate}
        />
      )}
    </div>
  );
}

export default App;
