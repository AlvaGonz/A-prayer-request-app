import React from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import './ToastContainer.css';

const ToastContainer = ({ toasts, removeToast }) => {
  const { t } = useTranslation();
  return (
    // Each toast owns its announcement role; a live region here would speak twice.
    <div className="global-toast-container">
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon = getIconForType(toast.type);
          const urgent = toast.type === 'error' || toast.type === 'warning';

          return (
            <m.div
              key={toast.id}
              initial={{ opacity: 0, y: 50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25, bounce: 0 }}
              className={`toast-notification toast-${toast.type}`}
              role={urgent ? 'alert' : 'status'}
            >
              <div className="toast-icon-wrapper">
                <Icon size={20} className="toast-icon" />
              </div>

              <div className="toast-content">
                <p className="toast-message">{toast.message}</p>
              </div>

              <button
                className="toast-close"
                onClick={() => removeToast(toast.id)}
                aria-label={t('common.closeNotification')}
              >
                <X size={16} />
              </button>
            </m.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

const getIconForType = (type) => {
  switch (type) {
    case 'success':
      return CheckCircle2;
    case 'error':
    case 'warning':
      return AlertCircle;
    case 'info':
    default:
      return Info;
  }
};

export default ToastContainer;
