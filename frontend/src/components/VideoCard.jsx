import React from 'react';
import { Play } from 'lucide-react';

export default function VideoCard({ video, onSelect, isActive }) {
  const { title, description, thumbnail, duration, category, progress } = video;

  return (
    <div 
      className={`glass-card ${isActive ? 'active-card' : ''}`} 
      style={{
        ...styles.card,
        ...(isActive ? styles.activeCardBorder : {})
      }}
      onClick={() => onSelect(video)}
    >
      {/* Thumbnail with overlay duration */}
      <div style={styles.thumbnailWrapper}>
        <img src={thumbnail} alt={title} style={styles.image} />
        
        {/* Play hover overlay */}
        <div className="play-overlay" style={styles.playOverlay}>
          <div style={styles.playIconBg}>
            <Play size={20} fill="#ffffff" color="#ffffff" style={{ marginLeft: '2px' }} />
          </div>
        </div>

        {/* Category tag */}
        <span style={styles.categoryTag}>{category}</span>

        {/* Duration badge */}
        <span style={styles.durationBadge}>
          {Math.floor(duration / 60).toString().padStart(2, '0')}:{(duration % 60).toString().padStart(2, '0')}
        </span>
      </div>

      {/* Progress Bar (if watched) */}
      {progress && progress.percent > 0 && (
        <div style={styles.progressBarBg} title={`Progress: ${progress.percent}%`}>
          <div 
            style={{ 
              ...styles.progressBarFill, 
              width: `${progress.percent}%`,
              backgroundColor: progress.percent >= 90 ? 'var(--success)' : 'var(--primary)'
            }} 
          />
        </div>
      )}

      {/* Content */}
      <div style={styles.content}>
        <h4 style={styles.title}>{title}</h4>
        <p style={styles.description}>{description}</p>
        
        {/* Resume watch indicator */}
        {progress && progress.percent < 100 && (
          <span style={styles.resumeText}>
            Resume watching from {Math.floor(progress.timestamp / 60).toString().padStart(2, '0')}:{(Math.floor(progress.timestamp) % 60).toString().padStart(2, '0')}
          </span>
        )}
      </div>
    </div>
  );
}

const styles = {
  card: {
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    cursor: 'pointer',
    position: 'relative',
  },
  activeCardBorder: {
    borderColor: 'var(--primary)',
    boxShadow: '0 0 15px var(--primary-glow)',
  },
  thumbnailWrapper: {
    position: 'relative',
    width: '100%',
    aspectRatio: '16/9',
    backgroundColor: '#000',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    transition: 'transform 0.5s ease',
  },
  playOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(7, 10, 19, 0.4)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0,
    transition: 'opacity 0.2s ease',
  },
  playIconBg: {
    backgroundColor: 'var(--primary)',
    width: '46px',
    height: '46px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 14px var(--primary-glow)',
    transform: 'scale(0.8)',
    transition: 'transform 0.2s ease',
  },
  categoryTag: {
    position: 'absolute',
    top: '12px',
    left: '12px',
    backgroundColor: 'rgba(7, 10, 19, 0.75)',
    backdropFilter: 'blur(4px)',
    border: '1px solid var(--border)',
    color: '#ffffff',
    fontSize: '0.75rem',
    fontWeight: '600',
    padding: '4px 8px',
    borderRadius: '4px',
  },
  durationBadge: {
    position: 'absolute',
    bottom: '12px',
    right: '12px',
    backgroundColor: 'rgba(7, 10, 19, 0.8)',
    color: '#ffffff',
    fontSize: '0.75rem',
    fontWeight: '600',
    padding: '3px 6px',
    borderRadius: '4px',
  },
  progressBarBg: {
    height: '4px',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    width: '100%',
    position: 'relative',
  },
  progressBarFill: {
    height: '100%',
    transition: 'width 0.3s ease',
  },
  content: {
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
  },
  title: {
    fontSize: '1rem',
    lineHeight: '1.3',
    marginBottom: '0.5rem',
  },
  description: {
    fontSize: '0.85rem',
    color: 'var(--text-muted)',
    display: '-webkit-box',
    WebkitLineClamp: '2',
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    marginBottom: '1rem',
  },
  resumeText: {
    fontSize: '0.75rem',
    color: 'var(--primary)',
    fontWeight: '600',
    marginTop: 'auto',
  },
};

// Add raw css styles for hover effects in React
const stylesInject = `
  .glass-card:hover .play-overlay {
    opacity: 1 !important;
  }
  .glass-card:hover .play-overlay div {
    transform: scale(1) !important;
  }
  .glass-card:hover img {
    transform: scale(1.05);
  }
`;

if (typeof document !== 'undefined') {
  const styleEl = document.createElement('style');
  styleEl.textContent = stylesInject;
  document.head.appendChild(styleEl);
}
