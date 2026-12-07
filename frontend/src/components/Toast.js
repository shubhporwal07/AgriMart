'use client';
import { useEffect } from 'react';
import { X, Check, AlertCircle, Info } from 'lucide-react';
import { motion } from 'framer-motion';
import { toastVariants, iconTap } from '../utils/motion';

export default function Toast({ message, type = 'error', show = true, onClose }) {
  useEffect(() => {
    if (!show || !message) return undefined;
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [message, onClose, show]);

  if (!show || !message) return null;

  const tones = {
    error: {
      border: 'border-rose-500/35',
      badge: 'bg-rose-500 text-white',
    },
    success: {
      border: 'border-white/10',
      badge: 'bg-emerald-500 text-white',
    },
    info: {
      border: 'border-white/10',
      badge: 'bg-[#FF9F43] text-[#0B1B30]',
    },
  };

  const tone = tones[type] || tones.info;

  return (
    <div className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:bottom-6 sm:right-6 z-[100] flex justify-center sm:justify-end pointer-events-none">
      <motion.div
        variants={toastVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        role="status"
        aria-live="polite"
        className={`pointer-events-auto flex items-center gap-3 w-full sm:w-auto sm:min-w-[280px] sm:max-w-md rounded-xl border ${tone.border} bg-[#0B1B30] px-4 py-3 text-white shadow-[0_12px_32px_-4px_rgba(11,27,48,0.28),0_4px_12px_-2px_rgba(11,27,48,0.16)]`}
      >
        <span
          aria-hidden="true"
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${tone.badge}`}
        >
          {type === 'success' && <Check className="h-3.5 w-3.5" strokeWidth={2.75} />}
          {type === 'error' && <AlertCircle className="h-3.5 w-3.5" strokeWidth={2.5} />}
          {type !== 'success' && type !== 'error' && <Info className="h-3.5 w-3.5" strokeWidth={2.5} />}
        </span>

        <p className="flex-1 text-[13px] font-medium leading-snug text-slate-100">{message}</p>

        <motion.button
          type="button"
          whileTap={iconTap}
          onClick={onClose}
          className="shrink-0 rounded-md p-1 text-slate-400 transition-colors duration-150 hover:bg-white/10 hover:text-white"
          aria-label="Close notification"
        >
          <X className="h-4 w-4" />
        </motion.button>
      </motion.div>
    </div>
  );
}
