import React, { useState } from 'react';
import { Bookmark, Plus, Trash2, Search, Video, Clock } from 'lucide-react';

export default function BookmarkPanel({ 
  bookmarks, 
  currentTime, 
  onAddBookmark, 
  onDeleteBookmark, 
  onBookmarkClick 
}) {
  const [bookmarkName, setBookmarkName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const handleAdd = (e) => {
    e.preventDefault();
    onAddBookmark(bookmarkName);
    setBookmarkName('');
  };

  const filteredBookmarks = bookmarks.filter(b => 
    b.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Format time in seconds to MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="glass-panel" style={styles.panel}>
      <h3 style={styles.header}>
        <Bookmark size={20} color="var(--secondary)" />
        <span>Video Bookmarks</span>
      </h3>

      {/* Add bookmark form */}
      <form onSubmit={handleAdd} style={styles.form}>
        <div style={styles.timeIndicator}>
          <Clock size={16} />
          <span>Add bookmark at <strong>{formatTime(currentTime)}</strong></span>
        </div>
        <div style={styles.inputGroup}>
          <input
            type="text"
            placeholder="Bookmark title (optional)..."
            className="form-control"
            style={styles.input}
            value={bookmarkName}
            onChange={(e) => setBookmarkName(e.target.value)}
          />
          <button type="submit" className="btn-accent" style={styles.addBtn} title="Bookmark Current Time">
            <Plus size={20} />
          </button>
        </div>
      </form>

      {/* Bookmark search */}
      {bookmarks.length > 0 && (
        <div style={styles.searchWrapper}>
          <Search size={16} style={styles.searchIcon} />
          <input
            type="text"
            placeholder="Search bookmarks..."
            className="form-control"
            style={styles.searchInput}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      )}

      {/* Bookmark list */}
      <div style={styles.listContainer}>
        {filteredBookmarks.length === 0 ? (
          <div style={styles.emptyState}>
            <Bookmark size={36} style={styles.emptyIcon} />
            <p style={styles.emptyText}>
              {searchQuery ? 'No matching bookmarks' : 'No bookmarks saved yet.'}
            </p>
            <p style={styles.emptySub}>
              {searchQuery ? 'Try another keyword' : 'Create bookmarks to easily jump back to key sections.'}
            </p>
          </div>
        ) : (
          <div style={styles.list}>
            {filteredBookmarks.map((bookmark) => (
              <div key={bookmark.id} style={styles.item} className="bookmark-item">
                {/* Content block: Click to seek */}
                <div 
                  style={styles.itemContent} 
                  onClick={() => onBookmarkClick(bookmark.timestamp)}
                  title={`Jump to ${formatTime(bookmark.timestamp)}`}
                >
                  <span style={styles.badge}>{formatTime(bookmark.timestamp)}</span>
                  <span style={styles.name}>{bookmark.name}</span>
                </div>
                
                {/* Delete button */}
                <button 
                  style={styles.deleteBtn} 
                  onClick={() => onDeleteBookmark(bookmark.id)}
                  title="Delete bookmark"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  panel: {
    padding: '1.5rem',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    minHeight: '400px',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '1.25rem',
    fontSize: '1.2rem',
  },
  form: {
    marginBottom: '1.25rem',
    padding: '1rem',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: '8px',
    border: '1px solid var(--border)',
  },
  timeIndicator: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.85rem',
    color: 'var(--text-muted)',
    marginBottom: '0.75rem',
  },
  inputGroup: {
    display: 'flex',
    gap: '0.5rem',
  },
  input: {
    flex: 1,
    padding: '0.5rem 0.75rem',
    fontSize: '0.9rem',
    borderRadius: '6px',
  },
  addBtn: {
    padding: '0.5rem 1rem',
    borderRadius: '6px',
  },
  searchWrapper: {
    position: 'relative',
    marginBottom: '1rem',
  },
  searchIcon: {
    position: 'absolute',
    left: '10px',
    top: '50%',
    transform: 'translateY(-50%)',
    color: 'var(--text-dark)',
  },
  searchInput: {
    paddingLeft: '32px',
    paddingTop: '0.5rem',
    paddingBottom: '0.5rem',
    fontSize: '0.85rem',
    borderRadius: '6px',
  },
  listContainer: {
    flex: 1,
    overflowY: 'auto',
    maxHeight: '280px',
  },
  emptyState: {
    textAlign: 'center',
    padding: '2rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  emptyIcon: {
    color: 'var(--text-dark)',
    opacity: 0.5,
    marginBottom: '1rem',
  },
  emptyText: {
    fontSize: '0.9rem',
    fontWeight: '600',
    color: 'var(--text-muted)',
    marginBottom: '0.25rem',
  },
  emptySub: {
    fontSize: '0.75rem',
    color: 'var(--text-dark)',
    lineHeight: '1.4',
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  item: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0.65rem 0.85rem',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: '6px',
    border: '1px solid var(--border)',
    transition: 'all 0.2s',
  },
  itemContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flex: 1,
    cursor: 'pointer',
    overflow: 'hidden',
  },
  badge: {
    backgroundColor: 'var(--secondary-glow)',
    color: 'var(--secondary)',
    border: '1px solid rgba(236, 72, 153, 0.3)',
    padding: '2px 6px',
    borderRadius: '4px',
    fontSize: '0.75rem',
    fontWeight: '700',
  },
  name: {
    fontSize: '0.85rem',
    fontWeight: '500',
    color: 'var(--text-main)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  deleteBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-dark)',
    padding: '4px',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'color 0.2s, background-color 0.2s',
  },
};

// Add bookmark list item hover transitions
const bStyles = `
  .bookmark-item:hover {
    background-color: rgba(255, 255, 255, 0.06) !important;
    border-color: rgba(236, 72, 153, 0.3) !important;
  }
  .bookmark-item:hover .name {
    color: var(--secondary) !important;
  }
  .bookmark-item .delete-btn:hover {
    color: var(--error) !important;
    background-color: rgba(239, 68, 68, 0.1) !important;
  }
`;

if (typeof document !== 'undefined') {
  const styleEl = document.createElement('style');
  styleEl.textContent = bStyles;
  document.head.appendChild(styleEl);
}
