import React, { useState, useRef, useEffect } from 'react';
import { useAppContext } from '../../context/AppContext';
import { executeCommand } from '../../services/api';
import './TerminalPanel.css';

const TerminalPanel = () => {
  const [history, setHistory] = useState([
    { type: 'system', content: 'CodeGenie AI Integrated Terminal v4.0' },
    { type: 'system', content: 'Copyright (c) CodeGenie Corporation. All rights reserved.' },
    { type: 'system', content: '' }
  ]);
  const [command, setCommand] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const terminalEndRef = useRef(null);
  const inputRef = useRef(null);
  
  const currentPath = 'C:\\CodeGenie\\Project>';

  const scrollToBottom = () => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'auto' });
  };

  const { executionResult } = useAppContext();

  // Listen for Code Execution Results from the "Run Code" button
  useEffect(() => {
    if (!executionResult) return;

    try {
      if (typeof executionResult === 'string') {
        setHistory(prev => [
          ...prev, 
          { type: 'system', content: `[EXECUTION RESULT]` },
          ...executionResult.split('\n').map(line => ({ type: 'output', content: String(line) })),
          { type: 'system', content: '' }
        ]);
      } else if (executionResult.result || (executionResult.success && executionResult.output)) {
        const outputRaw = executionResult.result || executionResult.output || '';
        const output = typeof outputRaw === 'string' ? outputRaw : JSON.stringify(outputRaw, null, 2);
        
        setHistory(prev => [
          ...prev, 
          { type: 'system', content: `[EXECUTION RESULT]` },
          ...output.split('\n').map(line => ({ type: 'output', content: String(line) })),
          { type: 'system', content: '' }
        ]);
      } else if (executionResult.error) {
        const errorMsg = typeof executionResult.error === 'string' ? executionResult.error : JSON.stringify(executionResult.error);
        setHistory(prev => [
          ...prev, 
          { type: 'error', content: `[EXECUTION ERROR] ${errorMsg}` },
          { type: 'system', content: '' }
        ]);
      }
    } catch (err) {
      console.error('Failed to parse execution result:', err);
      setHistory(prev => [...prev, { type: 'error', content: 'Fatal UI Error: Failed to render execution result.' }]);
    }
  }, [executionResult]);

  useEffect(() => {
    scrollToBottom();
  }, [history]);

  const handleCommandSubmit = async (e) => {
    e.preventDefault();
    const cmd = command.trim();
    if (!cmd) return;
    
    if (cmd.toLowerCase() === 'clear' || cmd.toLowerCase() === 'cls') {
      setHistory([]);
      setCommand('');
      return;
    }

    setHistory(prev => [...prev, { type: 'input', content: `${currentPath} ${cmd}` }]);
    setCommand('');
    setIsExecuting(true);

    try {
      const result = await executeCommand(cmd);
      const outputRaw = result.output || '';
      const output = typeof outputRaw === 'string' ? outputRaw : JSON.stringify(outputRaw, null, 2);
      const lines = output.split('\n');
      const formattedLines = lines.map(line => ({ 
        type: result.success ? 'output' : 'error', 
        content: String(line) 
      }));
      setHistory(prev => [...prev, ...formattedLines]);
    } catch (error) {
      setHistory(prev => [...prev, { type: 'error', content: `Error: Could not connect to host shell. ${error.message}` }]);
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <div className="terminal-panel" onClick={() => inputRef.current?.focus()}>
      <div className="terminal-history">
        {history.map((line, idx) => (
          <div key={idx} className="terminal-line-row">
            {line.content && String(line.content).trim() ? (
              <div className={`terminal-line ${line.type || 'system'}`}>
                {String(line.content)}
              </div>
            ) : (
              <div className="terminal-line-break"></div>
            )}
          </div>
        ))}
      </div>
      
      <form className="terminal-input-row" onSubmit={handleCommandSubmit}>
        <span className="terminal-prompt">{currentPath}</span>
        <input
          ref={inputRef}
          type="text"
          className="terminal-input"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          disabled={isExecuting}
          autoFocus
          spellCheck="false"
          autoComplete="off"
        />
      </form>
      <div ref={terminalEndRef} />
    </div>
  );
};

export default TerminalPanel;
