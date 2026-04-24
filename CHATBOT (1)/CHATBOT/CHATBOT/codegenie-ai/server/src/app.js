const express = require('express');
const cors = require('cors');

const app = express();

// ── CORS: allow Vite dev server and same-origin requests ──
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3000',
    'http://127.0.0.1:3000'
  ],
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Main Routes ──
app.use('/api/auth', require('./routes/auth'));
app.use('/api/projects', require('./routes/projects'));
app.use('/api/code', require('./routes/code.routes'));

// ── Health check ──
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    engine: 'CodeGenie AI Core',
    version: '2.0.0',
    database: global.isDbConnected ? 'connected' : 'stateless',
    time: new Date().toISOString()
  });
});

// ── 404 catch-all ──
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// ── Global error handler ──
app.use((err, req, res, next) => {
  console.error('[Server Error]', err.stack || err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

module.exports = app;
