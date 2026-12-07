'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { ref as rtdbRef, get, push, set } from 'firebase/database';
import { realtimeDb } from '../config/firebase';
import { validateEmail } from '../utils/validators';
import { buttonTap, EASE } from '../utils/motion';
import { useLanguage } from '../contexts/LanguageContext';
import FeedbackWidget from './FeedbackWidget';

const normalizeMobile = (value) => {
  const compact = value.replace(/[\s\-()]/g, '');
  if (/^\+91[6-9]\d{9}$/.test(compact)) return compact.slice(3);
  if (/^91[6-9]\d{9}$/.test(compact)) return compact.slice(2);
  if (/^0[6-9]\d{9}$/.test(compact)) return compact.slice(1);
  if (/^[6-9]\d{9}$/.test(compact)) return compact;
  return null;
};

export default function Footer() {
  const { t, isHindi } = useLanguage();
  const [contact, setContact] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [alreadySubscribed, setAlreadySubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [subscribeError, setSubscribeError] = useState('');
  const resetTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const trimmed = contact.trim();
    if (!trimmed) {
      setSubscribeError(
        isHindi ? 'कृपया मोबाइल नंबर या ईमेल दर्ज करें।' : 'Please enter your email or mobile number.'
      );
      return;
    }

    const isEmail = validateEmail(trimmed);
    const normalizedMobile = isEmail ? null : normalizeMobile(trimmed);
    if (!isEmail && !normalizedMobile) {
      setSubscribeError(
        isHindi
          ? 'कृपया सही ईमेल या 10 अंकों का मोबाइल नंबर दर्ज करें।'
          : 'Please enter a valid email address or 10-digit mobile number.'
      );
      return;
    }

    const normalizedContact = isEmail ? trimmed.toLowerCase() : normalizedMobile;

    setSubmitting(true);
    setSubscribeError('');

    try {
      const subscribersRef = rtdbRef(realtimeDb, 'subscribers');
      const existingSnap = await get(subscribersRef);
      let isDuplicate = false;

      if (existingSnap.exists()) {
        const existingData = existingSnap.val() || {};
        isDuplicate = Object.values(existingData).some(
          (entry) => String(entry?.email || '').trim().toLowerCase() === normalizedContact.toLowerCase()
        );
      }

      if (!isDuplicate) {
        const newSubscriberRef = push(subscribersRef);
        await set(newSubscriberRef, {
          id: newSubscriberRef.key,
          email: normalizedContact,
          contactType: isEmail ? 'email' : 'mobile',
          subscribedAt: new Date().toISOString(),
          source: 'Footer Newsletter',
        });
      }

      setAlreadySubscribed(isDuplicate);
      setSubscribed(true);
      setContact('');
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      resetTimerRef.current = setTimeout(() => {
        setSubscribed(false);
        setAlreadySubscribed(false);
      }, 5000);
    } catch (err) {
      console.error('Failed to save newsletter subscription:', err);
      setSubscribeError(
        isHindi
          ? 'अभी सदस्यता सहेजी नहीं जा सकी। कृपया पुनः प्रयास करें।'
          : 'Unable to subscribe right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="w-full bg-[#F5EEDB] text-[#263449] mt-12 pt-12 pb-28 sm:pb-32 border-t border-[#E5DFD3]/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-[#E5DFD3]">
          {/* Brand Info */}
          <div className="flex flex-col items-start gap-4">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#0B1B30] flex items-center justify-center text-[#FF9F43] shadow-sm">
                <span className="material-symbols-outlined text-[24px]">potted_plant</span>
              </div>
              <span className="font-headline text-2xl text-[#0B1B30] font-extrabold">
                Agri<span className="text-[#FF9F43]">Mart</span>
              </span>
            </Link>
            <p className="text-sm text-[#5A6B82] leading-relaxed">
              {t('footer.tagline', 'High-Yield Seeds, Certified Fertilizers & Farm Inputs. Empowering Indian agriculture with lab-verified inputs direct to your farm gate.')}
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1 bg-white text-[#142B4A] px-3 py-1 rounded-full text-xs font-bold shadow-sm border border-[#CBD5E1]/30">
                <span className="material-symbols-outlined text-[16px] text-[#FF9F43]">verified</span>
                {t('footer.seedActNotice', 'Seed Act 1966 Certified')}
              </span>
              <span className="inline-flex items-center gap-1 bg-white text-[#A74E00] px-3 py-1 rounded-full text-xs font-bold shadow-sm border border-[#CBD5E1]/30">
                <span className="material-symbols-outlined text-[16px]">eco</span>
                {t('footer.fcoNotice', 'FCO 1985 Compliant')}
              </span>
            </div>

            <div className="flex flex-col gap-1.5 text-[#5A6B82] text-xs pt-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] text-[#142B4A]">call</span>
                <span className="font-semibold">{t('footer.tollFreeHelp', '1800-AGRI-MART (Toll-Free Kisan Help)')}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] text-[#142B4A]">mail</span>
                <span>advisory@agrimart.farm</span>
              </div>
            </div>
          </div>

          {/* Kisan Advisory & Services */}
          <div>
            <h4 className="font-headline text-base text-[#142B4A] font-extrabold mb-4">
              {t('footer.advisoryServices', 'Kisan Advisory & Services')}
            </h4>
            <ul className="flex flex-col gap-2.5 text-sm text-[#5A6B82]">
              <li className="hover:text-[#142B4A] transition-colors">
                <Link href="/about-us">{t('footer.cropAgronomist', 'Consult Crop Agronomist')}</Link>
              </li>
              <li className="hover:text-[#142B4A] transition-colors">
                <Link href="/dashboard?category=soil-kits">{t('footer.soilCardDiagnostic', 'Soil Health Card Diagnostic')}</Link>
              </li>
              <li className="hover:text-[#142B4A] transition-colors">
                <Link href="/dashboard?category=chemical-npk">{t('footer.fertilizerDosageCalc', 'Fertilizer Dosage Calculator')}</Link>
              </li>
              <li className="hover:text-[#142B4A] transition-colors">
                <Link href="/about-us">{t('footer.fpoSupply', 'FPO & Bulk Mandi Supply')}</Link>
              </li>
              <li className="hover:text-[#142B4A] transition-colors">
                <Link href="/dashboard?category=bio-pesticides">{t('footer.pestGuide', 'Seasonal Pest & Crop Guide')}</Link>
              </li>
              <li className="hover:text-[#142B4A] transition-colors">
                <Link href="/about-us">{t('footer.mission', 'Our Agritech Mission')}</Link>
              </li>
            </ul>
          </div>

          {/* Customer & Village Care */}
          <div>
            <h4 className="font-headline text-base text-[#142B4A] font-extrabold mb-4">
              {t('footer.customerCare', 'Customer & Village Care')}
            </h4>
            <ul className="flex flex-col gap-2.5 text-sm text-[#5A6B82]">
              <li className="hover:text-[#142B4A] transition-colors">
                <Link href="/wishlist">{isHindi ? 'मेरी विशलिस्ट एवं सुरक्षित उत्पाद' : 'My Wishlist & Saved Inputs'}</Link>
              </li>
              <li className="hover:text-[#142B4A] transition-colors">
                <Link href="/orders">{isHindi ? 'डिलीवरी एवं ट्रैकिंग' : 'Track Dispatch & Logistics'}</Link>
              </li>
              <li className="hover:text-[#142B4A] transition-colors">
                <Link href="/return-policy">{isHindi ? 'बीज वापसी एवं प्रतिस्थापन नीति' : 'Return & Seed Replacement Policy'}</Link>
              </li>
              <li className="hover:text-[#142B4A] transition-colors">
                <Link href="/privacy-policy">{isHindi ? 'गोपनीयता एवं किसान डेटा सुरक्षा' : 'Privacy & Farmer Data Security'}</Link>
              </li>
              <li className="hover:text-[#142B4A] transition-colors">
                <Link href="/terms-of-service">{isHindi ? 'नियम एवं एफसीओ शर्तें' : 'Terms & FCO Conditions'}</Link>
              </li>
              <li className="hover:text-[#142B4A] transition-colors">
                <Link href="/about-us">{isHindi ? 'ग्रामीण एवं फ़ार्म डिलीवरी केंद्र' : 'Rural & Farm Delivery Centers'}</Link>
              </li>
              <li className="hover:text-[#142B4A] transition-colors">
                <button
                  type="button"
                  onClick={() => {
                    const btn = document.getElementById('site-feedback-tag');
                    if (btn) btn.click();
                    else window.dispatchEvent(new CustomEvent('open-agrimart-feedback'));
                  }}
                  className="hover:underline text-left text-sm text-[#5A6B82] hover:text-[#142B4A] transition-colors cursor-pointer"
                >
                  {isHindi ? 'प्रतिक्रिया दें' : 'Give Feedback'}
                </button>
              </li>
              <li className="hover:text-[#142B4A] transition-colors">
                <button
                  type="button"
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent('open-agrimart-feedback', { detail: { mode: 'request' } }));
                  }}
                  className="hover:underline text-left text-sm text-[#5A6B82] hover:text-[#142B4A] transition-colors cursor-pointer"
                >
                  {isHindi ? 'बीज / उर्वरक का अनुरोध करें' : 'Request Unavailable Seed / Fertilizer'}
                </button>
              </li>
            </ul>
          </div>

          {/* Kisan Advisory, Updates & Payments */}
          <div className="flex flex-col gap-4">
            <h4 className="font-headline text-base text-[#142B4A] font-extrabold">
              {isHindi ? 'किसान सलाह एवं अपडेट' : 'Kisan Advisory & Updates'}
            </h4>
            <div className="p-3 bg-white rounded-2xl border border-[#CBD5E1]/50 shadow-sm flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FFE8D6] text-[#E27B12] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px]">support_agent</span>
              </div>
              <div>
                <p className="text-xs font-bold text-[#142B4A]">{isHindi ? 'निःशुल्क किसान सलाह डेस्क' : 'Free Kisan Advisory Desk'}</p>
                <p className="text-[11px] text-[#5A6B82]">{isHindi ? 'फसल एवं सही मात्रा की सलाह के लिए 1800-AGRI-MART पर कॉल करें' : 'Call 1800-AGRI-MART for crop & dosage advice'}</p>
              </div>
            </div>

            {/* Newsletter */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#263449]">{isHindi ? 'साप्ताहिक मंडी भाव और विशेष छूट प्राप्त करें' : 'Receive Weekly Mandi Rates & Offers'}</span>
              <AnimatePresence mode="wait" initial={false}>
                {subscribed ? (
                  <motion.div
                    key="subscribed"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: EASE.out }}
                    className="bg-emerald-50 text-emerald-700 text-xs p-2 rounded-lg font-semibold flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">check_circle</span>
                    <span>
                      {alreadySubscribed
                        ? isHindi
                          ? 'आप पहले से ही सदस्य हैं! साप्ताहिक अलर्ट सक्रिय हैं।'
                          : 'You are already subscribed! Weekly alerts are active.'
                        : isHindi
                        ? 'सदस्यता की पुष्टि हो गई! साप्ताहिक अलर्ट सक्रिय।'
                        : 'Subscription confirmed! Weekly alerts enabled.'}
                    </span>
                  </motion.div>
                ) : (
                  <motion.form
                    key="subscribe-form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.14 }}
                    onSubmit={handleSubscribe}
                    noValidate
                    className="flex flex-col gap-1.5"
                  >
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={contact}
                        onChange={(e) => {
                          setContact(e.target.value);
                          if (subscribeError) setSubscribeError('');
                        }}
                        placeholder={isHindi ? 'मोबाइल नंबर या ईमेल दर्ज करें' : 'Enter mobile or email'}
                        disabled={submitting}
                        aria-label={isHindi ? 'मोबाइल नंबर या ईमेल' : 'Mobile number or email'}
                        className="bg-white border border-[#CBD5E1] px-3 py-1.5 rounded-lg text-xs text-[#263449] outline-none w-full focus:border-[#142B4A] focus:ring-2 focus:ring-[#142B4A]/15 transition-all duration-150 disabled:opacity-60"
                      />
                      <motion.button
                        type="submit"
                        disabled={submitting}
                        whileTap={buttonTap}
                        className="bg-[#142B4A] hover:bg-[#1B385D] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs px-3 py-1.5 rounded-lg font-bold shrink-0 transition-colors duration-150 shadow-sm"
                      >
                        {submitting
                          ? isHindi
                            ? 'सहेजा जा रहा है...'
                            : 'Saving...'
                          : isHindi
                          ? 'सब्सक्राइब करें'
                          : 'Subscribe'}
                      </motion.button>
                    </div>
                    {subscribeError && (
                      <p role="alert" className="text-[11px] font-medium text-red-600">
                        {subscribeError}
                      </p>
                    )}
                  </motion.form>
                )}
              </AnimatePresence>
            </div>

            {/* Accepted Payments */}
            <div>
              <span className="text-[10px] text-[#5A6B82] block mb-1 uppercase font-bold tracking-wider">
                {isHindi ? 'स्वीकृत किसान भुगतान माध्यम' : 'Accepted Kisan Payment Modes'}
              </span>
              <div className="flex flex-wrap gap-1 text-[11px] text-[#5A6B82]">
                <span className="bg-white px-2 py-0.5 rounded shadow-sm border border-[#CBD5E1]/40 font-semibold">
                  {isHindi ? 'किसान क्रेडिट कार्ड (KCC)' : 'Kisan Credit Card (KCC)'}
                </span>
                <span className="bg-white px-2 py-0.5 rounded shadow-sm border border-[#CBD5E1]/40 font-semibold">UPI</span>
                <span className="bg-white px-2 py-0.5 rounded shadow-sm border border-[#CBD5E1]/40 font-semibold">RuPay</span>
                <span className="bg-white px-2 py-0.5 rounded shadow-sm border border-[#CBD5E1]/40 font-semibold">NetBanking</span>
                <span className="bg-white px-2 py-0.5 rounded shadow-sm border border-[#CBD5E1]/40 font-semibold">
                  {isHindi ? 'कैश ऑन डिलीवरी (COD)' : 'Cash on Delivery'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-6 mt-4 border-t border-[#E5DFD3]/70 flex flex-col md:flex-row items-center justify-between gap-4 text-[#5A6B82] text-xs">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center md:text-left">
            <p>{isHindi ? '© 2025 एग्रीमार्ट एग्रीटेक सॉल्यूशंस प्राइवेट लिमिटेड। सर्वाधिकार सुरक्षित।' : '© 2025 AgriMart Agritech Solutions Pvt Ltd. All rights reserved.'}</p>
            <span className="hidden lg:inline text-slate-300">|</span>
            <span className="hidden lg:inline-flex items-center gap-1 font-medium text-slate-600">
              <span className="material-symbols-outlined text-[15px] text-emerald-700">verified</span>
              {isHindi ? 'बीज लाइसेंस सं.: AGRI/SEED/DL-8841 • FCO/CR/2021/409' : 'Seed License No: AGRI/SEED/DL-8841 • FCO/CR/2021/409'}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center md:justify-end gap-5 sm:gap-6">
            <Link href="/privacy-policy" className="hover:text-[#142B4A] hover:underline transition-colors">
              {isHindi ? 'गोपनीयता नीति' : 'Privacy Policy'}
            </Link>
            <Link href="/terms-of-service" className="hover:text-[#142B4A] hover:underline transition-colors">
              {isHindi ? 'सेवा की शर्तें' : 'Terms of Service'}
            </Link>
            <Link href="/return-policy" className="hover:text-[#142B4A] hover:underline transition-colors">
              {isHindi ? 'वापसी नीति' : 'Return Policy'}
            </Link>
            <FeedbackWidget asLink label={isHindi ? 'प्रतिक्रिया दें' : 'Give Feedback'} />
          </div>
        </div>
      </div>
    </footer>
  );
}
