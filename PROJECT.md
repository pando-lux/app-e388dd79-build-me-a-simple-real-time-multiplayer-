# Multiplayer Drawing Canvas

Real-time multiplayer drawing canvas using WebSockets.

## Architecture

- **Server:** Node.js + Express + `ws` library
- **Frontend:** Single HTML file with embedded CSS/JS, no build tools
- **Protocol:** JSON messages over WebSocket

## File Structure

```
├── package.json          # Dependencies: express, ws
├── server.js             # Express + WebSocket server
├── public/
│   └── index.html        # Full drawing canvas UI
├── PROJECT.md
└── CLAUDE.md
```

## Server (server.js)

- Express serves static files from `public/`
- WebSocket server attached to the same HTTP server
- Assigns each client a random HSL color on connect
- Maintains drawing history (capped at 10,000 events) for new clients
- Broadcasts draw events to all other connected clients
- Supports `clear` messages to reset canvas for all users
- Heartbeat (30s) to detect broken connections
- Binds to `0.0.0.0` on `process.env.PORT` (default 3000)

## Frontend (public/index.html)

- Full-viewport HTML5 canvas with crosshair cursor
- Mouse + touch drawing support
- Smooth line drawing via `lineTo` (not dots)
- Dark theme UI with glassmorphism toolbar
- Brush size slider (1-20px), color picker, clear button
- Live user count display
- Auto-reconnect WebSocket with exponential backoff
- WebSocket URL derived from `window.location` (no hardcoded hosts)

## Deployment

- Tier 2: PM2 + nginx
- Uses `process.env.PORT` for port binding
- No hardcoded localhost in client code
- WebSocket URL uses `window.location.protocol` and `window.location.host`

## Commands

- `npm install` — install dependencies
- `npm start` — start the server
- `npm run build` — no-op (no build step needed)
