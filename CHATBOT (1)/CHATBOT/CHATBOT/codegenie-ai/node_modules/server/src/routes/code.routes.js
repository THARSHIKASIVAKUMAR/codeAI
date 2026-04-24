const express = require('express');
const router = express.Router();
const codeController = require('../controllers/code.controller');

// ── Code AI ──
router.post('/generate', codeController.generateCode);
router.post('/assist', codeController.assist);
router.post('/execute', codeController.executeCode);
router.post('/compare', codeController.compareCode);
router.post('/terminal', codeController.executeTerminal);

// ── Model Management ──
router.get('/models', codeController.listOllamaModels);
router.post('/pull', codeController.pullOllamaModel);

module.exports = router;
