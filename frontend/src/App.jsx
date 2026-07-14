import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar';
import VideoPlayer from './components/VideoPlayer';
import BookmarkPanel from './components/BookmarkPanel';
import VideoCard from './components/VideoCard';
import AuthModal from './components/AuthModal';
import { 
  ShieldAlert, 
  Bookmark, 
  User, 
  Play, 
  ExternalLink, 
  Activity, 
  BookOpen, 
  Info,
  Clock,
  Sparkles,
  Lock,
  Shield,
  CheckCircle,
  Eye,
  EyeOff,
  Fingerprint,
  Layers
} from 'lucide-react';

export default function App() {
  // Global App States
  const [theme, setTheme] = useState('dark');
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [user, setUser] = useState(null);
  const [token, setToken] = useState('');
  
  // Data States
  const [videos, setVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [bookmarks, setBookmarks] = useState([]);
  const [allBookmarks, setAllBookmarks] = useState([]); // for "My Bookmarks" tab
  const [currentTime, setCurrentTime] = useState(0);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  // Refs
  const videoPlayerRef = useRef(null);
  const progressSaveTimeout = useRef(null);

  // Initialize Auth & Theme
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    const savedTheme = localStorage.getItem('theme') || 'dark';
    
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);

    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
  }, []);

  // Fetch Course Catalog
  const fetchVideos = async (authToken = token) => {
    try {
      const headers = {};
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }
      const res = await fetch('/api/videos', { headers });
      if (res.ok) {
        const data = await res.json();
        setVideos(data);
        
        // Update active video progress reference if already selected
        if (selectedVideo) {
          const updatedSelected = data.find(v => v.id === selectedVideo.id);
          if (updatedSelected) {
            setSelectedVideo(updatedSelected);
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch videos:', err);
    }
  };

  // Fetch Bookmarks for Selected Video
  const fetchBookmarks = async (videoId, authToken = token) => {
    if (!authToken || !videoId) return;
    try {
      const res = await fetch(`/api/bookmarks?videoId=${videoId}`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setBookmarks(data);
      }
    } catch (err) {
      console.error('Failed to fetch bookmarks:', err);
    }
  };

  // Fetch All Bookmarks for global "My Bookmarks" tab
  const fetchAllBookmarks = async (authToken = token) => {
    if (!authToken) return;
    try {
      // For convenience, we fetch bookmarks for each video in parallel or request from backend
      // Since our Express endpoint only fetches by videoId, we can scan all videoIds
      const promises = videos.map(async (v) => {
        const res = await fetch(`/api/bookmarks?videoId=${v.id}`, {
          headers: { 'Authorization': `Bearer ${authToken}` }
        });
        if (res.ok) {
          const list = await res.json();
          return list.map(item => ({ ...item, videoTitle: v.title }));
        }
        return [];
      });

      const results = await Promise.all(promises);
      const combined = results.flat().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setAllBookmarks(combined);
    } catch (err) {
      console.error('Failed to fetch all bookmarks:', err);
    }
  };

  // Refetch videos when authentication state changes
  useEffect(() => {
    fetchVideos();
    if (token) {
      fetchAllBookmarks();
    } else {
      setBookmarks([]);
      setAllBookmarks([]);
    }
  }, [token, videos.length]);

  // Refetch bookmarks when selected video changes
  useEffect(() => {
    if (selectedVideo) {
      fetchBookmarks(selectedVideo.id);
      setCurrentTime(0);
      
      // Auto Resume Watch Progress (Continue Watching)
      setTimeout(() => {
        if (selectedVideo.progress && videoPlayerRef.current) {
          const resumeTime = selectedVideo.progress.timestamp;
          if (resumeTime > 0.5 && resumeTime < selectedVideo.duration - 0.5) {
            videoPlayerRef.current.currentTime = resumeTime;
            addToast(`Resumed playback from ${formatTime(resumeTime)}`, 'success');
          }
        }
      }, 300);
    }
  }, [selectedVideo?.id]);

  // Triggered when current tab is changed to bookmarks
  useEffect(() => {
    if (currentTab === 'bookmarks' && token) {
      fetchAllBookmarks();
    }
  }, [currentTab]);

  // Toast System Handler
  const addToast = (message, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  // Auth Handlers
  const handleAuthSuccess = (newToken, newUser) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    addToast(`Welcome back, ${newUser.name}!`, 'success');
    fetchVideos(newToken);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
    setSelectedVideo(null);
    setCurrentTab('dashboard');
    addToast('Logged out successfully.', 'info');
  };

  // Theme Toggle
  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('theme', nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  // Bookmark Management Actions
  // acceptedTime: optional explicit timestamp passed from inline player bookmark button
  // falls back to currentTime state if not provided
  const handleAddBookmark = async (customNameOrTime, explicitTimestamp) => {
    // Distinguish call signatures:
    // From BookmarkPanel: handleAddBookmark(bookmarkName: string)
    // From VideoPlayer inline button: handleAddBookmark(timestamp: number)
    let customName;
    let bookmarkTime;

    if (typeof customNameOrTime === 'number') {
      // Called from the inline video player button with a timestamp
      bookmarkTime = customNameOrTime;
      customName = undefined;
    } else {
      // Called from the BookmarkPanel text input
      customName = customNameOrTime;
      // Use the real video element time if ref is available, otherwise fall back to state
      bookmarkTime = videoPlayerRef.current ? videoPlayerRef.current.currentTime : currentTime;
    }

    if (!user) {
      setIsAuthModalOpen(true);
      addToast('Please sign in to save bookmarks.', 'warning');
      return;
    }

    if (!selectedVideo) return;

    try {
      const res = await fetch('/api/bookmarks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          videoId: selectedVideo.id,
          timestamp: bookmarkTime,
          name: customName || undefined
        })
      });

      if (res.ok) {
        const newBookmark = await res.json();
        setBookmarks(prev => [...prev, newBookmark].sort((a, b) => a.timestamp - b.timestamp));
        addToast(`Bookmark saved at ${formatTime(bookmarkTime)}!`, 'success');
        fetchAllBookmarks();
      } else {
        const errData = await res.json();
        addToast(errData.error || 'Failed to save bookmark.', 'error');
      }
    } catch (err) {
      console.error(err);
      addToast('Network error saving bookmark.', 'error');
    }
  };

  const handleDeleteBookmark = async (bookmarkId) => {
    try {
      const res = await fetch(`/api/bookmarks/${bookmarkId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        setBookmarks(prev => prev.filter(b => b.id !== bookmarkId));
        setAllBookmarks(prev => prev.filter(b => b.id !== bookmarkId));
        addToast('Bookmark deleted.', 'info');
      } else {
        addToast('Failed to delete bookmark.', 'error');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Watch Progress Save (Debounced to save resources / API calls)
  const handleTimeUpdate = (time, duration) => {
    setCurrentTime(time);
    if (!token || !selectedVideo) return;

    // Clear previous save queue
    if (progressSaveTimeout.current) {
      clearTimeout(progressSaveTimeout.current);
    }

    // Debounce saving watch progress to backend by 2 seconds
    progressSaveTimeout.current = setTimeout(async () => {
      try {
        const percent = Math.floor((time / duration) * 100);
        const res = await fetch('/api/progress', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            videoId: selectedVideo.id,
            timestamp: time,
            percent
          })
        });
        
        if (res.ok) {
          // Silent local cache update to prevent visual jumps on video cards
          setVideos(prev => prev.map(v => {
            if (v.id === selectedVideo.id) {
              return { ...v, progress: { timestamp: time, percent } };
            }
            return v;
          }));
        }
      } catch (err) {
        console.error('Watch progress sync error:', err);
      }
    }, 2000);
  };

  const handleGlobalBookmarkClick = (videoId, timestamp) => {
    const video = videos.find(v => v.id === videoId);
    if (video) {
      setCurrentTab('dashboard');
      setSelectedVideo(video);
      // Wait for player mount and load before seeking
      setTimeout(() => {
        if (videoPlayerRef.current) {
          videoPlayerRef.current.currentTime = timestamp;
          setCurrentTime(timestamp);
          videoPlayerRef.current.play().catch(() => {});
        }
      }, 500);
    }
  };

  const handleBookmarkSeek = (timestamp) => {
    if (videoPlayerRef.current) {
      videoPlayerRef.current.currentTime = timestamp;
      setCurrentTime(timestamp);
      videoPlayerRef.current.play().catch(() => {});
      addToast(`Seeked to bookmark at ${formatTime(timestamp)}`, 'info');
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="app-container">
      {/* Toast Notifications Queue */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            <span>{toast.message}</span>
          </div>
        ))}
      </div>

      {/* Sidebar Navigation */}
      <Sidebar 
        currentTab={currentTab} 
        setCurrentTab={setCurrentTab} 
        theme={theme}
        toggleTheme={toggleTheme}
        user={user}
        onLogout={handleLogout}
        onOpenLogin={() => setIsAuthModalOpen(true)}
      />

      {/* Main Workspace Frame */}
      <main className="main-content">
        
        {/* HEADER BAR */}
        <header style={styles.headerBar}>
          <div>
            <h1 style={styles.headerTitle}>
              {currentTab === 'dashboard' && 'Classroom Portal'}
              {currentTab === 'bookmarks' && 'Saved Study Bookmarks'}
              {currentTab === 'settings' && 'EduShield Protection Framework'}
            </h1>
            <p style={styles.headerSubtitle}>
              {currentTab === 'dashboard' && 'Access curriculum media courses and bookmarks'}
              {currentTab === 'bookmarks' && 'Chronological video bookmarks across your courses'}
              {currentTab === 'settings' && 'Security audits and deterrent documentation'}
            </p>
          </div>
          {!user && (
            <div style={styles.guestAlert}>
              <Info size={16} />
              <span>Log in to sync bookmarks and track continue-watching progress.</span>
            </div>
          )}
        </header>

        {/* 1. COURSES / DASHBOARD TAB */}
        {currentTab === 'dashboard' && (
          <div style={styles.workspaceGrid}>
            
            {/* Left Block - Player & Card List */}
            <div style={styles.primaryColumn}>
              {selectedVideo ? (
                <div style={styles.playerWrapper}>
                  <VideoPlayer 
                    playerRef={videoPlayerRef}
                    video={selectedVideo}
                    bookmarks={bookmarks}
                    onTimeUpdate={handleTimeUpdate}
                    onAddBookmark={handleAddBookmark}
                    user={user}
                  />
                  
                  {/* Selected Video Details Card */}
                  <div className="glass-panel" style={styles.detailsCard}>
                    <div style={styles.detailsHeader}>
                      <span style={styles.categoryBadge}>{selectedVideo.category}</span>
                      <h2 style={styles.videoDetailTitle}>{selectedVideo.title}</h2>
                    </div>
                    <p style={styles.videoDetailDesc}>{selectedVideo.description}</p>
                  </div>
                </div>
              ) : (
                <div className="glass-panel" style={styles.welcomeHero}>
                  <div style={styles.heroGlow} />
                  <Sparkles size={48} color="var(--primary)" style={{ marginBottom: '1.5rem', zIndex: 1 }} />
                  <h2 style={{ fontSize: '1.8rem', marginBottom: '0.5rem', zIndex: 1 }}>EduShield Virtual Classroom</h2>
                  <p style={{ color: 'var(--text-muted)', maxWidth: '500px', marginBottom: '2rem', zIndex: 1 }}>
                    Select a training course lecture below to start streaming. EduShield screen capture blocking and precise bookmarking utilities are active.
                  </p>
                  <div style={styles.lectureIndicator}>
                    <BookOpen size={16} />
                    <span>Select a video from the catalog below to begin</span>
                  </div>
                </div>
              )}

              {/* Course Video List */}
              <section style={styles.catalogSection}>
                <h3 style={styles.sectionHeading}>Available Lectures</h3>
                <div className="video-grid">
                  {videos.map((vid) => (
                    <VideoCard 
                      key={vid.id}
                      video={vid}
                      isActive={selectedVideo?.id === vid.id}
                      onSelect={(video) => setSelectedVideo(video)}
                    />
                  ))}
                </div>
              </section>
            </div>

            {/* Right Block - Video Bookmark Management Panel */}
            {selectedVideo && (
              <div style={styles.secondaryColumn}>
                <BookmarkPanel 
                  bookmarks={bookmarks}
                  currentTime={currentTime}
                  onAddBookmark={handleAddBookmark}
                  onDeleteBookmark={handleDeleteBookmark}
                  onBookmarkClick={handleBookmarkSeek}
                />
              </div>
            )}
          </div>
        )}

        {/* 2. GLOBAL BOOKMARKS TAB */}
        {currentTab === 'bookmarks' && (
          <div className="glass-panel" style={{ ...styles.tabContentPanel, padding: '2rem', border: '1px solid var(--border)' }}>
            {!user ? (
              <div style={styles.centerEmpty}>
                <Bookmark size={48} style={{ color: 'var(--text-dark)', marginBottom: '1rem' }} />
                <h3>Sign In Required</h3>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                  Please login to view and manage saved bookmarks globally.
                </p>
                <button className="btn-primary" onClick={() => setIsAuthModalOpen(true)}>Sign In</button>
              </div>
            ) : allBookmarks.length === 0 ? (
              <div style={styles.centerEmpty}>
                <Bookmark size={48} style={{ color: 'var(--text-dark)', marginBottom: '1rem' }} />
                <h3>No Bookmarks Yet</h3>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                  Create bookmarks while watching training lectures to populate your library.
                </p>
                <button className="btn-primary" onClick={() => setCurrentTab('dashboard')}>Go to Courses</button>
              </div>
            ) : (
              <div style={styles.globalBookmarksList}>
                {allBookmarks.map((bookmark) => (
                  <div key={bookmark.id} style={styles.globalBookmarkRow} className="bookmark-row-hover">
                    <div style={styles.globalBookmarkMain}>
                      <span style={styles.globalBookmarkTitle}>{bookmark.name}</span>
                      <span style={styles.globalBookmarkSub}>
                        Video: <strong>{bookmark.videoTitle}</strong> • Bookmarked on {new Date(bookmark.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div style={styles.globalBookmarkActions}>
                      <button 
                        className="btn-secondary" 
                        style={styles.globalJumpBtn}
                        onClick={() => handleGlobalBookmarkClick(bookmark.videoId, bookmark.timestamp)}
                      >
                        <Play size={14} fill="currentColor" />
                        <span>Jump to {formatTime(bookmark.timestamp)}</span>
                      </button>
                      <button 
                        style={styles.globalDeleteBtn}
                        onClick={() => handleDeleteBookmark(bookmark.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3. SECURITY FRAMEWORK INFO TAB */}
        {currentTab === 'settings' && (
          <div style={styles.tabContentPanel}>
            {/* Page header */}
            <div className="glass-panel" style={styles.securityHeroPanel}>
              <div style={styles.securityHeroLeft}>
                <div style={styles.securityHeroIcon}>
                  <ShieldAlert size={32} color="#ffffff" />
                </div>
                <div>
                  <h2 style={styles.securityHeroTitle}>EduShield Security Audit</h2>
                  <p style={styles.securityHeroSubtitle}>
                    Comprehensive documentation of anti-capture and content protection layers active in this application.
                  </p>
                </div>
              </div>
              <div style={styles.securityStatusBadge}>
                <CheckCircle size={16} color="#10b981" />
                <span>All Protections Active</span>
              </div>
            </div>

            {/* Live Protection Status Grid */}
            <div style={styles.securityStatusGrid}>
              <div style={styles.statusCard}>
                <div style={styles.statusCardHeader}>
                  <EyeOff size={20} color="var(--primary)" />
                  <span style={styles.statusCardTitle}>Tab Visibility Guard</span>
                  <span style={styles.statusBadgeActive}>ACTIVE</span>
                </div>
                <p style={styles.statusCardDesc}>
                  Monitors <code>document.visibilityState</code>. When the tab is hidden or the window is minimized, content is immediately blurred and playback stops.
                </p>
                <div style={styles.statusTechRow}>
                  <span style={styles.techTag}>visibilitychange event</span>
                  <span style={styles.techTag}>React state</span>
                </div>
              </div>

              <div style={styles.statusCard}>
                <div style={styles.statusCardHeader}>
                  <Fingerprint size={20} color="var(--secondary)" />
                  <span style={styles.statusCardTitle}>Dynamic Watermark</span>
                  <span style={styles.statusBadgeActive}>ACTIVE</span>
                </div>
                <p style={styles.statusCardDesc}>
                  {user 
                    ? `Floating watermark with "${user.name} (${user.email})" shifts every 4 seconds across the video frame. Renders screen recordings traceable.`
                    : 'Sign in to activate identity-stamped watermarks on video content. Watermarks embed your name, email and timestamp.'}
                </p>
                <div style={styles.statusTechRow}>
                  <span style={styles.techTag}>setInterval (4s)</span>
                  <span style={styles.techTag}>CSS pointer-events: none</span>
                </div>
              </div>

              <div style={styles.statusCard}>
                <div style={styles.statusCardHeader}>
                  <Shield size={20} color="var(--warning)" />
                  <span style={styles.statusCardTitle}>PrintScreen Blocker</span>
                  <span style={styles.statusBadgeActive}>ACTIVE</span>
                </div>
                <p style={styles.statusCardDesc}>
                  Intercepts <kbd>PrintScreen</kbd> keydown events. On detection, a security alert is shown and the clipboard is immediately overwritten with a protection notice, erasing the captured image.
                </p>
                <div style={styles.statusTechRow}>
                  <span style={styles.techTag}>keydown listener</span>
                  <span style={styles.techTag}>navigator.clipboard.writeText</span>
                </div>
              </div>

              <div style={styles.statusCard}>
                <div style={styles.statusCardHeader}>
                  <Lock size={20} color="var(--success)" />
                  <span style={styles.statusCardTitle}>Print & Copy Block</span>
                  <span style={styles.statusBadgeActive}>ACTIVE</span>
                </div>
                <p style={styles.statusCardDesc}>
                  CSS <code>@media print</code> hides the entire viewport during print commands. Right-click and native context menus are disabled on the video. <code>copy</code> events are blocked and intercepted globally.
                </p>
                <div style={styles.statusTechRow}>
                  <span style={styles.techTag}>@media print CSS</span>
                  <span style={styles.techTag}>onContextMenu prevent</span>
                  <span style={styles.techTag}>copy event block</span>
                </div>
              </div>

              <div style={styles.statusCard}>
                <div style={styles.statusCardHeader}>
                  <Layers size={20} color="#8b5cf6" />
                  <span style={styles.statusCardTitle}>HTML5 Video Hardening</span>
                  <span style={styles.statusBadgeActive}>ACTIVE</span>
                </div>
                <p style={styles.statusCardDesc}>
                  The <code>&lt;video&gt;</code> element is configured with <code>disablePictureInPicture</code>, <code>controlsList="nodownload nofullscreen noremoteplayback"</code> to prevent built-in browser download, PiP, and remote casting controls.
                </p>
                <div style={styles.statusTechRow}>
                  <span style={styles.techTag}>disablePictureInPicture</span>
                  <span style={styles.techTag}>controlsList</span>
                </div>
              </div>

              <div style={styles.statusCard}>
                <div style={styles.statusCardHeader}>
                  <Activity size={20} color="#ec4899" />
                  <span style={styles.statusCardTitle}>Security Alert System</span>
                  <span style={styles.statusBadgeActive}>ACTIVE</span>
                </div>
                <p style={styles.statusCardDesc}>
                  When any protected action is attempted (PrintScreen, right-click, copy), a visible red security alert flashes on-screen with an animated pulse ring, deterring repeated attempts.
                </p>
                <div style={styles.statusTechRow}>
                  <span style={styles.techTag}>React state toast</span>
                  <span style={styles.techTag}>CSS @keyframes pulse</span>
                </div>
              </div>
            </div>

            {/* Implementation Limitations Note */}
            <div className="glass-panel" style={styles.securityNotePanel}>
              <div style={styles.securityNoteHeader}>
                <Info size={18} color="var(--warning)" />
                <h4 style={{ margin: 0 }}>Platform Limitations & Notes</h4>
              </div>
              <p style={styles.securityNoteText}>
                Web browsers do not expose a native API to block OS-level screenshot tools (e.g., Windows Snipping Tool, macOS Command+Shift+4, or third-party tools like Snagit that operate outside the browser process). The protections above represent the best possible defense available in a browser context:
              </p>
              <ul style={styles.securityNoteList}>
                <li>The dynamic watermark approach makes every screenshot traceable back to the authenticated user, serving as a forensic deterrent.</li>
                <li>Tab/visibility blur prevents background screenshots via tools that require switching focus away from the browser.</li>
                <li>The PrintScreen clipboard-overwrite works when the Clipboard API has browser permission granted.</li>
                <li>For maximum protection, consider a native desktop app or a DRM-enabled streaming CDN (e.g., Widevine/FairPlay) for production environments.</li>
              </ul>
            </div>
          </div>
        )}

      </main>

      {/* LOGIN MODAL */}
      <AuthModal 
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}

const styles = {
  headerBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '1rem',
    marginBottom: '2.5rem',
  },
  headerTitle: {
    fontSize: '2rem',
    fontWeight: '800',
    color: 'var(--text-main)',
  },
  headerSubtitle: {
    color: 'var(--text-muted)',
    fontSize: '0.95rem',
  },
  guestAlert: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.65rem 1rem',
    borderRadius: '8px',
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    border: '1px solid rgba(245, 158, 11, 0.25)',
    color: 'var(--warning)',
    fontSize: '0.85rem',
    fontWeight: '500',
    maxWidth: '450px',
  },
  workspaceGrid: {
    display: 'flex',
    gap: '1.5rem',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
  },
  primaryColumn: {
    flex: '2 1 600px',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  secondaryColumn: {
    flex: '1 1 300px',
    position: 'sticky',
    top: '16px',
  },
  playerWrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  detailsCard: {
    padding: '1.5rem',
    border: '1px solid var(--border)',
  },
  detailsHeader: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    marginBottom: '0.75rem',
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'var(--primary-glow)',
    color: 'var(--primary)',
    border: '1px solid rgba(99, 102, 241, 0.3)',
    fontSize: '0.75rem',
    fontWeight: '700',
    padding: '2px 8px',
    borderRadius: '4px',
  },
  videoDetailTitle: {
    fontSize: '1.4rem',
    fontWeight: '700',
  },
  videoDetailDesc: {
    color: 'var(--text-muted)',
    fontSize: '0.925rem',
    lineHeight: '1.6',
  },
  welcomeHero: {
    height: '350px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    padding: '2rem',
    position: 'relative',
    overflow: 'hidden',
    border: '1px solid var(--border)',
  },
  heroGlow: {
    position: 'absolute',
    width: '200px',
    height: '200px',
    backgroundColor: 'var(--primary)',
    filter: 'blur(100px)',
    opacity: 0.15,
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    pointerEvents: 'none',
  },
  lectureIndicator: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: 'rgba(255,255,255,0.03)',
    border: '1px solid var(--border)',
    padding: '6px 12px',
    borderRadius: '6px',
    fontSize: '0.85rem',
    color: 'var(--text-muted)',
    fontWeight: '500',
  },
  catalogSection: {
    marginTop: '1rem',
  },
  sectionHeading: {
    fontSize: '1.25rem',
    fontWeight: '700',
    marginBottom: '1rem',
    position: 'relative',
    paddingLeft: '0.75rem',
    borderLeft: '3px solid var(--primary)',
  },
  tabContentPanel: {
    minHeight: '400px',
  },
  centerEmpty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    height: '300px',
  },
  globalBookmarksList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  globalBookmarkRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1rem 1.25rem',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid var(--border)',
    borderRadius: '10px',
    flexWrap: 'wrap',
    gap: '1rem',
    transition: 'all 0.2s',
  },
  globalBookmarkMain: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  globalBookmarkTitle: {
    fontSize: '1rem',
    fontWeight: '600',
  },
  globalBookmarkSub: {
    fontSize: '0.8rem',
    color: 'var(--text-muted)',
  },
  globalBookmarkActions: {
    display: 'flex',
    gap: '0.75rem',
    alignItems: 'center',
  },
  globalJumpBtn: {
    padding: '0.5rem 1rem',
    borderRadius: '6px',
    fontSize: '0.85rem',
  },
  globalDeleteBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-muted)',
    fontSize: '0.8rem',
    padding: '0.25rem 0.5rem',
    cursor: 'pointer',
    transition: 'color 0.2s',
  },
  securityAuditContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2rem',
  },
  auditHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    borderBottom: '1px solid var(--border)',
    paddingBottom: '1rem',
  },
  auditGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '1.5rem',
  },
  auditCard: {
    padding: '1.5rem',
  },
  auditCardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '1rem',
  },
  auditCardText: {
    color: 'var(--text-muted)',
    fontSize: '0.875rem',
    lineHeight: '1.6',
  },
  // --- Security Info Tab (new) ---
  securityHeroPanel: {
    padding: '1.5rem 2rem',
    marginBottom: '1.5rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '1rem',
    border: '1px solid var(--border)',
  },
  securityHeroLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.25rem',
  },
  securityHeroIcon: {
    width: '56px',
    height: '56px',
    borderRadius: '14px',
    backgroundColor: 'var(--primary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 6px 20px var(--primary-glow)',
    flexShrink: 0,
  },
  securityHeroTitle: {
    fontSize: '1.5rem',
    fontWeight: '700',
    marginBottom: '0.3rem',
  },
  securityHeroSubtitle: {
    color: 'var(--text-muted)',
    fontSize: '0.9rem',
    maxWidth: '500px',
  },
  securityStatusBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    border: '1px solid rgba(16, 185, 129, 0.3)',
    color: '#10b981',
    padding: '0.5rem 1rem',
    borderRadius: '8px',
    fontSize: '0.85rem',
    fontWeight: '600',
    whiteSpace: 'nowrap',
  },
  securityStatusGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '1rem',
    marginBottom: '1.5rem',
  },
  statusCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    border: '1px solid var(--border)',
    borderRadius: '12px',
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  statusCardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  statusCardTitle: {
    fontSize: '0.95rem',
    fontWeight: '600',
    flex: 1,
  },
  statusBadgeActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    color: '#10b981',
    border: '1px solid rgba(16, 185, 129, 0.3)',
    fontSize: '0.65rem',
    fontWeight: '700',
    padding: '2px 7px',
    borderRadius: '4px',
    letterSpacing: '0.05em',
  },
  statusCardDesc: {
    color: 'var(--text-muted)',
    fontSize: '0.85rem',
    lineHeight: '1.6',
  },
  statusTechRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.4rem',
    marginTop: 'auto',
  },
  techTag: {
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    color: 'var(--primary)',
    border: '1px solid rgba(99, 102, 241, 0.2)',
    padding: '2px 8px',
    borderRadius: '4px',
    fontSize: '0.7rem',
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  securityNotePanel: {
    padding: '1.5rem',
    border: '1px solid rgba(245, 158, 11, 0.25)',
    backgroundColor: 'rgba(245, 158, 11, 0.05)',
  },
  securityNoteHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '0.75rem',
    color: 'var(--warning)',
  },
  securityNoteText: {
    color: 'var(--text-muted)',
    fontSize: '0.875rem',
    lineHeight: '1.6',
    marginBottom: '0.75rem',
  },
  securityNoteList: {
    color: 'var(--text-muted)',
    fontSize: '0.875rem',
    lineHeight: '1.8',
    paddingLeft: '1.5rem',
  },
};

const appStyles = `
  .bookmark-row-hover:hover {
    background-color: rgba(255, 255, 255, 0.05) !important;
    border-color: var(--primary-glow) !important;
  }
  .global-delete-btn:hover {
    color: var(--error) !important;
  }
`;

if (typeof document !== 'undefined') {
  const styleEl = document.createElement('style');
  styleEl.textContent = appStyles;
  document.head.appendChild(styleEl);
}
