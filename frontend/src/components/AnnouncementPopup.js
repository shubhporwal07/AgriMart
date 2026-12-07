'use client';
import { useEffect, useState, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Megaphone } from 'lucide-react';
import { ref as rtdbRef, onValue, set, get } from 'firebase/database';
import { realtimeDb } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { backdropVariants, modalVariants, buttonTap, iconTap } from '../utils/motion';

export default function AnnouncementPopup({ userId: propUserId, onDismiss }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { isHindi } = useLanguage();

  const [announcement, setAnnouncement] = useState(null);
  const [hasSeenThis, setHasSeenThis] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sessionDismissed, setSessionDismissed] = useState(false);

  // Sanitize user ID to ensure valid Firebase RTDB path (no '.', '#', '$', '[', ']')
  // Only authenticated users (or explicit userId prop) are eligible for announcements
  const safeUserId = useMemo(() => {
    const rawId = propUserId || user?.uid || user?.email;
    if (!rawId) return null;
    return 'user_' + String(rawId).replace(/[^a-zA-Z0-9_-]/g, '_');
  }, [propUserId, user]);

  useEffect(() => {
    // Reset session dismissal when user logs in
    setSessionDismissed(false);
  }, [safeUserId]);

  useEffect(() => {
    // Announcements must ONLY be shown to authenticated users right after login, never to guests or on logout
    if (!safeUserId) {
      setAnnouncement(null);
      setLoading(false);
      setSessionDismissed(false);
      return;
    }

    // Do not show on admin console pages or login page
    if (pathname?.startsWith('/admin') || pathname === '/login') {
      setLoading(false);
      return;
    }

    try {
      const currentRef = rtdbRef(realtimeDb, 'announcements/current');
      const unsubscribe = onValue(
        currentRef,
        async (snapshot) => {
          if (!safeUserId) {
            setAnnouncement(null);
            setLoading(false);
            return;
          }

          if (!snapshot.exists()) {
            setAnnouncement(null);
            setLoading(false);
            return;
          }

          const data = snapshot.val();
          if (!data || !data.message) {
            setAnnouncement(null);
            setLoading(false);
            return;
          }

          const announcementKey = data.createdAt || 'latest';

          // Check if dismissed in this browser session (applies to both once & everytime)
          const sessionSeen =
            typeof window !== 'undefined' &&
            sessionStorage.getItem(`agrimart_session_seen_announcement_${safeUserId}_${announcementKey}`);

          if (sessionSeen) {
            setAnnouncement(null);
            setLoading(false);
            return;
          }

          // Check if already dismissed in localStorage for this user
          const localSeen =
            typeof window !== 'undefined' &&
            localStorage.getItem(`agrimart_seen_announcement_${safeUserId}_${announcementKey}`);

          if (data.type === 'once') {
            if (localSeen) {
              setHasSeenThis(true);
              setLoading(false);
              return;
            }

            // Check RTDB seen registry for logged-in user
            try {
              const seenSnap = await get(
                rtdbRef(realtimeDb, `announcements/seen/${safeUserId}`)
              );
              if (seenSnap.exists() && seenSnap.val() === data.createdAt) {
                setHasSeenThis(true);
                setLoading(false);
                return;
              }
            } catch (e) {
              console.warn('Error reading announcement seen state from RTDB:', e);
            }

            setHasSeenThis(false);
            setAnnouncement(data);
            setLoading(false);
          } else {
            // 'everytime' type: show just after login (unless already dismissed in this active session)
            setHasSeenThis(false);
            setAnnouncement(data);
            setLoading(false);
          }
        },
        (error) => {
          console.error('Error subscribing to current announcement:', error);
          setLoading(false);
        }
      );

      return () => unsubscribe();
    } catch (err) {
      console.error('Error checking announcement:', err);
      setLoading(false);
    }
  }, [safeUserId, pathname]);

  const handleDismiss = async () => {
    if (!announcement || !safeUserId) return;
    setSessionDismissed(true);

    const announcementKey = announcement.createdAt || 'latest';

    try {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(
          `agrimart_session_seen_announcement_${safeUserId}_${announcementKey}`,
          'true'
        );

        if (announcement.type === 'once') {
          localStorage.setItem(
            `agrimart_seen_announcement_${safeUserId}_${announcementKey}`,
            'true'
          );
        }
      }

      if (announcement.type === 'once') {
        await set(
          rtdbRef(realtimeDb, `announcements/seen/${safeUserId}`),
          announcementKey
        );
      }
    } catch (err) {
      console.error('Error marking announcement as seen:', err);
    }

    setAnnouncement(null);
    onDismiss?.();
  };

  const isVisible =
    Boolean(safeUserId) &&
    !loading &&
    Boolean(announcement && announcement.message) &&
    !hasSeenThis &&
    !sessionDismissed &&
    !pathname?.startsWith('/admin') &&
    pathname !== '/login';

  useEffect(() => {
    if (isVisible) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e) => {
        if (e.key === 'Escape') handleDismiss();
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = '';
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isVisible]);

  if (!safeUserId || !isVisible || !announcement) {
    return null;
  }

  const formattedDate = announcement.createdAt
    ? new Date(announcement.createdAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : null;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="announcement-backdrop"
          variants={backdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[99999] flex items-center justify-center p-3 sm:p-6 overflow-y-auto no-scrollbar"
          onClick={handleDismiss}
          role="dialog"
          aria-modal="true"
          aria-labelledby="announcement-title"
        >
          <motion.div
            key="announcement-dialog"
            variants={modalVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-[94vw] sm:max-w-xl max-h-[90dvh] flex flex-col overflow-hidden border border-[#E5DFD3] my-auto"
          >
            {/* Header matching FeedbackWidget / AgriMart cream & ink theme */}
            <div className="bg-[#FAF5EB] border-b border-[#E5DFD3] px-5 py-4 sm:px-7 sm:py-5 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#0B1B30] text-[#FF9F43] flex items-center justify-center shrink-0">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 id="announcement-title" className="font-headline font-extrabold text-base sm:text-xl text-[#0B1B30] leading-tight truncate">
                    {isHindi ? 'आधिकारिक घोषणा' : 'Official Announcement'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#5A6B82] mt-0.5 truncate">
                    {isHindi ? 'एग्रीमार्ट किसान केंद्र' : 'AgriMart Kisan Hub'}
                  </p>
                </div>
              </div>

              <motion.button
                type="button"
                whileTap={iconTap}
                onClick={handleDismiss}
                className="p-2 rounded-lg text-[#5A6B82] hover:text-[#0B1B30] hover:bg-[#E5DFD3]/50 transition-colors shrink-0"
                aria-label="Close Announcement"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            {/* Clean message block & grounded footer */}
            <div className="p-5 sm:p-7 bg-white space-y-5 sm:space-y-6 overflow-y-auto">
              <div className="border-l-4 border-[#E27B12] bg-[#FAF5EB]/70 rounded-r-xl px-4 py-4 sm:px-5 sm:py-5 min-h-[88px] sm:min-h-[112px] flex items-center">
                <p className="text-sm sm:text-base font-medium text-[#191C1E] leading-relaxed whitespace-pre-line break-words w-full">
                  {announcement.message}
                </p>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
                <span className="text-xs sm:text-sm font-medium text-[#5A6B82] text-center sm:text-left">
                  {announcement.type === 'once'
                    ? isHindi
                      ? 'महत्वपूर्ण सूचना'
                      : 'Important Notice'
                    : isHindi
                    ? 'मौसमी कृषि सलाह'
                    : 'Seasonal Advisory'}
                  {formattedDate ? ` • ${formattedDate}` : ''}
                </span>

                <motion.button
                  type="button"
                  whileTap={buttonTap}
                  onClick={handleDismiss}
                  className="w-full sm:w-auto px-6 py-3 sm:py-2.5 bg-[#142B4A] hover:bg-[#0B1B30] text-white rounded-xl font-bold text-sm transition-colors shadow-sm"
                >
                  {isHindi ? 'स्वीकार करें और बंद करें' : 'Acknowledge & Dismiss'}
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
