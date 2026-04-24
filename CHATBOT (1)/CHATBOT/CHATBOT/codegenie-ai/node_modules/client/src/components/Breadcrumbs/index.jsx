import React from 'react';
import { useAppContext } from '../../context/AppContext';
import './Breadcrumbs.css';

const Breadcrumbs = () => {
  const { activeFile, files, activeFileId } = useAppContext();
  const activeFileObj = files.find(f => f.id === activeFileId);

  if (!activeFileObj) return null;

  // Simulate path segments
  const segments = ['src', 'workspace', activeFileObj.name];

  return (
    <div className="breadcrumbs-bar animate-fade">
      {segments.map((seg, idx) => (
        <React.Fragment key={idx}>
          <div className="breadcrumb-item">
            {idx === segments.length - 1 && <i className={activeFile.icon} style={{color: activeFile.color, fontSize: '0.85rem'}}></i>}
            <span>{seg}</span>
          </div>
          {idx < segments.length - 1 && <i className="fas fa-chevron-right separator"></i>}
        </React.Fragment>
      ))}
    </div>
  );
};

export default Breadcrumbs;
