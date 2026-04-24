/**
 * CodeGenie-AI - Path Connectivity Resolver
 * This utility ensures that the 'shared', 'ai-engine', and 'sandbox' packages 
 * are always findable by Node.js, even if npm install/linking failed.
 */

const path = require('path');
const Module = require('module');

// The Root Directory of the Monorepo
const ROOT_DIR = path.resolve(__dirname, '..');

// Map of internal packages to their absolute paths
const ALIASES = {
  'shared': path.join(ROOT_DIR, 'shared'),
  'ai-engine': path.join(ROOT_DIR, 'ai-engine'),
  'sandbox': path.join(ROOT_DIR, 'sandbox'),
  '@shared': path.join(ROOT_DIR, 'shared'), // Alias support
};

// Hook into Node's internal resolution logic
const originalResolveLookupPaths = Module._resolveLookupPaths;

Module._resolveLookupPaths = (request, parent, newReturnConfig) => {
  // Check if the requested module is one of our monorepo aliases
  for (const alias in ALIASES) {
    if (request === alias || request.startsWith(alias + '/')) {
      const actualPath = ALIASES[alias];
      const relativeRequest = request.startsWith(alias + '/') 
        ? request.substring(alias.length + 1) 
        : '';
        
      // Ensure the absolute path is added to the lookup sequence
      const result = originalResolveLookupPaths(request, parent, newReturnConfig);
      const paths = Array.isArray(result) ? result : (result ? result[1] : []);
      
      if (!paths.includes(actualPath)) {
        paths.unshift(actualPath);
      }
      return Array.isArray(result) ? paths : [result[0], paths];
    }
  }
  
  return originalResolveLookupPaths(request, parent, newReturnConfig);
};

// Also inject directly into node_modules paths searching for the current process
const parentDir = path.resolve(ROOT_DIR, '..');
process.env.NODE_PATH = [
  ROOT_DIR,
  path.join(ROOT_DIR, 'node_modules'),
  process.env.NODE_PATH
].join(path.delimiter);

require('module').Module._initPaths();

console.log('✅ Path Connectivity Resolver: Monorepo paths synchronized.');
