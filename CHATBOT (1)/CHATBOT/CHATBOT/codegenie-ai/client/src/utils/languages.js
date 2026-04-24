const languageMap = {
  // Web & UI
  'js': { id: 'javascript', icon: 'fab fa-js', color: '#f7df1e' },
  'jsx': { id: 'javascript', icon: 'fab fa-react', color: '#61dafb' },
  'ts': { id: 'typescript', icon: 'fas fa-code', color: '#3178c6' },
  'tsx': { id: 'typescript', icon: 'fab fa-react', color: '#3178c6' },
  'html': { id: 'html', icon: 'fab fa-html5', color: '#e34f26' },
  'css': { id: 'css', icon: 'fab fa-css3-alt', color: '#264de4' },
  'scss': { id: 'scss', icon: 'fab fa-sass', color: '#cc6699' },
  'less': { id: 'less', icon: 'fab fa-less', color: '#1d365d' },
  'json': { id: 'json', icon: 'fas fa-code', color: '#fbc02d' },
  'vue': { id: 'vue', icon: 'fab fa-vuejs', color: '#42b883' },
  'svelte': { id: 'svelte', icon: 'fas fa-code', color: '#ff3e00' },
  
  // Scripting & Data
  'py': { id: 'python', icon: 'fab fa-python', color: '#3776ab' },
  'rb': { id: 'ruby', icon: 'fab fa-gem', color: '#cc342d' },
  'php': { id: 'php', icon: 'fab fa-php', color: '#777bb4' },
  'sh': { id: 'shell', icon: 'fas fa-terminal', color: '#4eaa25' },
  'bash': { id: 'shell', icon: 'fas fa-terminal', color: '#4eaa25' },
  'pl': { id: 'perl', icon: 'fas fa-code', color: '#0073a1' },
  'r': { id: 'r', icon: 'fab fa-r-project', color: '#276bca' },
  'lua': { id: 'lua', icon: 'fas fa-moon', color: '#000080' },
  'ps1': { id: 'powershell', icon: 'fas fa-terminal', color: '#012456' },
  
  // Backend & Systems
  'java': { id: 'java', icon: 'fab fa-java', color: '#007396' },
  'cpp': { id: 'cpp', icon: 'fas fa-code', color: '#00599c' },
  'cc': { id: 'cpp', icon: 'fas fa-code', color: '#00599c' },
  'c': { id: 'c', icon: 'fas fa-code', color: '#a8b9cc' },
  'h': { id: 'cpp', icon: 'fas fa-code', color: '#a8b9cc' },
  'cs': { id: 'csharp', icon: 'fas fa-code', color: '#239120' },
  'go': { id: 'go', icon: 'fab fa-golang', color: '#00add8' },
  'rs': { id: 'rust', icon: 'fab fa-rust', color: '#dea584' },
  'swift': { id: 'swift', icon: 'fab fa-swift', color: '#ffac45' },
  'kt': { id: 'kotlin', icon: 'fas fa-code', color: '#7f52ff' },
  'dart': { id: 'dart', icon: 'fas fa-bullseye', color: '#00d2b8' },
  'scala': { id: 'scala', icon: 'fas fa-code', color: '#de3423' },
  'hs': { id: 'haskell', icon: 'fas fa-code', color: '#5e5086' },
  'asm': { id: 'assembly', icon: 'fas fa-microchip', color: '#6e6e6e' },
  
  // Data, Config & Docs
  'md': { id: 'markdown', icon: 'fab fa-markdown', color: '#083fa1' },
  'yaml': { id: 'yaml', icon: 'fas fa-file-code', color: '#cb171e' },
  'yml': { id: 'yaml', icon: 'fas fa-file-code', color: '#cb171e' },
  'xml': { id: 'xml', icon: 'fas fa-code', color: '#ff6600' },
  'sql': { id: 'sql', icon: 'fas fa-database', color: '#336791' },
  'dockerfile': { id: 'dockerfile', icon: 'fab fa-docker', color: '#2496ed' },
  'dockerignore': { id: 'plaintext', icon: 'fab fa-docker', color: '#2496ed' },
  'gitignore': { id: 'plaintext', icon: 'fab fa-git-alt', color: '#f05032' },
  'env': { id: 'plaintext', icon: 'fas fa-key', color: '#fbc02d' },
};

export const getLanguageMeta = (filename) => {
  if (!filename) return { id: 'plaintext', icon: 'fas fa-file', color: '#94a3b8' };
  
  // Special handling for Dockerfile, .gitignore, .env etc.
  const lowerName = filename.toLowerCase();
  if (lowerName === 'dockerfile') return languageMap['dockerfile'];
  if (lowerName === '.dockerignore') return languageMap.dockerignore;
  if (lowerName === '.gitignore') return languageMap.gitignore;
  if (lowerName === '.env') return languageMap.env;

  const segments = filename.split('.');
  if (segments.length === 1) return { id: 'plaintext', icon: 'fas fa-file', color: '#94a3b8' };
  
  const ext = segments.pop().toLowerCase();
  return languageMap[ext] || { id: 'plaintext', icon: 'fas fa-file', color: '#94a3b8' };
};

export default languageMap;
