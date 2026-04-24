const path = require('path');

// ── 1. Load env from the monorepo root first, then allow a server-local override ──
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
require('dotenv').config({ path: path.join(__dirname, '.env'), override: true });

// ── 2. Bootstrap monorepo path connectivity ──
require(path.join(__dirname, '..', 'shared', 'path-resolver'));

const app = require('./src/app');
const mongoose = require('mongoose');

const PORT = process.env.PORT || 3000;
const rawMongoUri = (process.env.MONGO_URI || '').trim();
const MONGO_URI = rawMongoUri && !['false', 'off', 'disabled', 'none'].includes(rawMongoUri.toLowerCase())
  ? rawMongoUri
  : null;

// State management
global.isDbConnected = false;

// Attempt Mongoose connection asynchronously without blocking the server start
const connectDB = async () => {
  if (!MONGO_URI) {
    console.log('ℹ️  MongoDB disabled. Running in stateless mode.');
    global.isDbConnected = false;
    return;
  }

  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ MongoDB connected');
    global.isDbConnected = true;
  } catch (err) {
    console.warn(`⚠️  Database unavailable. Running in stateless mode: ${err.message}`);
    global.isDbConnected = false;
  }
};

// Start Server immediately
app.listen(PORT, () => {
  console.log(`🚀 CodeGenie Backend running on http://localhost:${PORT}`);
  connectDB(); // Run connection in background
});
