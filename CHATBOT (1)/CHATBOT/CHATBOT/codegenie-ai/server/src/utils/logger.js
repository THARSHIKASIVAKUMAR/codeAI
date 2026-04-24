/**
 * CodeGenie AI — Logger Utility
 * Simple structured console logger for server-side use.
 */

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };
const COLORS = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  dim: '\x1b[2m'
};

const level = LEVELS[process.env.LOG_LEVEL] ?? LEVELS.info;

const log = (lvl, color, ...args) => {
  if (LEVELS[lvl] <= level) {
    const ts = new Date().toISOString();
    console.log(`${color}[${lvl.toUpperCase()}] ${ts}${COLORS.reset}`, ...args);
  }
};

module.exports = {
  error: (...args) => log('error', COLORS.red, ...args),
  warn: (...args) => log('warn', COLORS.yellow, ...args),
  info: (...args) => log('info', COLORS.cyan, ...args),
  debug: (...args) => log('debug', COLORS.dim, ...args),
};
