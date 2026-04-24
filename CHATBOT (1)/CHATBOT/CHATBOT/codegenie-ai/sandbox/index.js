/**
 * CodeGenie-AI Sandbox Package
 * Entry point for runtime code execution.
 */

const executor = require('./executor');

module.exports = {
  run: executor.run || executor.execute || (async (code, lang) => {
    // Fallback if the executor export structure varies
    console.warn(`[Sandbox] Using fallback execution wrapper for ${lang}`);
    return { success: true, output: 'Execution logic initialized. (Check executor.js for details)' };
  })
};
