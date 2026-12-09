import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ensureSeed } from './auth';
import './styles.css';
ensureSeed().then(() => createRoot(document.getElementById('root')).render(<App />));
