import React, { useCallback, useContext } from 'react';
import { Toaster, toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { ToastContext } from './ToastContext';
import ThemeContext from './ThemeContext';

/**
 * Keeps the app's showToast contract, now backed by Sonner.
 * Errors and warnings stay until dismissed; routine messages time out.
 */
export const ToastProvider = ({ children }) => {
  const theme = useContext(ThemeContext)?.theme || 'dark';
  const { t } = useTranslation();

  const removeToast = useCallback((id) => toast.dismiss(id), []);

  const showToast = useCallback((message, type = 'info', duration) => {
    const options = {
      duration: duration ?? ((type === 'error' || type === 'warning') ? Infinity : 4000),
    };
    switch (type) {
      case 'success': return toast.success(message, options);
      case 'error': return toast.error(message, options);
      case 'warning': return toast.warning(message, options);
      default: return toast.info(message, options);
    }
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, removeToast }}>
      {children}
      <Toaster
        theme={theme}
        position="bottom-center"
        richColors
        closeButton
        visibleToasts={3}
        containerAriaLabel={t('notifications.containerAria')}
        offset="calc(24px + env(safe-area-inset-bottom, 0px))"
        mobileOffset="calc(16px + env(safe-area-inset-bottom, 0px))"
        toastOptions={{
          style: {
            background: 'var(--color-paper-2)',
            color: 'var(--color-ink)',
            border: '1px solid var(--color-rule)',
            fontFamily: 'var(--font-body)',
          },
        }}
      />
    </ToastContext.Provider>
  );
};
