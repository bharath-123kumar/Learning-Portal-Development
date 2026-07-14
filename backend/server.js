const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-learning-portal';
const DB_PATH = path.join(__dirname, 'db.json');

// Middleware
app.use(cors());
app.use(express.json());

// Database Helpers
function readDb() {
  try {
    const data = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading database file:', err);
    return { users: [], videos: [], bookmarks: [], progress: [] };
  }
}

function writeDb(data) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing to database file:', err);
  }
}

// Auth Middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
}

// Optional Auth (for public routes that can show custom progress when logged in)
function optionalAuthenticate(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return next();
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (!err) {
      req.user = user;
    }
    next();
  });
}

// --- API ROUTES ---

// Root route to guide users to the frontend
app.get('/', (req, res) => {
  res.send(`
    <div style="font-family: system-ui, sans-serif; max-width: 500px; margin: 4rem auto; padding: 2rem; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
      <h2 style="color: #6366f1; margin-top: 0;">EduShield Backend Service</h2>
      <p style="color: #475569; line-height: 1.6;">The API server is running successfully on port 5000.</p>
      <p style="color: #475569; line-height: 1.6;">To open the interactive student learning portal, please visit the frontend development server:</p>
      <a href="http://localhost:5173/" style="display: inline-block; background: #6366f1; color: white; padding: 0.75rem 1.5rem; text-decoration: none; border-radius: 8px; font-weight: 500;">Go to Learning Portal (Port 5173)</a>
    </div>
  `);
});

// 1. Auth: Register
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Please provide name, email, and password' });
  }

  const db = readDb();
  const existingUser = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());

  if (existingUser) {
    return res.status(400).json({ error: 'Email already registered' });
  }

  const hashedPassword = bcrypt.hashSync(password, 10);
  const newUser = {
    id: 'u_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
    name,
    email: email.toLowerCase(),
    password: hashedPassword
  };

  db.users.push(newUser);
  writeDb(db);

  const token = jwt.sign({ id: newUser.id, name: newUser.name, email: newUser.email }, JWT_SECRET, { expiresIn: '7d' });
  
  res.status(201).json({
    message: 'User registered successfully',
    token,
    user: { id: newUser.id, name: newUser.name, email: newUser.email }
  });
});

// 2. Auth: Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Please provide email and password' });
  }

  const db = readDb();
  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());

  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

  res.json({
    message: 'Login successful',
    token,
    user: { id: user.id, name: user.name, email: user.email }
  });
});

// 3. Videos Catalog
app.get('/api/videos', optionalAuthenticate, (req, res) => {
  const db = readDb();
  let videosList = [...db.videos];

  // If user is authenticated, attach progress info to video objects
  if (req.user) {
    videosList = videosList.map(video => {
      const prog = db.progress.find(p => p.userId === req.user.id && p.videoId === video.id);
      return {
        ...video,
        progress: prog ? { timestamp: prog.timestamp, percent: prog.percent } : null
      };
    });
  }

  res.json(videosList);
});

// 4. Bookmarks: Get all for a video
app.get('/api/bookmarks', authenticateToken, (req, res) => {
  const { videoId } = req.query;
  if (!videoId) {
    return res.status(400).json({ error: 'videoId query parameter is required' });
  }

  const db = readDb();
  const userBookmarks = db.bookmarks.filter(b => b.userId === req.user.id && b.videoId === videoId);
  
  // Sort bookmarks by timestamp so they appear in chronological order of the video timeline
  userBookmarks.sort((a, b) => a.timestamp - b.timestamp);

  res.json(userBookmarks);
});

// 5. Bookmarks: Create a bookmark
app.post('/api/bookmarks', authenticateToken, (req, res) => {
  const { videoId, timestamp, name } = req.body;

  if (!videoId || timestamp === undefined) {
    return res.status(400).json({ error: 'videoId and timestamp are required' });
  }

  const db = readDb();
  
  // Check if video exists
  const videoExists = db.videos.some(v => v.id === videoId);
  if (!videoExists) {
    return res.status(404).json({ error: 'Video not found' });
  }

  const newBookmark = {
    id: 'b_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
    userId: req.user.id,
    videoId,
    name: name || `Bookmark at ${formatTime(timestamp)}`,
    timestamp: parseFloat(timestamp),
    createdAt: new Date().toISOString()
  };

  db.bookmarks.push(newBookmark);
  writeDb(db);

  res.status(201).json(newBookmark);
});

// 6. Bookmarks: Delete a bookmark
app.delete('/api/bookmarks/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const db = readDb();

  const bookmarkIdx = db.bookmarks.findIndex(b => b.id === id);

  if (bookmarkIdx === -1) {
    return res.status(404).json({ error: 'Bookmark not found' });
  }

  // Check ownership
  if (db.bookmarks[bookmarkIdx].userId !== req.user.id) {
    return res.status(403).json({ error: 'Unauthorized to delete this bookmark' });
  }

  db.bookmarks.splice(bookmarkIdx, 1);
  writeDb(db);

  res.json({ message: 'Bookmark deleted successfully' });
});

// 7. Watch Progress: Update
app.post('/api/progress', authenticateToken, (req, res) => {
  const { videoId, timestamp, percent } = req.body;

  if (!videoId || timestamp === undefined || percent === undefined) {
    return res.status(400).json({ error: 'videoId, timestamp, and percent are required' });
  }

  const db = readDb();

  // Find existing progress
  const progressIdx = db.progress.findIndex(p => p.userId === req.user.id && p.videoId === videoId);

  const updatedProgress = {
    userId: req.user.id,
    videoId,
    timestamp: parseFloat(timestamp),
    percent: Math.min(100, Math.max(0, parseInt(percent))),
    updatedAt: new Date().toISOString()
  };

  if (progressIdx !== -1) {
    db.progress[progressIdx] = updatedProgress;
  } else {
    db.progress.push(updatedProgress);
  }

  writeDb(db);
  res.json(updatedProgress);
});

// Utility: Format seconds to MM:SS
function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// Start Server (only locally; Vercel serverless function uses exported app)
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`[Backend Server] Learning Portal Server running on port ${PORT}`);
  });
}

module.exports = app;
