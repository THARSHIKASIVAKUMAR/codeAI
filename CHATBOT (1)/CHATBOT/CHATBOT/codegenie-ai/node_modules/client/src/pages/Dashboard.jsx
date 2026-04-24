import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Code2, 
  Zap, 
  Settings, 
  Plus, 
  FolderGit2, 
  Cpu, 
  ShieldCheck,
  ArrowRight
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import Header from '../components/Header/Header';
import Footer from '../components/Footer/Footer';
import './Home.css'; // Reusing some base layout styles

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, projects, selectedModel } = useAppContext();
  const [stats, setStats] = useState({ projects: 0, models: 9, uptime: '99.9%' });

  useEffect(() => {
    setStats(prev => ({ ...prev, projects: projects.length }));
  }, [projects]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      minHeight: '100vh',
      width: '100vw',
      overflowY: 'auto',
      overflowX: 'hidden'
    }}>
      <Header />
      
      <main className="dashboard-root" style={{ 
        padding: '2rem', 
        maxWidth: '1200px', 
        margin: '0 auto', 
        width: '100%',
        minHeight: '80vh'
      }}>
        <motion.div 
          className="welcome-section"
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          style={{ marginBottom: '3rem' }}
        >
          <h1 style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '0.5rem' }}>
            Welcome back, <span className="gradient-text">{user?.username || 'Architect'}</span>
          </h1>
          <p style={{ color: '#94a3b8' }}>CodeGenie AI is ready for your next innovation.</p>
        </motion.div>

        <motion.div 
          className="stats-grid"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', 
            gap: '2rem',
            marginBottom: '3.5rem'
          }}
        >
          <StatCard icon={<FolderGit2 size={24} />} label="Total Projects" value={stats.projects} color="var(--accent-blue)" />
          <StatCard icon={<Cpu size={24} />} label="Active AI Models" value={stats.models} color="var(--accent-purple)" />
          <StatCard icon={<ShieldCheck size={24} />} label="System Integrity" value={stats.uptime} color="var(--accent-green)" />
          <motion.div 
            variants={itemVariants}
            className="action-card" 
            onClick={() => navigate('/workspace')}
          >
             <div className="action-icon" style={{ background: 'rgba(255,255,255,0.1)', padding: '12px', borderRadius: '50%', marginBottom: '8px' }}>
                <Plus size={28} />
             </div>
             <span>Deploy New Code</span>
          </motion.div>
        </motion.div>

        <div className="dashboard-content" style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', 
          gap: '2rem' 
        }}>
          {/* Projects List */}
          <motion.section variants={itemVariants} initial="hidden" animate="visible" className="glass-panel">
            <div className="panel-header">
              <h3><FolderGit2 size={18} /> Recent Projects</h3>
              <button className="text-btn">View All</button>
            </div>
            <div className="project-list">
              {projects.length === 0 ? (
                <div className="empty-state">
                   <p>No projects found. Launch the workspace to create your first one.</p>
                   <button onClick={() => navigate('/workspace')} className="primary-btn">Start Coding</button>
                </div>
              ) : (
                projects.map(p => (
                  <div key={p._id} className="project-item" onClick={() => navigate('/workspace')}>
                    <div className="project-info">
                       <Code2 size={20} />
                       <div>
                         <strong>{p.name}</strong>
                         <span>Last updated 2h ago</span>
                       </div>
                    </div>
                    <ArrowRight size={16} />
                  </div>
                ))
              )}
            </div>
          </motion.section>

          {/* Model Health / Sidebar */}
          <motion.section variants={itemVariants} initial="hidden" animate="visible" className="glass-panel">
            <div className="panel-header">
              <h3><Zap size={18} /> Active Engine</h3>
            </div>
            <div className="model-status">
              <div className="active-pill">
                <div className="pulse-dot"></div>
                {selectedModel.toUpperCase()}
              </div>
              <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '1rem' }}>
                Balanced mode active. Ready for high-precision generation.
              </p>
              <hr style={{ margin: '1.5rem 0', borderColor: 'rgba(255,255,255,0.05)' }} />
              <button className="secondary-btn w-full" onClick={() => navigate('/workspace')}>
                <Settings size={14} /> Reconfigure Engine
              </button>
            </div>
          </motion.section>
        </div>
      </main>

      <Footer />
    </div>
  );
};

const StatCard = ({ icon, label, value, color }) => {
  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };

  return (
    <motion.div 
      className="stat-card"
      variants={itemVariants}
      whileHover={{ scale: 1.03, translateY: -5 }}
      whileTap={{ scale: 0.98 }}
      style={{
        borderTop: `2px solid ${color}`
      }}
    >
      <div 
        className="stat-icon" 
        style={{ 
          background: `linear-gradient(135deg, ${color}22, ${color}11)`, 
          color,
          boxShadow: `0 0 15px ${color}44`
        }}
      >
        {icon}
      </div>
      <div className="stat-data">
        <span className="stat-value">{value}</span>
        <span className="stat-label">{label}</span>
      </div>
      <div className="glow-sphere" style={{
        position: 'absolute', top: '-50%', right: '-50%', width: '150px', height: '150px',
        background: `radial-gradient(circle, ${color}33 0%, transparent 70%)`,
        zIndex: 0, pointerEvents: 'none', filter: 'blur(20px)'
      }}></div>
    </motion.div>
  );
};

export default Dashboard;
