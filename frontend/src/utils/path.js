/**
 * Path normalization utilities for cross-platform compatibility.
 * All paths in the frontend use forward slashes; the backend
 * converts to/from OS-native separators at the boundary.
 */

/**
 * Normalize a path to use forward slashes.
 * Works on both Windows and Unix paths.
 * @param {string} path
 * @returns {string}
 */
export function normalizePath(path) {
  if (!path) return '';
  return path.replace(/[\\/]/g, '/');
}

/**
 * Join path segments with forward slashes.
 * Filters out empty segments. Preserves Windows drive letters
 * (e.g., joinPaths('C:', 'Users') => 'C:/Users').
 * @param {...string} segments
 * @returns {string}
 */
export function joinPaths(...segments) {
  const filtered = segments.filter((s) => s != null && s !== '');
  if (filtered.length === 0) return '';
  if (filtered.length === 1) return normalizePath(filtered[0]);

  // Join with forward slashes, then normalize
  const joined = filtered.join('/');
  return normalizePath(joined);
}
