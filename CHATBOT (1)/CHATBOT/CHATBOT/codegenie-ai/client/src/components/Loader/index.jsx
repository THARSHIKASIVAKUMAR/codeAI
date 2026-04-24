import React from 'react';
import './Loader.css';

export const SkeletonLoader = ({ lines = 3 }) => {
  return (
    <div className="skeleton-container animate-fade">
      {[...Array(lines)].map((_, i) => (
        <div 
          key={i} 
          className="skeleton-line" 
          style={{ width: `${Math.floor(Math.random() * 40) + 60}%` }}
        ></div>
      ))}
    </div>
  );
};

export const PulseLoader = () => (
  <div className="pulse-container">
    <div className="pulse-dot"></div>
    <div className="pulse-dot"></div>
    <div className="pulse-dot"></div>
  </div>
);

const Loader = ({ type = 'skeleton', lines = 3 }) => {
  if (type === 'skeleton') return <SkeletonLoader lines={lines} />;
  return <PulseLoader />;
};

export default Loader;
