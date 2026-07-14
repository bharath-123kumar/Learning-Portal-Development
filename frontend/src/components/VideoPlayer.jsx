import React, { useRef, useState, useEffect } from 'react';
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Maximize, 
  Minimize, 
  Settings, 
  Bookmark, 
  Shield, 
  Lock, 
  RotateCcw, 
  Info 
} from 'lucide-react';

export default function VideoPlayer({ 
  video, 
  bookmarks = [], 
  onTimeUpdate, 
  onAddBookmark,
  user,
  playerRef // allow parent control (seeking)
}) {
  const localVideoRef = useRef(null);
  const videoRef = playerRef || localVideoRef;
  const containerRef = useRef(null);

  // Video State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);

  // Security / Screenshot Protection States
  const [isBlurred, setIsBlurred] = useState(false);
  const [watermarkPos, setWatermarkPos] = useState({ top: 20, left: 20 });
  const [showSecurityAlert, setShowSecurityAlert] = useState(false);
  const [securityAlertMsg, setSecurityAlertMsg] = useState('');

  // 1. Screenshot Protection: Only blur when document becomes hidden (tab switch / minimize / OS overlay)
  // We intentionally do NOT use window.blur because that fires on every click outside the video
  // (e.g., clicking the bookmark panel, speed menu, sign-in button — which would break usability).
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        setIsBlurred(true);
        if (videoRef.current && !videoRef.current.paused) {
          videoRef.current.pause();
          setIsPlaying(false);
        }
      } else {
        setIsBlurred(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [videoRef]);

  // 2. Dynamic Floating Watermark position shifter
  useEffect(() => {
    if (!user) return;
    
    const interval = setInterval(() => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        // Keep watermark within boundaries of the video container (approx 150px safety width/height margins)
        const maxX = Math.max(10, rect.width - 250);
        const maxY = Math.max(10, rect.height - 80);
        
        const randomX = Math.floor(Math.random() * maxX);
        const randomY = Math.floor(Math.random() * maxY);
        
        setWatermarkPos({ top: randomY, left: randomX });
      }
    }, 4000); // Shift every 4 seconds

    return () => clearInterval(interval);
  }, [user]);

  // 3. Print Screen Keyup / Copy / Keydown Interceptors
  useEffect(() => {
    const handleKeyDown = async (e) => {
      // 1. Block PrintScreen (and write to clipboard immediately to overwrite what printscreen copied)
      if (e.key === 'PrintScreen') {
        e.preventDefault();
        triggerSecurityAlert('PrintScreen attempt detected! Screen capturing is restricted.');
        try {
          await navigator.clipboard.writeText(' EduShield Learning Portal: Screen content is protected. Unauthorized copy blocked. ');
        } catch (err) {
          // Clipboard API might need focus or permission, suppress error
        }
      }

      // 2. Keyboard Media Controls (Space for play/pause, left/right arrows for seek)
      if (document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        if (e.key === ' ') {
          e.preventDefault();
          togglePlay();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          seekForward();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          seekBackward();
        } else if (e.key === 'm' || e.key === 'M') {
          e.preventDefault();
          toggleMute();
        } else if (e.key === 'f' || e.key === 'F') {
          e.preventDefault();
          toggleFullscreen();
        }
      }
    };

    const handleCopy = (e) => {
      e.preventDefault();
      triggerSecurityAlert('Copy operations are disabled on the Learning Portal.');
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyDown);
    window.addEventListener('copy', handleCopy);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyDown);
      window.removeEventListener('copy', handleCopy);
    };
  }, [isPlaying]);

  const triggerSecurityAlert = (msg) => {
    setSecurityAlertMsg(msg);
    setShowSecurityAlert(true);
    setTimeout(() => {
      setShowSecurityAlert(false);
    }, 4000);
  };

  // Video Actions
  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().then(() => {
        setIsPlaying(true);
      }).catch(err => console.log('Video play interrupted:', err));
    }
  };

  const seekForward = () => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = Math.min(videoRef.current.duration, videoRef.current.currentTime + 5);
  };

  const seekBackward = () => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 5);
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const time = videoRef.current.currentTime;
    setCurrentTime(time);
    if (onTimeUpdate) {
      onTimeUpdate(time, videoRef.current.duration);
    }
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    setDuration(videoRef.current.duration);
  };

  const handleVolumeChange = (e) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    setIsMuted(val === 0);
    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = val === 0;
    }
  };

  const toggleMute = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    if (videoRef.current) {
      videoRef.current.muted = nextMute;
      videoRef.current.volume = nextMute ? 0 : volume;
    }
  };

  const changeSpeed = (rate) => {
    setPlaybackRate(rate);
    setShowSpeedMenu(false);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch(err => {
        console.error('Fullscreen request failed:', err);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      });
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleTimelineClick = (e) => {
    if (!videoRef.current || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;
    const percentage = clickX / width;
    const seekTime = percentage * duration;
    videoRef.current.currentTime = seekTime;
    setCurrentTime(seekTime);
  };

  // Helper formatting MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Context Menu blocker
  const handleContextMenu = (e) => {
    e.preventDefault();
    triggerSecurityAlert('Direct media download and right-clicks are prohibited.');
  };

  return (
    <div 
      ref={containerRef}
      style={{
        ...styles.playerContainer,
        ...(isFullscreen ? styles.fullscreenContainer : {})
      }}
      onContextMenu={handleContextMenu}
      onMouseMove={() => {
        setShowControls(true);
        // Hide controls after 3 seconds of inactivity unless playback speed menu is open
        clearTimeout(window.controlsTimeout);
        if (!showSpeedMenu) {
          window.controlsTimeout = setTimeout(() => setShowControls(false), 3000);
        }
      }}
      onMouseLeave={() => setShowControls(false)}
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        src={video?.url}
        style={{
          ...styles.video,
          filter: isBlurred ? 'blur(20px) brightness(0.4)' : 'none'
        }}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onClick={togglePlay}
        playsInline
        disablePictureInPicture
        controlsList="nodownload nofullscreen noremoteplayback"
      />

      {/* 1. Visibility Loss Overlay */}
      {isBlurred && (
        <div style={styles.blurOverlay}>
          <Lock size={48} color="#ef4444" style={{ marginBottom: '1rem' }} />
          <h3 style={styles.blurTitle}>Content Locked</h3>
          <p style={styles.blurText}>EduShield is active. Focus lost or screen capturing program active.</p>
          <span style={styles.blurHint}>Click inside window to resume watching.</span>
        </div>
      )}

      {/* 2. Floating Watermark (only if user is logged in) */}
      {user && !isBlurred && (
        <div className="watermark-overlay">
          <div 
            className="watermark-text"
            style={{
              top: `${watermarkPos.top}px`,
              left: `${watermarkPos.left}px`,
            }}
          >
            🔒 Protected Content • {user.name} ({user.email}) • IP: 127.0.0.1
          </div>
        </div>
      )}

      {/* 3. Security Warning Popup */}
      {showSecurityAlert && (
        <div style={styles.securityAlert}>
          <Shield size={20} color="#ef4444" />
          <span>{securityAlertMsg}</span>
        </div>
      )}

      {/* 4. Custom Player Controls Overlay */}
      <div 
        style={{
          ...styles.controlsOverlay,
          opacity: showControls || isBlurred ? 1 : 0,
          pointerEvents: showControls ? 'auto' : 'none'
        }}
      >
        {/* Top bar (Video title / info) */}
        <div style={styles.topBar}>
          <span style={styles.videoTitle}>{video?.title || 'EduShield Video Player'}</span>
          <div style={styles.securityBadge}>
            <Shield size={14} color="#10b981" />
            <span>Active Protection</span>
          </div>
        </div>

        {/* Play/Pause Large Center Button (Visible only when paused, hidden when content locked) */}
        {!isPlaying && !isBlurred && (
          <button style={styles.centerPlayBtn} onClick={togglePlay} title="Play">
            <Play size={36} fill="#ffffff" color="#ffffff" style={{ marginLeft: '4px' }} />
          </button>
        )}

        {/* Bottom controls panel */}
        <div style={styles.bottomControls}>
          {/* Custom Timeline with Bookmark Pins */}
          <div style={styles.timelineContainer} onClick={handleTimelineClick}>
            <div style={styles.timelineTrack}>
              {/* Played progress */}
              <div 
                style={{
                  ...styles.timelineProgress,
                  width: `${duration ? (currentTime / duration) * 100 : 0}%`
                }}
              />
              
              {/* Playhead */}
              <div 
                style={{
                  ...styles.timelinePlayhead,
                  left: `${duration ? (currentTime / duration) * 100 : 0}%`
                }}
              />

              {/* Bookmark Pins */}
              {duration > 0 && bookmarks.map((b) => {
                const percent = (b.timestamp / duration) * 100;
                return (
                  <div
                    key={b.id}
                    className="timeline-pin"
                    style={{
                      ...styles.bookmarkPin,
                      left: `${percent}%`
                    }}
                    onClick={(e) => {
                      e.stopPropagation(); // prevent general seek
                      if (videoRef.current) {
                        videoRef.current.currentTime = b.timestamp;
                        setCurrentTime(b.timestamp);
                      }
                    }}
                    title={`${b.name} (${formatTime(b.timestamp)})`}
                  >
                    <Bookmark size={10} fill="var(--secondary)" color="var(--secondary)" />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Control buttons */}
          <div style={styles.controlsRow}>
            <div style={styles.controlsLeft}>
              <button style={styles.controlBtn} onClick={togglePlay} title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}>
                {isPlaying ? <Pause size={20} fill="#ffffff" /> : <Play size={20} fill="#ffffff" />}
              </button>
              
              <button style={styles.controlBtn} onClick={seekBackward} title="Rewind 5s (←)">
                <RotateCcw size={18} />
              </button>

              <div style={styles.volumeContainer}>
                <button style={styles.controlBtn} onClick={toggleMute} title="Mute (M)">
                  {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  style={styles.volumeSlider}
                  title="Volume"
                />
              </div>

              <span style={styles.timeLabel}>
                {formatTime(currentTime)} / {formatTime(duration || 0)}
              </span>
            </div>

            <div style={styles.controlsRight}>
              {/* Quick Bookmark Button - reads time directly from video element for accuracy */}
              {user && (
                <button 
                  className="btn-accent" 
                  style={styles.inlineBookmarkBtn}
                  onClick={() => {
                    // Pass the actual current video time directly from the DOM element
                    const t = videoRef.current ? videoRef.current.currentTime : currentTime;
                    onAddBookmark(t);
                  }}
                  title="Quick Bookmark at current time"
                >
                  <Bookmark size={16} fill="#ffffff" />
                  <span>Bookmark</span>
                </button>
              )}

              {/* Playback speed menu */}
              <div style={styles.speedMenuContainer}>
                <button 
                  style={styles.controlBtn} 
                  onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                  title="Playback Speed"
                >
                  <Settings size={18} />
                  <span style={styles.speedLabel}>{playbackRate}x</span>
                </button>
                {showSpeedMenu && (
                  <div style={styles.speedOptions}>
                    {[0.5, 1, 1.25, 1.5, 2].map((rate) => (
                      <button 
                        key={rate}
                        style={{
                          ...styles.speedOptionItem,
                          ...(playbackRate === rate ? styles.speedOptionItemActive : {})
                        }}
                        onClick={() => changeSpeed(rate)}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Fullscreen Button */}
              <button style={styles.controlBtn} onClick={toggleFullscreen} title="Fullscreen (F)">
                {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  playerContainer: {
    position: 'relative',
    width: '100%',
    aspectRatio: '16/9',
    backgroundColor: '#000000',
    borderRadius: '16px',
    overflow: 'hidden',
    boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
    border: '1px solid var(--border)',
  },
  fullscreenContainer: {
    borderRadius: 0,
    width: '100vw',
    height: '100vh',
    aspectRatio: 'auto',
  },
  video: {
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    display: 'block',
    userSelect: 'none',
  },
  blurOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    zIndex: 100,
    padding: '2rem',
    textAlign: 'center',
  },
  blurTitle: {
    fontSize: '1.5rem',
    color: '#ef4444',
    marginBottom: '0.5rem',
    fontFamily: 'var(--font-heading)',
  },
  blurText: {
    fontSize: '0.95rem',
    color: 'var(--text-muted)',
    marginBottom: '1rem',
    maxWidth: '450px',
  },
  blurHint: {
    fontSize: '0.8rem',
    color: 'var(--primary)',
    fontWeight: '600',
  },
  securityAlert: {
    position: 'absolute',
    top: '70px',
    left: '50%',
    transform: 'translateX(-50%)',
    backgroundColor: 'rgba(239, 68, 68, 0.95)',
    border: '1px solid rgba(255,255,255,0.2)',
    boxShadow: '0 8px 24px rgba(239, 68, 68, 0.3)',
    color: '#ffffff',
    padding: '0.65rem 1.25rem',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    fontSize: '0.85rem',
    fontWeight: '600',
    zIndex: 120,
    animation: 'pulse 1.5s infinite',
  },
  controlsOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'linear-gradient(to bottom, rgba(0,0,0,0.6) 0%, transparent 20%, transparent 80%, rgba(0,0,0,0.85) 100%)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    zIndex: 50,
    transition: 'opacity 0.25s ease',
  },
  topBar: {
    padding: '1.25rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  videoTitle: {
    color: '#ffffff',
    fontSize: '1rem',
    fontWeight: '600',
    fontFamily: 'var(--font-heading)',
    textShadow: '0 2px 4px rgba(0,0,0,0.6)',
  },
  securityBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    border: '1px solid rgba(16, 185, 129, 0.3)',
    color: '#10b981',
    padding: '4px 8px',
    borderRadius: '4px',
    fontSize: '0.75rem',
    fontWeight: '600',
  },
  centerPlayBtn: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: '68px',
    height: '68px',
    backgroundColor: 'rgba(99, 102, 241, 0.95)',
    boxShadow: '0 8px 24px var(--primary-glow)',
    border: 'none',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'transform 0.2s, background-color 0.2s',
  },
  bottomControls: {
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  timelineContainer: {
    height: '6px',
    width: '100%',
    cursor: 'pointer',
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  timelineTrack: {
    height: '100%',
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: '3px',
    position: 'relative',
  },
  timelineProgress: {
    height: '100%',
    backgroundColor: 'var(--primary)',
    borderRadius: '3px',
    position: 'absolute',
    top: 0,
    left: 0,
  },
  timelinePlayhead: {
    width: '12px',
    height: '12px',
    backgroundColor: '#ffffff',
    borderRadius: '50%',
    boxShadow: '0 2px 6px rgba(0,0,0,0.5)',
    position: 'absolute',
    top: '50%',
    transform: 'translate(-50%, -50%)',
  },
  bookmarkPin: {
    position: 'absolute',
    top: '50%',
    transform: 'translate(-50%, -50%)',
    cursor: 'pointer',
    zIndex: 10,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '16px',
    height: '16px',
  },
  controlsRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  controlsLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  controlBtn: {
    background: 'none',
    border: 'none',
    color: '#ffffff',
    padding: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.85,
    transition: 'opacity 0.2s, color 0.2s',
  },
  volumeContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  volumeSlider: {
    width: '60px',
    accentColor: 'var(--primary)',
    cursor: 'pointer',
  },
  timeLabel: {
    color: '#e2e8f0',
    fontSize: '0.8rem',
    fontWeight: '500',
    fontFamily: 'monospace',
  },
  controlsRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  inlineBookmarkBtn: {
    padding: '6px 12px',
    borderRadius: '6px',
    fontSize: '0.8rem',
    fontWeight: '600',
  },
  speedMenuContainer: {
    position: 'relative',
  },
  speedLabel: {
    fontSize: '0.8rem',
    fontWeight: '600',
    marginLeft: '4px',
  },
  speedOptions: {
    position: 'absolute',
    bottom: '100%',
    right: 0,
    marginBottom: '8px',
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    border: '1px solid var(--border)',
    borderRadius: '6px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    minWidth: '60px',
  },
  speedOptionItem: {
    background: 'none',
    border: 'none',
    color: '#ffffff',
    padding: '6px 12px',
    fontSize: '0.75rem',
    textAlign: 'center',
    cursor: 'pointer',
    width: '100%',
  },
  speedOptionItemActive: {
    backgroundColor: 'var(--primary)',
  },
};

// Add mouse hovering timeline expand effects & play button pulse in CSS style injector
const vpStyles = `
  .timeline-pin:hover {
    transform: translate(-50%, -50%) scale(1.4) !important;
    filter: drop-shadow(0 0 4px var(--secondary));
  }
  .timeline-container:hover .timeline-track {
    height: 8px !important;
  }
  .timeline-container:hover .timeline-playhead {
    width: 14px !important;
    height: 14px !important;
  }
  .control-btn:hover {
    opacity: 1 !important;
    color: var(--primary) !important;
  }
  .center-play-btn:hover {
    transform: translate(-50%, -50%) scale(1.1) !important;
    background-color: var(--primary-hover) !important;
  }
  @keyframes pulse {
    0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4); }
    70% { box-shadow: 0 0 0 10px rgba(239, 68, 68, 0); }
    100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
  }
`;

if (typeof document !== 'undefined') {
  const styleEl = document.createElement('style');
  styleEl.textContent = vpStyles;
  document.head.appendChild(styleEl);
}
