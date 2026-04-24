import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

import { AppProvider } from './context/AppContext.jsx'

console.log('Mounting CodeGenie AI...');
const root = document.getElementById('root');
if (!root) console.error('CRITICAL: Root element not found!');

console.log('main.jsx: Rendering application...');
createRoot(root).render(
  <StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </StrictMode>,
)
