import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useAppContext } from '../../context/AppContext';
import { AVAILABLE_MODELS } from '../../constants/modelConfig';
import { generateCode, checkHealth } from '../../services/api';
import Loader from '../Loader';
import './AIPanel.css';

const AIPanel = () => {
  const {
    chatHistory, setChatHistory, addChatMessage, clearChat, isAiLoading, setIsAiLoading,
    selectedModel, setSelectedModel, openComparison, files, activeFile,
    temperature, maxTokens, providerKeys,
    setIsAiPanelOpen
  } = useAppContext();

  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState([]); // { name, content, size }
  const [dragActive, setDragActive] = useState(false);
  const [inputDragActive, setInputDragActive] = useState(false);
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const [systemStatus, setSystemStatus] = useState({ server: 'unknown', ollama: 'unknown' });
  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const dropZoneRef = useRef(null);
  const textareaRef = useRef(null);
  const modelPickerRef = useRef(null);

  const activeModelMeta = AVAILABLE_MODELS.find(m => m.id === selectedModel) || AVAILABLE_MODELS[0];
  const isLocalSelected = activeModelMeta.type === 'local';

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => { scrollToBottom(); }, [chatHistory, isAiLoading]);

  // Close model picker on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (modelPickerRef.current && !modelPickerRef.current.contains(e.target)) {
        setModelPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Check system connectivity every 10s
  useEffect(() => {
    const checkStatus = async () => {
      const status = { server: 'offline', ollama: 'offline' };
      try {
        const health = await checkHealth();
        if (health.status === 'online') status.server = 'online';
      } catch {
        // Connectivity probe failures are reflected in the offline status.
      }

      try {
        const oRes = await fetch('http://127.0.0.1:11434/api/tags');
        if (oRes.ok) status.ollama = 'online';
      } catch {
        // Ollama may be offline; leave the indicator red.
      }

      setSystemStatus(status);
    };

    checkStatus();
    const interval = setInterval(checkStatus, 10000);
    return () => clearInterval(interval);
  }, []);

  // Auto-grow textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 140) + 'px';
    }
  }, [input]);

  // Auto-grow textarea

  // ---------- File Processing ----------
  const readFileAsText = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve({ name: file.name, content: e.target.result, size: file.size });
    reader.onerror = reject;
    reader.readAsText(file);
  });

  const processFiles = useCallback(async (fileList) => {
    const MAX_SIZE = 2 * 1024 * 1024; // 2 MB limit per file (keeps UI responsive, but less restrictive)
    const allowed = Array.from(fileList).filter(f => f.size <= MAX_SIZE);
    if (allowed.length === 0) return;
    try {
      const results = await Promise.all(allowed.map(readFileAsText));
      setAttachments(prev => {
        // Avoid duplicate filenames
        const existingNames = new Set(prev.map(a => a.name));
        const fresh = results.filter(r => !existingNames.has(r.name));
        return [...prev, ...fresh];
      });
    } catch (err) {
      console.error('File read error:', err);
    }
  }, []);

  const removeAttachment = (name) => {
    setAttachments(prev => prev.filter(a => a.name !== name));
  };

  // ---------- Drag & Drop ----------
  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) setDragActive(true);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    // Only deactivate when leaving the dropZone itself (not child elements)
    if (dropZoneRef.current && !dropZoneRef.current.contains(e.relatedTarget)) {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    setInputDragActive(false);

    // Check for internal CodeGenie file drag
    const internalFileData = e.dataTransfer.getData('application/x-codegenie-file');
    if (internalFileData) {
      try {
        const { id } = JSON.parse(internalFileData);
        const file = files.find(f => f.id === id);
        if (file) {
          setAttachments(prev => {
            if (prev.find(a => a.name === file.name)) return prev;
            return [...prev, { name: file.name, content: file.content, size: file.content.length }];
          });
        }
        return;
      } catch (err) {
        console.error('Error parsing internal file drop:', err);
      }
    }

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
      e.dataTransfer.clearData();
    }
  };

  const handleInputDrag = (e, active) => {
    e.preventDefault();
    e.stopPropagation();
    setInputDragActive(active);
  };

  // ---------- VS Code Command Listener ----------
  useEffect(() => {
    const handleCommand = (event) => {
      const message = event.data;
      if (message.type === 'COMMAND') {
        const { command, text, filename } = message;

        let promptPrefix = '';
        if (command === 'EXPLAIN') promptPrefix = 'Can you explain this code?';
        if (command === 'FIX') promptPrefix = 'Can you help me fix or improve this code?';

        const fullPrompt = `${promptPrefix}\n\nFile: ${filename}\n\`\`\`\n${text}\n\`\`\``;

        // Add user message to UI
        addChatMessage('user', `${promptPrefix} (Selected code in ${filename})`);

        // Trigger AI
        processAiRequest(fullPrompt);
      }
    };
    window.addEventListener('message', handleCommand);
    return () => window.removeEventListener('message', handleCommand);
    // `processAiRequest` depends on transient UI state; the command bridge only needs
    // the latest selected model/file context captured in this effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addChatMessage, selectedModel, activeFile]);

  const processAiRequest = async (fullPrompt) => {
    setIsAiLoading(true);

    // Use a stable unique ID so we can find this exact bot message
    // in the setChatHistory updater functions regardless of React's async batching.
    // Old approach used a stale index captured BEFORE the user message was appended,
    // which caused the AI response to overwrite the user message slot.
    const botMsgId = `bot_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    // Append the bot placeholder AFTER the user message (React 18 batches both updates correctly)
    setChatHistory(prev => [
      ...prev,
      { id: botMsgId, role: 'bot', text: '', payload: { files: [] }, isStreaming: true }
    ]);

    let lastUpdate = 0;
    const THROTTLE_MS = 50; // ~20 Hz — smooth updates without layout thrashing

    /** Helper: mutate only the bot placeholder identified by botMsgId */
    const updateBotMsg = (updater) => {
      setChatHistory(prev =>
        prev.map(msg => msg.id === botMsgId ? { ...msg, ...updater(msg) } : msg)
      );
    };

    try {
      const language = activeFile?.type || 'javascript';
      // If user selected a local model but Ollama is offline, fall back to cloud auto-routing
      const effectiveModel =
        (isLocalSelected && systemStatus.ollama !== 'online') ? 'auto' : selectedModel;

      await generateCode(
        fullPrompt, language, effectiveModel, temperature, maxTokens, providerKeys,
        (event) => {
          const shouldThrottle = event.type === 'snapshot';
          const now = Date.now();
          if (shouldThrottle && now - lastUpdate < THROTTLE_MS) return;
          lastUpdate = now;

          if (event.type === 'meta') {
            updateBotMsg((msg) => ({
              payload: { ...(msg.payload || {}), model: event.model, files: msg.payload?.files || [] }
            }));
            return;
          }

          if (event.type === 'snapshot' || event.type === 'done') {
            const parsed = event.parsed || liveParseResponse(event.rawText || '');
            updateBotMsg((msg) => ({
              text: parsed.explanation,
              payload: {
                ...parsed,
                model: event.model || msg.payload?.model,
                isStreaming: event.type !== 'done'
              },
              isStreaming: event.type !== 'done'
            }));
            return;
          }

          if (event.type === 'error') {
            throw new Error(event.error || 'Streaming request failed');
          }
        }
      );

    } catch (error) {
      console.error('[AIPanel] processAiRequest error:', error);

      let errorMsg = '⚠️ ';
      if (
        error.message.includes('Failed to fetch') ||
        error.message.includes('Network error') ||
        error.message.includes('ECONNREFUSED')
      ) {
        errorMsg += isLocalSelected
          ? 'Cannot reach the CodeGenie server (port 3000) or Ollama (port 11434). Make sure both are running.'
          : 'Cannot reach the CodeGenie server. Make sure it is running on port 3000.';
      } else {
        errorMsg += error.message;
      }

      updateBotMsg(() => ({
        text: errorMsg,
        payload: null,
        isStreaming: false,
        isError: true
      }));
    } finally {
      setIsAiLoading(false);
    }
  };

  /**
   * Simplified Live Parser for real-time UI updates.
   * Extracts code blocks and filenames from the accumulating text.
   */
  const liveParseResponse = (raw) => {
    let cleaned = raw.replace(/\r\n/g, '\n');
    
    // Extract <think> content
    let thinking = "";
    cleaned = cleaned.replace(/<think>([\s\S]*?)<\/think>/ig, (match, content) => {
      thinking = content.trim();
      return "";
    });

    const blockRegex = /```([a-zA-Z0-9_+-]*)[^\n]*\n([\s\S]*?)(?:```|$)/g;
    const fileBlocks = [];
    let lastIndex = 0;
    let explanation = "";

    let match;
    while ((match = blockRegex.exec(cleaned)) !== null) {
      const precedingText = cleaned.substring(lastIndex, match.index).trim();
      lastIndex = match.index + match[0].length;

      let lang = (match[1] || 'text').toLowerCase().trim();
      let code = match[2];

      // Handle incomplete code blocks
      const isComplete = match[0].endsWith('```');
      
      // Heuristic for filename in preceding text
      let filename = null;
      const lines = precedingText.split('\n');
      let cleanedPreceding = [];
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        const fnMatch = line.match(/(?:###|\*\*|\[)\s*([a-zA-Z0-9_.-]+\.[a-zA-Z0-9]+)\s*(?:###|\*\*|\])?/);
        if (fnMatch && !filename) {
          filename = fnMatch[1];
        } else {
          cleanedPreceding.push(lines[i]);
        }
      }
      
      const chunkText = cleanedPreceding.join('\n').trim();
      if (chunkText) explanation += (explanation ? '\n\n' : '') + chunkText;

      if (!filename) filename = `file_${fileBlocks.length + 1}.${lang === 'javascript' ? 'js' : lang}`;

      fileBlocks.push({ filename, language: lang, code, isComplete });
    }

    const remaining = cleaned.substring(lastIndex).trim();
    if (remaining) explanation += (explanation ? '\n\n' : '') + remaining;

    // Format explanation with HTML
    let formattedExplanation = explanation
      .replace(/\n\n/g, '<br/><br/>')
      .replace(/\n/g, '<br/>');

    if (thinking) {
      formattedExplanation = `
        <details class="thinking-details" open>
          <summary><i class="fas fa-brain"></i> AI Thinking Process</summary>
          <div class="thinking-content">${thinking.replace(/\n/g, '<br/>')}</div>
        </details>
      ` + formattedExplanation;
    }

    return { explanation: formattedExplanation || "Generating...", files: fileBlocks };
  };

  // ---------- Send ----------
  const handleSend = async () => {
    if ((!input.trim() && attachments.length === 0) || isAiLoading) return;

    let fullPrompt = input.trim();
    if (attachments.length > 0) {
      const fileContext = attachments.map(a => {
        const ext = a.name.split('.').pop();
        return `\n\n--- File: ${a.name} ---\n\`\`\`${ext}\n${a.content}\n\`\`\``;
      }).join('');
      fullPrompt = fullPrompt
        ? `${fullPrompt}\n\nHere are the files I'm sharing as context:${fileContext}`
        : `Analyze / work with these files I've shared:${fileContext}`;
    }

    const displayMsg = input.trim() || `📎 ${attachments.map(a => a.name).join(', ')}`;
    const attachedFiles = [...attachments];

    setInput('');
    setAttachments([]);
    addChatMessage('user', displayMsg, attachedFiles.length > 0 ? { type: 'files', files: attachedFiles.map(a => a.name) } : null);

    processAiRequest(fullPrompt);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const selectModel = (modelId) => {
    setSelectedModel(modelId);
    setModelPickerOpen(false);
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  };

  return (
    <div
      className={`ai-panel animate-slide-right ${dragActive ? 'drag-active' : ''}`}
      ref={dropZoneRef}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* ── DRAG OVERLAY ── */}
      {dragActive && (
        <div className="drag-overlay">
          <div className="drag-overlay-content">
            <i className="fas fa-cloud-upload-alt"></i>
            <p>Drop files to attach</p>
            <span>Supported: any text or code file (max 500 KB each)</span>
          </div>
        </div>
      )}

      {/* ── HEADER ── */}
      <div className="ai-header">
        <div className="ai-title">
          <i className="fas fa-sparkles"></i> CodeGenie Chat
          <div className="status-indicators">
            <div className={`status-dot ${systemStatus.server}`} title={`Server: ${systemStatus.server}`}></div>
            <div className={`status-dot ${systemStatus.ollama}`} title={`Ollama: ${systemStatus.ollama}`}></div>
          </div>
        </div>
        <div className="ai-actions">
          <button id="new-chat-btn" className="ai-action-btn" title="New Chat" onClick={clearChat}>
            <i className="fas fa-plus"></i>
          </button>
          <button className="ai-action-btn" title="Close Panel" onClick={() => setIsAiPanelOpen(false)}>
            <i className="fas fa-times"></i>
          </button>
        </div>
      </div>

      {/* ── MESSAGES ── */}
      <div className="chat-container">
        {chatHistory.length === 0 && (
          <div className="chat-empty-state">
            <div className="empty-state-icon">
              <i className="fas fa-robot"></i>
            </div>
            <h4>Welcome to CodeGenie AI</h4>
            <p>Ask questions, generate code, or <strong>drop files</strong> directly into the chat for context-aware assistance.</p>
            <div className="empty-state-hints">
              <div className="hint-chip"><i className="fas fa-cloud-upload-alt"></i> Drag & drop any file</div>
              <div className="hint-chip"><i className="fas fa-paperclip"></i> Click to attach</div>
              <div className="hint-chip"><i className="fas fa-microchip"></i> 9 AI models</div>
            </div>
          </div>
        )}

        {chatHistory.map((msg, idx) => (
          (() => {
            const messageModelMeta = AVAILABLE_MODELS.find(m => m.id === msg.payload?.model?.resolvedModel) || activeModelMeta;
            return (
          <div 
            key={idx} 
            className={`chat-bubble-group ${msg.role} ${msg.isStreaming ? 'is-streaming' : ''}`}
            is-streaming={msg.isStreaming ? "true" : "false"}
          >
            <div className="chat-role-indicator">
              <i className={msg.role === 'bot' ? 'fas fa-robot' : 'far fa-user'}></i>
              <span>{msg.role === 'bot' ? 'CodeGenie' : 'You'}</span>
              {msg.role === 'bot' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="model-tag" style={{ color: messageModelMeta.color }}>
                    {msg.payload?.model?.label || messageModelMeta.label}
                  </span>
                  {msg.payload?.isFallback && (
                    <span className="failover-badge" style={{
                      fontSize: '0.6rem',
                      background: 'rgba(245, 158, 11, 0.1)',
                      color: '#f59e0b',
                      padding: '2px 8px',
                      borderRadius: '12px',
                      border: '1px solid rgba(245, 158, 11, 0.3)',
                      fontWeight: '700',
                      letterSpacing: '0.5px',
                      textTransform: 'uppercase'
                    }}>
                      <i className="fas fa-bolt" style={{ fontSize: '0.55rem', marginRight: '4px' }}></i>
                      Smart-Failover
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="chat-bubble-content">
              {/* Attached files indicator (user messages) */}
              {msg.payload?.type === 'files' && (
                <div className="message-file-chips">
                  {msg.payload.files.map((fname, i) => (
                    <span key={i} className="message-file-chip">
                      <i className="fas fa-file-code"></i> {fname}
                    </span>
                  ))}
                </div>
              )}
              <div className="message-text" dangerouslySetInnerHTML={{ __html: msg.text }}></div>

              {/* Multi-file Rendering */}
              {msg.payload?.files && msg.payload.files.length > 0 ? (
                <div className="message-files-container">
                  {msg.payload.files.map((file, fIdx) => (
                    <div key={fIdx} className="ai-code-card animate-scale" style={{ animationDelay: `${fIdx * 0.1}s` }}>
                      <div className="code-card-header">
                        <span className="file-info">
                          <i className="fas fa-file-code"></i> {file.filename}
                        </span>
                        <div style={{display:'flex', gap:'8px'}}>
                          <button className="apply-trigger-btn" onClick={() => {
                            if (window.vscode) {
                              window.vscode.postMessage({ type: 'WRITE_FILE', filename: file.filename, code: file.code });
                            } else {
                              openComparison(file);
                            }
                          }}>
                            <i className="fas fa-magic"></i> {window.vscode ? 'Apply' : 'Review & Apply'}
                          </button>
                        </div>
                      </div>
                      <pre className="code-card-preview" style={{ maxHeight: '400px', overflowY: 'auto', whiteSpace: 'pre-wrap' }}>
                        <code>{file.code}</code>
                      </pre>
                    </div>
                  ))}
                </div>
              ) : (
                /* Legacy single file fallback */
                msg.payload?.code && (
                  <div className="ai-code-card animate-scale">
                    <div className="code-card-header">
                      <span className="file-info">
                        <i className="fas fa-file-code"></i> {msg.payload.filename}
                      </span>
                      <div style={{display:'flex', gap:'8px'}}>
                        <button className="apply-trigger-btn" onClick={() => {
                            if (window.vscode) {
                              window.vscode.postMessage({ type: 'WRITE_FILE', filename: msg.payload.filename, code: msg.payload.code });
                            } else {
                              openComparison(msg.payload);
                            }
                        }}>
                          <i className="fas fa-magic"></i> {window.vscode ? 'Apply' : 'Review & Apply'}
                        </button>
                      </div>
                    </div>
                    <pre className="code-card-preview" style={{ maxHeight: '400px', overflowY: 'auto', whiteSpace: 'pre-wrap' }}>
                      <code>{msg.payload.code}</code>
                    </pre>
                  </div>
                )
              )}
            </div>
          </div>
            );
          })()
        ))}

        {isAiLoading && !chatHistory.some(m => m.isStreaming) && (
          <div className="chat-bubble-group bot">
            <div className="chat-role-indicator">
              <i className="fas fa-robot"></i>
              <span>CodeGenie</span>
              <span className="model-tag" style={{ color: activeModelMeta.color }}>{activeModelMeta.label}</span>
            </div>
            <div className="chat-bubble-content">
              <Loader lines={3} />
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* ── INPUT AREA ── */}
      <div className="ai-input-wrapper">
        {/* Attachment Chips */}
        {attachments.length > 0 && (
          <div className="attachments-row">
            {attachments.map((att, i) => (
              <div key={i} className="file-chip">
                <i className="fas fa-file-code"></i>
                <span className="file-chip-name">{att.name}</span>
                <span className="file-chip-size">{formatFileSize(att.size)}</span>
                <button className="file-chip-remove" onClick={() => removeAttachment(att.name)} title="Remove">
                  <i className="fas fa-times"></i>
                </button>
              </div>
            ))}
          </div>
        )}

        <div
          className={`input-box-container ${inputDragActive ? 'drag-over' : ''}`}
          onDragEnter={(e) => handleInputDrag(e, true)}
          onDragOver={(e) => handleInputDrag(e, true)}
          onDragLeave={(e) => handleInputDrag(e, false)}
          onDrop={handleDrop}
        >
          <textarea
            ref={textareaRef}
            placeholder="Ask AI… (Ctrl+L)  |  Drop files or click 📎 to attach"
            rows="1"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <div className="input-actions">
            {/* Attach button */}
            <button
              className="context-btn"
              title="Attach files"
              onClick={() => fileInputRef.current?.click()}
            >
              <i className="fas fa-paperclip"></i>
              <span>Attach</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              style={{ display: 'none' }}
              onChange={(e) => { processFiles(e.target.files); e.target.value = ''; }}
            />

            <button
              id="send-chat-btn"
              className={`send-action ${(input.trim() || attachments.length > 0) ? 'active' : ''}`}
              onClick={handleSend}
              disabled={isAiLoading || (!input.trim() && attachments.length === 0)}
            >
              <i className="fas fa-arrow-up"></i>
            </button>
          </div>
        </div>

        {/* Footer: model selector */}
        <div className="ai-footer-info" ref={modelPickerRef}>
          <button
            id="model-picker-btn"
            className="model-selector-btn"
            onClick={() => setModelPickerOpen(prev => !prev)}
            title="Switch AI model"
          >
            <i className={activeModelMeta.icon} style={{ color: activeModelMeta.color }}></i>
            <span>{activeModelMeta.label}</span>
            <i className={`fas fa-chevron-${modelPickerOpen ? 'down' : 'up'} chevron-icon`}></i>
          </button>
          <span>© CodeGenie 2026</span>

          {/* Model Picker Popover */}
          {modelPickerOpen && (
            <div className="model-picker-popover">
              <div className="model-picker-header">
                <i className="fas fa-microchip"></i> Select AI Model
              </div>
              <div style={{ maxHeight: '320px', overflowY: 'auto' }}>
                <div className="model-picker-section-label">✨ Smart</div>
                {AVAILABLE_MODELS.filter(m => m.type === 'auto').map(model => (
                  <button
                    key={model.id}
                    className={`model-picker-item ${selectedModel === model.id ? 'selected' : ''}`}
                    onClick={() => selectModel(model.id)}
                  >
                    <div className="model-item-icon" style={{ background: model.color + '22', color: model.color }}>
                      <i className={model.icon}></i>
                    </div>
                    <div className="model-item-info">
                      <strong>{model.label}</strong>
                      <span>{model.description}</span>
                    </div>
                    {selectedModel === model.id && <i className="fas fa-check check-icon"></i>}
                  </button>
                ))}
                <div className="model-picker-section-label">☁️ Cloud Models</div>
                {AVAILABLE_MODELS.filter(m => m.type === 'cloud').map(model => (
                  <button
                    key={model.id}
                    className={`model-picker-item ${selectedModel === model.id ? 'selected' : ''}`}
                    onClick={() => selectModel(model.id)}
                  >
                    <div className="model-item-icon" style={{ background: model.color + '22', color: model.color }}>
                      <i className={model.icon}></i>
                    </div>
                    <div className="model-item-info">
                      <strong>{model.label}</strong>
                      <span>{model.description}</span>
                    </div>
                    {selectedModel === model.id && <i className="fas fa-check check-icon"></i>}
                  </button>
                ))}
                <div className="model-picker-section-label">🖥️ Local Models (Ollama)</div>
                {AVAILABLE_MODELS.filter(m => m.type === 'local').map(model => (
                  <button
                    key={model.id}
                    className={`model-picker-item ${selectedModel === model.id ? 'selected' : ''}`}
                    onClick={() => selectModel(model.id)}
                  >
                    <div className="model-item-icon" style={{ background: model.color + '22', color: model.color }}>
                      <i className={model.icon}></i>
                    </div>
                    <div className="model-item-info">
                      <strong>{model.label}</strong>
                      <span>{model.description}</span>
                    </div>
                    {selectedModel === model.id && <i className="fas fa-check check-icon"></i>}
                  </button>
                ))}
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIPanel;
