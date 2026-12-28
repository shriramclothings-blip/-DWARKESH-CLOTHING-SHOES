import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { StoreProvider } from './context/StoreContext';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <StoreProvider>
          <App />
          <Toaster
            position="top-center"
            toastOptions={{
              duration: 2800,
              style: {
                background: '#0F2A47',
                color: '#F5F1E8',
                border: '1px solid #B89347',
                fontFamily: "'Space Grotesk', system-ui, sans-serif",
                fontSize: '13px',
                fontWeight: 600,
              },
            }}
          />
        </StoreProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
