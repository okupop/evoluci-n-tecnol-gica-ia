import React, { useState, createContext, useContext, useCallback, ReactNode, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { Icon } from './Icon';

// Types and Context
interface ToastMessage {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface ToastContextType {
  addToast: (message: string, type?: ToastMessage['type']) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

// Hook
export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast debe usarse dentro de un ToastProvider');
  }
  return context;
};

// Single Toast Component
const Toast: React.FC<{ toast: ToastMessage; onClose: () => void }> = ({ toast, onClose }) => {
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    const fadeOutTimer = setTimeout(() => {
      setIsFadingOut(true);
    }, 4700); // Empezar a desvanecer antes de eliminar

    const removeTimer = setTimeout(() => {
      onClose();
    }, 5000); // Eliminar después de 5s

    return () => {
      clearTimeout(fadeOutTimer);
      clearTimeout(removeTimer);
    };
  }, [onClose]);

  const typeClasses = {
    success: 'bg-green-600 border-green-700',
    error: 'bg-red-600 border-red-700',
    info: 'bg-blue-600 border-blue-700',
  };

  const icons = {
    success: 'check',
    error: 'error',
    info: 'info',
  };
  
  return (
    <div
      className={`flex items-start p-4 rounded-lg shadow-2xl w-full max-w-sm text-white border-b-4 ${typeClasses[toast.type]} transition-all duration-300 ${isFadingOut ? 'opacity-0 translate-x-4' : 'opacity-100 translate-x-0'}`}
      role="alert"
    >
      <div className="flex-shrink-0">
        <Icon name={icons[toast.type]} className="w-6 h-6" />
      </div>
      <div className="ml-3 flex-1">
        <p className="text-sm font-medium">{toast.message}</p>
      </div>
      <button onClick={onClose} className="ml-4 flex-shrink-0 p-1 rounded-full hover:bg-white/20 transition-colors">
        <Icon name="close" className="w-5 h-5" />
      </button>
    </div>
  );
};


// Toast Container
const ToastContainer: React.FC<{ toasts: ToastMessage[]; removeToast: (id: number) => void }> = ({ toasts, removeToast }) => {
  const portalRoot = document.body;
  if (!portalRoot) return null;

  return ReactDOM.createPortal(
    <div className="fixed top-5 right-5 z-[99999] space-y-3 w-full max-w-sm">
      {toasts.map(toast => (
        <Toast key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
      ))}
    </div>,
    portalRoot
  );
};

// Provider
export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((message: string, type: ToastMessage['type'] = 'info') => {
    const id = Date.now();
    setToasts(prevToasts => [...prevToasts, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts(prevToasts => prevToasts.filter(toast => toast.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </ToastContext.Provider>
  );
};
