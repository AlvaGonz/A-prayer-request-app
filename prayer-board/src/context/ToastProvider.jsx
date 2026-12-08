import React, { useState, useCallback } from 'react';
import ToastContainer from '../components/ui/ToastContainer';
import { ToastContext } from './ToastContext';

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info', duration = 4000) => {
    // Generate unique ID without relying on crypto just in case
    const id = Date.now().toString(36) + Math.random().toString(36).substring(2);

    // Errors stay until dismissed; everything else times out. Cap the stack so
    // a burst of messages cannot bury the page.
    const effectiveDuration = (type === 'error' || type === 'warning') ? 0 : duration;
    const newToast = { id, message, type, duration: effectiveDuration };
    setToasts(prev => [...prev, newToast].slice(-3));

    if (effectiveDuration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, effectiveDuration);
    }
  }, [removeToast]);

  return (
    <ToastContext.Provider value={{ showToast, removeToast }}>
      {children}
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </ToastContext.Provider>
  );
};

