import React from 'react';
import './Footer.css';

const Footer = () => {
  return (
    <footer className="codegenie-footer">
      <div className="status-left">
        <div className="status-item">
          <i className="fas fa-code-branch"></i> <span>main*</span>
        </div>
        <div className="status-item" style={{ color: '#ff7b72' }}>
          <i className="fas fa-times-circle"></i> <span>0</span>
        </div>
      </div>
      <div className="status-right">
        <div className="status-item">UTF-8</div>
        <div className="status-item" title="AI Engine Status">
          <i className="fas fa-microchip"></i> <span>CodeGenie Active</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
