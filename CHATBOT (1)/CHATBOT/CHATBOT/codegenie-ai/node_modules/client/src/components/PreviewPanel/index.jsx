import React, { useEffect, useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import './PreviewPanel.css';

const PreviewPanel = () => {
  const { previewContent } = useAppContext();

  return (
    <div className="preview-panel">
      <div className="preview-header">
        <div className="preview-url">
          <i className="fas fa-globe"></i>
          <span>localhost:3000</span>
        </div>
        <div className="preview-actions">
          <i className="fas fa-redo" onClick={() => setSrcDoc(prev => prev + ' ')}></i>
          <i className="fas fa-external-link-alt"></i>
        </div>
      </div>
      <div className="preview-container">
        <iframe
          title="Live Preview"
          srcDoc={previewContent}
          sandbox="allow-scripts"
          frameBorder="0"
          width="100%"
          height="100%"
          className="preview-iframe"
        />
      </div>
    </div>
  );
};

export default PreviewPanel;
