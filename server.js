const express = require('express');
const http = require('http');
const path = require('path');
const WebSocket = require('ws');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = process.env.PORT || 3000;

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Drawing history buffer (capped to prevent unbounded memory growth)
const MAX_HISTORY = 10000;
let drawHistory = [];

// Random color generator
function randomColor() {
  const hue = Math.floor(Math.random() * 360);
  return `hsl(${hue}, 70%, 60%)`;
}

// Track connected clients
let clientId = 0;

wss.on('connection', (ws) => {
  const id = ++clientId;
  const color = randomColor();
  ws.clientColor = color;
  ws.isAlive = true;

  // Send assigned color
  ws.send(JSON.stringify({ type: 'init', color, userId: id }));

  // Send drawing history
  if (drawHistory.length > 0) {
    ws.send(JSON.stringify({ type: 'history', data: drawHistory }));
  }

  // Broadcast updated user count
  broadcastUserCount();

  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    if (msg.type === 'draw') {
      const event = {
        type: 'draw',
        x: msg.x,
        y: msg.y,
        prevX: msg.prevX,
        prevY: msg.prevY,
        color: msg.color,
        size: msg.size,
        drawing: msg.drawing
      };

      // Store in history
      drawHistory.push(event);
      if (drawHistory.length > MAX_HISTORY) {
        drawHistory = drawHistory.slice(-MAX_HISTORY);
      }

      // Broadcast to all OTHER clients
      const payload = JSON.stringify(event);
      wss.clients.forEach((client) => {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(payload);
        }
      });
    } else if (msg.type === 'clear') {
      drawHistory = [];
      const payload = JSON.stringify({ type: 'clear' });
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(payload);
        }
      });
    }
  });

  ws.on('close', () => {
    broadcastUserCount();
  });
});

function broadcastUserCount() {
  const count = [...wss.clients].filter(c => c.readyState === WebSocket.OPEN).length;
  const payload = JSON.stringify({ type: 'users', count });
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
}

// Heartbeat to detect broken connections
const heartbeat = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (!ws.isAlive) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
}, 30000);

wss.on('close', () => clearInterval(heartbeat));

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on 0.0.0.0:${PORT}`);
});
