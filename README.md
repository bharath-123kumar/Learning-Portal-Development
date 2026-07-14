# EduShield | Advanced Learning Portal

A feature-rich, high-fidelity Learning Portal designed with a modern glassmorphic UI, custom video playback controls, precise chronological bookmarking, and multi-layered screenshot / photo piracy protection (EduShield).

## 🚀 Technology Stack

- **Frontend**: React (v18), Vite, Custom CSS (Glassmorphic variables, dark/light theme triggers, responsive layout controls), Lucide React (vector iconography).
- **Backend**: Node.js & Express.
- **Database**: Local JSON storage (`db.json`) for zero-dependency local runs.
- **Security**: JWT-based session tokens, cryptographic password hashing via `bcryptjs`.

---

## 🔒 Screenshot & Content Protection (EduShield Architecture)

EduShield implements a defense-in-depth model to discourage content theft:

1. **Blur-on-Focus Loss / Window Blurring**:
   Whenever a user shifts focus away from the active tab (e.g., clicking on another screen, dual monitor usage, changing tabs) or activates OS-level screen capture tools (like Snipping Tool or Snagit), the application triggers `blur` / `visibilitychange` listeners. Playback immediately pauses, and a heavy blur overlay blocks visual inspection of the video.
2. **Dynamic Visual Watermark**:
   To combat recording via external cameras or third-party capture hardware, a semi-transparent floating badge overlays the video player showing:
   `🔒 Protected Content • Student Name (Student Email) • IP: 127.0.0.1`
   This watermark shifts coordinates randomly every 4 seconds, rendering clean capture frames impossible without exposing identity.
3. **Print Screen Clipboard Scrubbing**:
   Listens for `keyup` and `keydown` for standard screen capture shortcuts (e.g. `PrintScreen`). Upon release, a visual warning triggers and the system clipboard is instantly cleared and overwritten with a warning message, spoiling the copied image buffer.
4. **CSS Print Blockers**:
   Custom stylesheets include `@media print { body { display: none !important; } }` which hides the web layout entirely if a browser print dialog (`Ctrl + P` or print command) is triggered.
5. **Context Menu & Direct Download Blocker**:
   Right-clicks and native HTML5 video context controls are blocked. Video attributes are set to disable Picture-in-Picture, fullscreen controls, and context inspectors.

---

## ⭐ Functional Features

- **Classroom Dashboard**: View courses and lecture lists with interactive, color-coded watch progress bars.
- **Chronological Bookmark Timeline**: Bookmark pins are rendered dynamically directly on the custom video playback track. Users can click any timeline marker to jump to that timestamp instantly.
- **Searchable Bookmarks**: Manage, search, and delete bookmarks directly inside the lecture panel, or view all saved lecture bookmarks globally.
- **Continue Watching**: Playback state and percentage are synchronized with the backend. Returning to a course video resumes streaming from the precise millisecond you left off.
- **Speed & Volume Adjustments**: Adjust lecture playback speed (0.5x to 2x) and audio sliders directly within the player.

---

## ⚙️ Running Locally

### 1. Prerequisites
Make sure you have [Node.js](https://nodejs.org/) (v16+) installed.

### 2. Setup & Installation
Run the bootstrap command at the root of the project to install all dependencies for both the frontend and backend:

```bash
npm run install-all
```

### 3. Running the Application
Launch both the Express backend (Port 5000) and the Vite frontend (Port 5173) concurrently:

```bash
npm run dev
```

The portal will open at: **`http://localhost:5173/`**

---

## 🔑 Test Credentials

To test synced watch progress, bookmarking, and watermarks, sign in with:
- **Email**: `student@example.com`
- **Password**: `password123`

*(Alternatively, click **Sign In** and switch to **Create Account** to register a new profile!)*
