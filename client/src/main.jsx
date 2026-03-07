import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { initMotionMode } from './config/motion.js';
import { initHeaderSize } from './config/header.js';
import { installPerfBridge } from './perf/index.js';
import './i18n/index.js';
import './styles/tokens.css';

initMotionMode();
initHeaderSize();
installPerfBridge();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
