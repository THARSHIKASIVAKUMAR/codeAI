import React from 'react';
import { DiffEditor } from '@monaco-editor/react';
import { useAppContext } from '../../context/AppContext';
import './ComparisonView.css';

const ComparisonView = ({ original, suggested, filename, onAccept, onCancel }) => {
  const { theme } = useAppContext();

  return (
    <div className="comparison-overlay animate-fade">
      <div className="comparison-modal animate-scale">
        <div className="comparison-header">
          <div className="comparison-info">
            <i className="fas fa-code-compare"></i>
            <span>Review Changes: <b>{filename}</b></span>
          </div>
          <button className="close-btn" onClick={onCancel}>
            <i className="fas fa-times"></i>
          </button>
        </div>
        
        <div className="comparison-body">
          <DiffEditor
            height="100%"
            language="javascript"
            original={original}
            modified={suggested}
            theme="vs-dark"
            options={{
              renderSideBySide: true,
              readOnly: true,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              fontSize: 14,
              fontFamily: 'Fira Code',
            }}
          />
        </div>

        <div className="comparison-footer">
          <button className="cancel-btn" onClick={onCancel}>Discard</button>
          <button className="accept-btn" onClick={onAccept}>
            <i className="fas fa-check"></i> Accept Changes
          </button>
        </div>
      </div>
    </div>
  );
};

export default ComparisonView;
