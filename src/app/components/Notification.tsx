import React, { useEffect } from 'react';

interface NotificationProps {
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  onClose: () => void;
}

export function Notification({ message, type, onClose }: NotificationProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 4000);

    return () => clearTimeout(timer);
  }, [onClose]);

  const styles = {
    success: {
      bg: 'bg-emerald-50 dark:bg-emerald-900/30',
      border: 'border-emerald-200 dark:border-emerald-800',
      text: 'text-emerald-800 dark:text-emerald-200',
      icon: 'check_circle',
      iconColor: 'text-emerald-600 dark:text-emerald-400'
    },
    error: {
      bg: 'bg-red-50 dark:bg-red-900/30',
      border: 'border-red-200 dark:border-red-800',
      text: 'text-red-800 dark:text-red-200',
      icon: 'cancel',
      iconColor: 'text-red-600 dark:text-red-400'
    },
    warning: {
      bg: 'bg-amber-50 dark:bg-amber-900/30',
      border: 'border-amber-200 dark:border-amber-800',
      text: 'text-amber-800 dark:text-amber-200',
      icon: 'warning',
      iconColor: 'text-amber-600 dark:text-amber-400'
    },
    info: {
      bg: 'bg-blue-50 dark:bg-blue-900/30',
      border: 'border-blue-200 dark:border-blue-800',
      text: 'text-blue-800 dark:text-blue-200',
      icon: 'info',
      iconColor: 'text-blue-600 dark:text-blue-400'
    }
  };

  const style = styles[type];

  return (
    <div className={`fixed top-6 right-6 z-50 ${style.bg} ${style.border} border rounded-lg shadow-lg p-4 min-w-[320px] max-w-md animate-slide-in-right`}>
      <div className="flex items-start gap-3">
        <span className={`material-symbols-outlined ${style.iconColor} text-[24px] shrink-0`}>
          {style.icon}
        </span>
        <div className="flex-1">
          <p className={`text-sm ${style.text}`} style={{ fontWeight: 600 }}>
            {message}
          </p>
        </div>
        <button 
          onClick={onClose}
          className={`${style.text} hover:opacity-70 transition-opacity shrink-0`}
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>
      {/* Progress bar */}
      <div className="mt-3 h-1 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
        <div className={`h-full ${type === 'success' ? 'bg-emerald-500' : type === 'error' ? 'bg-red-500' : type === 'warning' ? 'bg-amber-500' : 'bg-blue-500'} animate-progress`}></div>
      </div>
    </div>
  );
}
