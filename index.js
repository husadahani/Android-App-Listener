const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const NotificationListener = require('./listener');

const PORT = process.env.PORT || 3030;
const POLL_INTERVAL = process.env.POLL || 2000;
const FILTER_APPS = process.env.FILTER ? process.env.FILTER.split(',') : [];

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

// API: get current notifications
app.get('/api/notifications', (req, res) => {
  res.json(listener.getState());
});

// API: filter packages
app.get('/api/filter', (req, res) => {
  res.json({ filter: listener.filterPackages });
});

const listener = new NotificationListener({
  pollInterval: POLL_INTERVAL,
  filter: FILTER_APPS,
});

// Stats
const stats = { total: 0, byPackage: {} };

listener.onNotification((events, current) => {
  for (const evt of events) {
    if (evt.type === 'new') {
      stats.total++;
      stats.byPackage[evt.packageName] = (stats.byPackage[evt.packageName] || 0) + 1;
    }
  }
  io.emit('notifications', { events, current, stats });
});

io.on('connection', (socket) => {
  console.log(`[WS] Client connected: ${socket.id}`);

  // Send current state immediately
  socket.emit('state', {
    current: listener.getState(),
    stats,
    config: {
      pollInterval: listener.pollInterval,
      filter: listener.filterPackages,
    },
  });

  socket.on('update_filter', (filter) => {
    listener.filterPackages = Array.isArray(filter) ? filter : [];
    listener.seen.clear();
    console.log(`[WS] Filter updated: ${listener.filterPackages.join(', ') || 'ALL'}`);
  });

  socket.on('get_notifications', () => {
    socket.emit('notifications', {
      events: [],
      current: listener.getState(),
      stats,
    });
  });

  socket.on('disconnect', () => {
    console.log(`[WS] Client disconnected: ${socket.id}`);
  });
});

listener.start();

server.listen(PORT, '0.0.0.0', () => {
  const localIP = getLocalIP();
  console.log(`
╔══════════════════════════════════════════════╗
║        📱 AppListener Dashboard            ║
╠══════════════════════════════════════════════╣
║  Local:   http://localhost:${PORT}              ║
║  Network: http://${localIP}:${PORT}       ║
║  Poll:    ${POLL_INTERVAL}ms                       ║
║  Filter:  ${FILTER_APPS.length ? FILTER_APPS.join(', ') : 'ALL APPS'}    ║
╚══════════════════════════════════════════════╝
  `);
});

function getLocalIP() {
  const { networkInterfaces } = require('os');
  const nets = networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return '0.0.0.0';
}
