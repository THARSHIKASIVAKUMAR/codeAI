import React from 'react';
import { useAppContext } from '../../context/AppContext';
import './StatusBar.css';

const StatusBar = () => {
  const { activeFile } = useAppContext();

  return (
    <div className="status-bar animate-fade">
      <div className="status-left">
        <div className="status-item git-status">
          <i className="fas fa-code-branch"></i>
          <span>main*</span>
        </div>
        <div className="status-item sync-status">
          <i className="fas fa-cloud-upload-alt"></i>
          <span>Synced</span>
        </div>
      </div>
      
      <div className="status-right">
        {activeFile && (
          <div className="status-item">
            <span>Spaces: 2</span>
          </div>
        )}
        <div className="status-icon">
          <i className="fas fa-bell"></i>
        </div>
      </div>
    </div>
  );
};

export default StatusBar;
