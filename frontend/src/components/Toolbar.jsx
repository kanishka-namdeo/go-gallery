function Toolbar({
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  showFavoritesOnly,
  onToggleFavorites,
  imageCount,
  totalImages
}) {
  return (
    <div className="toolbar">
      <input
        type="text"
        className="toolbar-search"
        placeholder="Search images..."
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        aria-label="Search images"
      />
      
      <select
        className="toolbar-sort"
        value={sortBy}
        onChange={(e) => onSortChange(e.target.value)}
        aria-label="Sort images by"
      >
        <option value="name">Name</option>
        <option value="date">Date Modified</option>
        <option value="size">Size</option>
      </select>
      
      <button
        className={`toolbar-favorites ${showFavoritesOnly ? 'active' : ''}`}
        onClick={onToggleFavorites}
        aria-label={showFavoritesOnly ? "Show all images" : "Show favorites only"}
        title={showFavoritesOnly ? 'Show all images' : 'Show favorites only'}
      >
        {showFavoritesOnly ? '★' : '☆'}
      </button>
      <span className="toolbar-count">
        {showFavoritesOnly ? `${imageCount} favorites` : `${imageCount} / ${totalImages} images`}
      </span>
    </div>
  );
}

export default Toolbar;