import React from 'react';
import Editor from '@monaco-editor/react';
import { useAppContext } from '../../context/AppContext';
import './CodeEditor.css';

const CodeEditor = () => {
  const { activeFile, updateFileContent } = useAppContext();

  if (!activeFile) {
    return (
      <div className="editor-container empty-state">
        <i className="fas fa-file-code"></i>
        <p>Select a file to start coding</p>
      </div>
    );
  }

  const handleEditorChange = (value) => {
    updateFileContent(activeFile.id, value);
  };

  const monacoLanguage = activeFile.type || 'javascript';

  return (
    <div className="editor-container">
      <div className="editor-header">
        <div className="tabs">
          <div className="tab active">
            <i className={activeFile.icon} style={{color: activeFile.color}}></i> 
            {activeFile.name}
          </div>
        </div>
        <button className="copy-btn" onClick={() => navigator.clipboard.writeText(activeFile.content)}>
          <i className="far fa-copy"></i> COPY
        </button>
      </div>
      
      <div className="code-wrapper monaco-wrapper">
        <Editor
          height="100%"
          language={monacoLanguage}
          theme="vs-dark"
          value={activeFile.content}
          onChange={handleEditorChange}
          options={{
            minimap: { enabled: true },
            fontSize: 14,
            fontFamily: "'Fira Code', monospace",
            wordWrap: "on",
            padding: { top: 16 },
            scrollBeyondLastLine: false,
            smoothScrolling: true,
            cursorBlinking: "smooth",
            cursorSmoothCaretAnimation: "on",
            formatOnType: true,
          }}
          loading={
            <div className="monaco-loading">
              <i className="fas fa-circle-notch fa-spin"></i> Loading Monaco Editor...
            </div>
          }
        />
      </div>
    </div>
  );
};

export default CodeEditor;
