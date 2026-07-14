import { useState, useEffect, useRef } from 'react';
import { ListFolders, CreateFolder } from '../../wailsjs/go/main/App';
import { joinPaths, normalizePath } from '../utils/path';

function FolderBrowser({ onFolderSelect, currentPath, recentFolders }) {
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const listRef = useRef(null);
  const itemRefs = useRef([]);

  useEffect(() => {
    setLoading(true);
    setError(null);
    ListFolders(currentPath || '')
      .then((result) => {
        setFolders(result || []);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || 'Failed to load folders');
        setLoading(false);
      });
  }, [currentPath]);

  const pathSegments = currentPath ? currentPath.split(/[/\\]/).filter(Boolean) : [];
  const handleBreadcrumbClick = (index) => {
    const newPath = joinPaths(...pathSegments.slice(0, index + 1));
    onFolderSelect(newPath);
  };

  const handleFolderClick = (folder) => {
    const newPath = currentPath ? joinPaths(currentPath, folder.name) : folder.name;
    onFolderSelect(newPath);
  };

  const handleGoUp = () => {
    if (pathSegments.length > 0) {
      const parentPath = joinPaths(...pathSegments.slice(0, -1));
      onFolderSelect(parentPath);
    }
  };

  // Keyboard navigation for folder list
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!listRef.current?.contains(document.activeElement)) return;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setFocusedIndex(prev => Math.min(prev + 1, folders.length - 1));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setFocusedIndex(prev => Math.max(prev - 1, 0));
          break;
        case 'Enter':
        case ' ':
          e.preventDefault();
          if (focusedIndex >= 0 && focusedIndex < folders.length) {
            handleFolderClick(folders[focusedIndex]);
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [folders, focusedIndex]);

  // Focus management
  useEffect(() => {
    itemRefs.current[focusedIndex]?.focus();
  }, [focusedIndex]);

  return (
    <div className="folder-browser">
      <div className="breadcrumb">
        {pathSegments.length === 0 ? (
          <span className="breadcrumb-root">This PC</span>
        ) : (
          <>
            <button 
              className="breadcrumb-item breadcrumb-root" 
              onClick={() => onFolderSelect('')}
            >
              This PC
            </button>
            {pathSegments.map((segment, index) => (
              <span key={index} className="breadcrumb-segment">
                <span className="breadcrumb-separator">/</span>
                <button 
                  className="breadcrumb-item"
                  onClick={() => handleBreadcrumbClick(index)}
                >
                  {segment}
                </button>
              </span>
            ))}
          </>
        )}
      </div>
      
      {pathSegments.length > 0 && (
        <button className="folder-item folder-up" onClick={handleGoUp} aria-label="Go up to parent folder">
          <span className="folder-icon">📁</span>
          <span className="folder-name">..</span>
        </button>
      )}
      
      <button
        className="new-folder-button"
        onClick={() => {
          const name = prompt('Folder name:');
          if (name) {
            const newPath = currentPath ? joinPaths(currentPath, name) : name;
            CreateFolder(normalizePath(newPath))
              .then(() => {
                ListFolders(currentPath || '').then(setFolders).catch(err => setError(err.message));
              })
              .catch(err => alert(`Failed to create folder: ${err.message}`));
          }
        }}
      >
        + New Folder
      </button>

      {loading && <div className="loading">Loading...</div>}
      {error && <div className="error">{error}</div>}
      
      {pathSegments.length === 0 && recentFolders && recentFolders.length > 0 && (
        <div className="recent-folders" aria-label="Recent folders">
          <div className="recent-folders-header">Recent Folders</div>
          {recentFolders.map((folder, index) => {
            const parts = folder.split(/[/\\]/).filter(Boolean);
            const name = parts[parts.length - 1] || folder;
            const parent = parts.length > 1 ? parts[parts.length - 2] : '';
            const displayName = parent ? `${parent}/${name}` : name;
            return (
              <button 
                key={`recent-${index}`}
                className="folder-item folder-recent"
                onClick={() => onFolderSelect(folder)}
              >
                <span className="folder-icon">📁</span>
                <span className="folder-name">{displayName}</span>
                <span className="folder-path" title={folder}>{folder}</span>
              </button>
            );
          })}
        </div>
      )}
      <div className="folder-list" ref={listRef} role="listbox" aria-label="Folders">
        {folders.map((folder, index) => (
          <button 
            key={`${folder.name}-${index}`}
            className="folder-item"
            role="option"
            aria-label={`Open folder ${folder.name}`}
            tabIndex={index === focusedIndex ? 0 : -1}
            ref={el => itemRefs.current[index] = el}
            onClick={() => handleFolderClick(folder)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleFolderClick(folder);
              }
            }}
          >
            <span className="folder-icon">📁</span>
            <span className="folder-name">{folder.name}</span>
          </button>
        ))}
        {!loading && folders.length === 0 && !error && (
          <div className="empty-folder">No folders</div>
        )}
      </div>
    </div>
  );
}

export default FolderBrowser;