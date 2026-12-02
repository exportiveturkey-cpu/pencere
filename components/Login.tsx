import React, { useState, useEffect, useRef } from 'react';
import {
  Key,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
  Loader2,
  Mail,
  Play,
  Pause,
  ChevronRight,
  ChevronLeft,
  Eye,
  EyeOff,
  Check,
  Sun,
  Moon,
  Scissors,
  Layers,
  Image as ImageIcon,
  BarChart3,
  Copy
} from 'lucide-react';
import { Language } from '../types';
import { t } from '../translations';
import Logo from './Logo';
import heroShowcasePoster from '../src/assets/images/hero_showcase_poster_1796027026634.jpg';
import shadingPreviewVilla from '../src/assets/images/shading_preview_villa_1796027028218.jpg';

/**
 * Paste your YouTube, Vimeo, or direct MP4 URL here when ready
 * (e.g. 'https://www.youtube.com/watch?v=...' or 'https://vimeo.com/...')
 * When empty, visitors experience the interactive 4-scene product walkthrough.
 */
const PROMO_VIDEO_URL = 'https://www.youtube.com/watch?v=f1L342kSWsg';

/**
 * Web3Forms (https://web3forms.com) or Formspree (https://formspree.io) configuration.
 * Set VITE_WEB3FORMS_KEY or VITE_FORMSPREE_ENDPOINT in your .env / Vercel Environment Variables,
 * or paste your public Web3Forms Access Key / Formspree endpoint URL directly below.
 */
const WEB3FORMS_ACCESS_KEY = (import.meta as any).env?.VITE_WEB3FORMS_KEY || '90ce238f-39db-4c97-b5ae-0ff8441fec65';
const FORMSPREE_ENDPOINT = (import.meta as any).env?.VITE_FORMSPREE_ENDPOINT || '';

interface LoginProps {
  lang: Language;
  onLogin: (licenseKey: string) => Promise<{ success: boolean; isExpired?: boolean } | boolean>;
  theme?: 'light' | 'dark';
  onToggleLang?: () => void;
  onToggleTheme?: () => void;
}

function getEmbedVideoInfo(rawUrl: string): { type: 'youtube' | 'vimeo' | 'mp4'; src: string } | null {
  const url = rawUrl.trim();
  if (!url) return null;

  // YouTube
  const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/);
  if (ytMatch?.[1]) {
    return {
      type: 'youtube',
      src: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`
    };
  }

  // Vimeo (supports standard & unlisted hash formats)
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([a-zA-Z0-9]+))?/);
  if (vimeoMatch?.[1]) {
    const id = vimeoMatch[1];
    const hash = vimeoMatch[2] || new URLSearchParams(url.split('?')[1] || '').get('h');
    const params = new URLSearchParams({
      autoplay: '1',
      title: '0',
      byline: '0',
      portrait: '0',
      dnt: '1'
    });
    if (hash) params.set('h', hash);
    return {
      type: 'vimeo',
      src: `https://player.vimeo.com/video/${id}?${params.toString()}`
    };
  }

  return { type: 'mp4', src: url };
}

const Login: React.FC<LoginProps> = ({ lang, onLogin, theme = 'light', onToggleLang, onToggleTheme }) => {
  const [key, setKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [error, setError] = useState(false);
  const [isExpiredError, setIsExpiredError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Promotional showcase / video state
  const [isTourActive, setIsTourActive] = useState(false);
  const [isTourPlaying, setIsTourPlaying] = useState(false);
  const [activeScene, setActiveScene] = useState(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [villaImgFailed, setVillaImgFailed] = useState(false);

  // Demo request form state
  const [reqName, setReqName] = useState('');
  const [reqCompany, setReqCompany] = useState('');
  const [reqContact, setReqContact] = useState('');
  const [reqScope, setReqScope] = useState<'all' | 'aluminum' | 'pvc' | 'shading'>('all');
  const [reqError, setReqError] = useState('');
  const [reqSending, setReqSending] = useState(false);
  const [reqSubmitted, setReqSubmitted] = useState(false);
  const [reqDeliveryMode, setReqDeliveryMode] = useState<'api' | 'manual' | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const keyInputRef = useRef<HTMLInputElement>(null);
  const demoNameRef = useRef<HTMLInputElement>(null);

  const embedInfo = getEmbedVideoInfo(PROMO_VIDEO_URL);

  const tourScenes = [
    {
      id: 'parametric',
      num: '01',
      title: lang === 'tr' ? 'Alüminyum & PVC Parametrik Tasarım' : 'Aluminum & PVC Parametric Design',
      caption:
        lang === 'tr'
          ? 'Sürme, çift açılım, cephe ve PVC doğrama pozlarını milimetrik kayıt bölme ve anlık maliyet hesabıyla tasarlayın.'
          : 'Configure sliding, tilt-turn, facade, and PVC units with exact mullion splits and live cost engineering.',
      metricLabel: lang === 'tr' ? 'Örnek Poz · Kasa + Kanat' : 'Sample Unit · Frame + Sash',
      metricValue: '2400 × 2150 mm · Uw 1.18 W/m²K'
    },
    {
      id: 'shading',
      num: '02',
      title: lang === 'tr' ? 'Müşteri Fotoğrafına Gölgelendirme Montajı' : 'Shading Overlay on Client Photos',
      caption:
        lang === 'tr'
          ? 'Müşterinizin gönderdiği mekan fotoğrafına bioklimatik pergola, tente veya zip perdeyi yerleştirerek satışı hızla kapatın.'
          : 'Place bioclimatic pergolas, awnings, or zip screens directly onto your client’s site photo to close deals faster.',
      metricLabel: lang === 'tr' ? 'Bioklimatik Pergola Simülasyonu' : 'Bioclimatic Pergola Simulation',
      metricValue: '4500 × 3800 mm · RAL 7016'
    },
    {
      id: 'saw',
      num: '03',
      title: lang === 'tr' ? 'Atölye Testere Kesim Planı & CNC' : 'Workshop Saw Plan & CNC Optimization',
      caption:
        lang === 'tr'
          ? 'Manuel çift kafa testere operatörleri için 45°/90° açılı boy kesim şeması, kalan boy firesi ve makine NC çıktısı.'
          : 'Shop-ready 45°/90° bar cutting diagrams, waste percentages, and machine NC exports for operators.',
      metricLabel: lang === 'tr' ? 'Optimizasyon Verimi' : 'Bar Yield Efficiency',
      metricValue: '94.6% Yield · 5.4% Waste'
    },
    {
      id: 'analytics',
      num: '04',
      title: lang === 'tr' ? 'Onay & Dönüşüm Analizi (CRM)' : 'Approval & Conversion Analytics',
      caption:
        lang === 'tr'
          ? 'Müşterilerinize verdiğiniz tüm tekliflerin adet ve tutar bazında kaçının siparişe döndüğünü canlı grafiklerle yönetin.'
          : 'Track quote volume, customer history, and order conversion rates across your active pipeline.',
      metricLabel: lang === 'tr' ? 'Dönüşüm Takibi' : 'Pipeline Conversion',
      metricValue: '67 Active · 24% Value Approved'
    }
  ];

  // Auto-advance interactive walkthrough when playing
  useEffect(() => {
    if (!isTourActive || !isTourPlaying || embedInfo) return;
    const timer = setInterval(() => {
      setActiveScene((prev) => (prev + 1) % tourScenes.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isTourActive, isTourPlaying, embedInfo, tourScenes.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    setIsLoading(true);
    setError(false);
    setIsExpiredError(false);

    try {
      const res = await onLogin(key);
      const isSuccessResult = typeof res === 'boolean' ? res : res?.success;
      const expired = typeof res === 'object' && res?.isExpired;

      if (isSuccessResult) {
        setIsSuccess(true);
      } else if (expired) {
        setIsExpiredError(true);
        setShaking(true);
        setTimeout(() => setShaking(false), 500);
      } else {
        setError(true);
        setShaking(true);
        setTimeout(() => setShaking(false), 500);
      }
    } catch {
      setError(true);
    } finally {
      setIsLoading(false);
    }
  };

  const scrollToDemoRequest = () => {
    const el = document.getElementById('demo-request');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => demoNameRef.current?.focus(), 400);
    }
  };

  const scopeLabels: Record<string, { tr: string; en: string }> = {
    all: { tr: 'Tümü (Alüminyum + PVC + Gölgelendirme)', en: 'All-in-One (Aluminum + PVC + Shading)' },
    aluminum: { tr: 'Alüminyum Doğrama & Cephe', en: 'Aluminum Windows & Facades' },
    pvc: { tr: 'PVC Kapı & Pencere Sistemleri', en: 'PVC Door & Window Systems' },
    shading: { tr: 'Bioklimatik Pergola & Gölgelendirme', en: 'Bioclimatic Pergola & Shading' }
  };

  const handleDemoRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reqSending) return;
    setReqError('');

    const trimmedName = reqName.trim();
    const trimmedCompany = reqCompany.trim();
    const trimmedContact = reqContact.trim();

    if (trimmedName.length < 2) {
      setReqError(lang === 'tr' ? 'Lütfen adınızı ve soyadınızı girin.' : 'Please enter your full name.');
      return;
    }
    if (trimmedCompany.length < 2) {
      setReqError(lang === 'tr' ? 'Lütfen firma adınızı girin.' : 'Please enter your company name.');
      return;
    }
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedContact);
    const isPhone = trimmedContact.replace(/\D/g, '').length >= 7;
    if (!isEmail && !isPhone) {
      setReqError(
        lang === 'tr'
          ? 'Geçerli bir e-posta adresi veya telefon numarası girin.'
          : 'Please enter a valid email address or phone number.'
      );
      return;
    }

    const focusLabel = scopeLabels[reqScope][lang];

    // Send automatically via Web3Forms or Formspree when configured
    if (WEB3FORMS_ACCESS_KEY || FORMSPREE_ENDPOINT) {
      setReqSending(true);
      try {
        if (WEB3FORMS_ACCESS_KEY) {
          const response = await fetch('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json'
            },
            body: JSON.stringify({
              access_key: WEB3FORMS_ACCESS_KEY,
              subject: `Alumetric 3-Day Demo Request - ${trimmedCompany}`,
              from_name: 'Alumetric Web Portal',
              name: trimmedName,
              company: trimmedCompany,
              contact: trimmedContact,
              product_focus: focusLabel,
              message: `Ad Soyad: ${trimmedName}\nFirma: ${trimmedCompany}\nİletişim: ${trimmedContact}\nSistem Grubu: ${focusLabel}`,
              botcheck: ''
            })
          });
          const data = await response.json();
          if (response.ok && data.success) {
            setReqDeliveryMode('api');
            setReqSubmitted(true);
            return;
          }
        } else if (FORMSPREE_ENDPOINT) {
          const response = await fetch(FORMSPREE_ENDPOINT, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json'
            },
            body: JSON.stringify({
              _subject: `Alumetric 3-Day Demo Request - ${trimmedCompany}`,
              name: trimmedName,
              company: trimmedCompany,
              contact: trimmedContact,
              product_focus: focusLabel
            })
          });
          if (response.ok) {
            setReqDeliveryMode('api');
            setReqSubmitted(true);
            return;
          }
        }
      } catch {
        // Fall through to manual email fallback if network fails
      } finally {
        setReqSending(false);
      }
    }

    setReqDeliveryMode('manual');
    setReqSubmitted(true);
  };

  const mailtoHref = `mailto:alumetric@alumetric.net?subject=${encodeURIComponent(
    lang === 'tr' ? `Alumetric 3 Günlük Demo Talebi - ${reqCompany || 'Yeni Firma'}` : `Alumetric 3-Day Demo Request - ${reqCompany || 'New Company'}`
  )}&body=${encodeURIComponent(
    `${lang === 'tr' ? 'Ad Soyad' : 'Full Name'}: ${reqName}\n${lang === 'tr' ? 'Firma' : 'Company'}: ${reqCompany}\n${lang === 'tr' ? 'İletişim' : 'Contact'}: ${reqContact}\n${lang === 'tr' ? 'İlgi Alanı' : 'Focus'}: ${scopeLabels[reqScope][lang]}`
  )}`;

  const handleCopySummary = () => {
    const text = `Alumetric 3-Day Demo Request\nName: ${reqName}\nCompany: ${reqCompany}\nContact: ${reqContact}\nScope: ${scopeLabels[reqScope][lang]}`;
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    });
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 font-['Plus_Jakarta_Sans','Inter',sans-serif]">
        <div className="text-center animate-in fade-in zoom-in-95 duration-500">
          <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-emerald-500/30">
            <ShieldCheck size={40} className="text-emerald-500" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">
            {lang === 'tr' ? 'Erişim Doğrulandı' : 'Access Verified'}
          </h1>
          <p className="text-slate-400">
            {lang === 'tr' ? 'Bulut verileri senkronize ediliyor...' : 'Syncing cloud data...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-['Plus_Jakarta_Sans','Inter',sans-serif] flex flex-col">
      {/* Top Navigation Bar — 3-Zone Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md">
        <div className="max-w-[1280px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          {/* Zone 1: Clean single-element brand wordmark */}
          <a href="#top" className="shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] rounded-lg">
            <Logo className="w-8 h-8" showText={true} theme={theme} />
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <a
              href="#video-tour"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('video-tour')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {lang === 'tr' ? 'Video Tanıtım' : 'Video Tour'}
            </a>
            <a
              href="#capabilities"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('capabilities')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {lang === 'tr' ? 'Modüller' : 'Modules'}
            </a>
            <a
              href="#advantages"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('advantages')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {lang === 'tr' ? 'Bulut Avantajı' : 'Cloud Edge'}
            </a>
            <a
              href="#demo-request"
              onClick={(e) => {
                e.preventDefault();
                scrollToDemoRequest();
              }}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {lang === 'tr' ? 'Demo Talep' : 'Request Demo'}
            </a>
          </nav>

          {/* Zone 3: Language Switch + Primary CTA */}
          <div className="flex items-center gap-3 shrink-0">
            {onToggleLang && (
              <button
                type="button"
                onClick={onToggleLang}
                aria-label={lang === 'tr' ? 'Switch to English' : 'Türkçeye geç'}
                className="min-h-[40px] px-3 py-2 text-xs font-semibold text-slate-300 border border-slate-800 rounded-lg hover:border-slate-700 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                {lang === 'tr' ? 'EN' : 'TR'}
              </button>
            )}
            <button
              type="button"
              onClick={scrollToDemoRequest}
              className="min-h-[40px] px-4 py-2 text-xs font-semibold bg-[#0284C7] hover:bg-[#0369A1] text-[#ffffff] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {lang === 'tr' ? 'Demo İste' : 'Request Demo'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split: Left (Value Prop + Promotional Video) | Right (Member & Demo Sign In) */}
        <section className="max-w-[1280px] mx-auto px-6 pt-8 pb-12 lg:pt-12 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Column: Product Showcase & Video Player */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-400">
                  <span>{lang === 'tr' ? 'Alüminyum' : 'Aluminum'}</span>
                  <span aria-hidden="true">·</span>
                  <span>PVC</span>
                  <span aria-hidden="true">·</span>
                  <span>{lang === 'tr' ? 'Gölgelendirme' : 'Shading'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{lang === 'tr' ? 'Cam Mühendisliği' : 'Glass Engineering'}</span>
                </div>

                <h1
                  className="font-bold tracking-tight text-white leading-[1.12] max-w-2xl"
                  style={{ fontSize: 'clamp(1.95rem, 3.2vw, 2.95rem)', textWrap: 'balance' as any }}
                >
                  {lang === 'tr'
                    ? 'Alüminyum, PVC ve Gölgelendirme Tek Bulut Yazılımında.'
                    : 'Aluminum, PVC & Shading Systems in One Cloud Suite.'}
                </h1>

                <p className="text-[15px] sm:text-base text-slate-400 leading-relaxed max-w-2xl">
                  {lang === 'tr'
                    ? 'Doğrama, cephe, bioklimatik pergola ve cam projelerinizi tasarlayın; atölye testere kesim planı, bar optimizasyonu ve kurumsal PDF teklifinizi tek ekrandan yönetin.'
                    : 'Design window, facade, bioclimatic pergola, and glass projects—generate workshop saw cutting sheets, bar optimization, and branded PDF quotes from one workspace.'}
                </p>
              </div>

              {/* Promotional Video Container (16:9) */}
              <div
                id="video-tour"
                className="relative w-full aspect-video rounded-2xl overflow-hidden border border-slate-800 bg-[#0B1120] shadow-xl group"
              >
                {embedInfo && isTourActive ? (
                  embedInfo.type === 'mp4' ? (
                    <video
                      src={embedInfo.src}
                      controls
                      autoPlay
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <iframe
                      src={embedInfo.src}
                      title={lang === 'tr' ? 'Alumetric Tanıtım Videosu' : 'Alumetric Product Video'}
                      className="w-full h-full border-0"
                      allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media"
                      allowFullScreen
                    />
                  )
                ) : !isTourActive ? (
                  <>
                    {!heroImgFailed ? (
                      <img
                        src={heroShowcasePoster}
                        alt={
                          lang === 'tr'
                            ? 'Alüminyum doğrama ve bioklimatik pergola mimari görünümü'
                            : 'Architectural aluminum sliding facade and bioclimatic pergola'
                        }
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0B1120] flex items-center justify-center">
                        <Layers size={48} className="text-[#38BDF8]/40" />
                      </div>
                    )}

                    {/* Measured Contrast Scrim */}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#090D16]/90 via-[#090D16]/35 to-[#090D16]/15 flex flex-col justify-between p-5 sm:p-6">
                      <div className="flex items-center justify-between text-xs text-[#cbd5e1] font-medium">
                        <span>{lang === 'tr' ? 'Ürün Tanıtım Videosu' : 'Product Walkthrough'}</span>
                        <span className="font-['JetBrains_Mono',monospace] text-[#94a3b8]">HD Video</span>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                        <div className="space-y-1 max-w-md">
                          <h2 className="text-base sm:text-lg font-semibold text-[#f8fafc] leading-snug">
                            {lang === 'tr'
                              ? 'Tekliften Atölye Kesimine Uçtan Uca Tur'
                              : 'End-to-End Tour: Quote to Workshop Saw'}
                          </h2>
                          <p className="text-xs sm:text-[13px] text-[#cbd5e1] leading-relaxed">
                            {lang === 'tr'
                              ? 'Parametrik çizim, fotoğraf üzerine pergola giydirme ve kesim listesi çıktısını izleyin.'
                              : 'See parametric drafting, photo shading overlays, and workshop cutting optimization in action.'}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setIsTourActive(true);
                            setIsTourPlaying(true);
                          }}
                          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-[#ffffff] text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-colors shadow-lg shrink-0 whitespace-nowrap"
                        >
                          <Play size={16} fill="currentColor" />
                          <span>{lang === 'tr' ? 'Tanıtımı İzle' : 'Watch Tour'}</span>
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  /* Interactive 4-Scene Built-in Tour Player */
                  <div className="w-full h-full bg-[#090D16] text-[#f8fafc] flex flex-col justify-between p-5 sm:p-6 relative">
                    {/* Scene Visual Canvas */}
                    <div className="flex items-center justify-between gap-4 border-b border-[#1E293B] pb-3 z-10">
                      <div className="text-xs font-semibold text-[#38BDF8] font-['JetBrains_Mono',monospace] tabular-nums">
                        {tourScenes[activeScene].num} / 04 · {tourScenes[activeScene].title}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIsTourActive(false);
                          setIsTourPlaying(false);
                        }}
                        className="text-xs text-[#94a3b8] hover:text-[#f8fafc] transition-colors whitespace-nowrap"
                      >
                        {lang === 'tr' ? 'Kapat' : 'Close'}
                      </button>
                    </div>

                    {/* Central Visual Stage */}
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center py-3 overflow-hidden">
                      <div className="sm:col-span-7 h-full max-h-[190px] sm:max-h-[220px] rounded-xl border border-[#1E293B] bg-[#0F172A] overflow-hidden relative flex items-center justify-center p-3">
                        {activeScene === 0 && (
                          <svg viewBox="0 0 360 200" className="w-full h-full" aria-hidden="true">
                            <rect x="30" y="18" width="300" height="164" fill="none" stroke="#38BDF8" strokeWidth="3" />
                            <rect x="40" y="28" width="135" height="144" fill="#1E293B" stroke="#64748B" strokeWidth="2" />
                            <rect x="185" y="28" width="135" height="144" fill="#0F172A" stroke="#64748B" strokeWidth="2" />
                            <line x1="180" y1="18" x2="180" y2="182" stroke="#38BDF8" strokeWidth="3" />
                            <path d="M185 28 L320 100 L185 172" fill="none" stroke="#38BDF8" strokeDasharray="4 4" strokeWidth="1.5" />
                            <text x="180" y="12" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono">2400 mm</text>
                            <text x="16" y="102" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono" transform="rotate(-90 16 102)">2150 mm</text>
                          </svg>
                        )}
                        {activeScene === 1 && (
                          <div className="relative w-full h-full rounded-lg overflow-hidden">
                            {!villaImgFailed ? (
                              <img
                                src={shadingPreviewVilla}
                                alt={tourScenes[1].title}
                                referrerPolicy="no-referrer"
                                onError={() => setVillaImgFailed(true)}
                                className="w-full h-full object-cover"
                              />
                            ) : null}
                            <div className="absolute inset-0 bg-gradient-to-t from-[#090D16]/85 via-transparent to-transparent flex items-end p-3">
                              <span className="text-[11px] font-['JetBrains_Mono',monospace] tabular-nums text-[#f8fafc] bg-[#090D16]/80 px-2.5 py-1 rounded border border-[#334155]">
                                4500 × 3800 mm · Bioclimatic Louver
                              </span>
                            </div>
                          </div>
                        )}
                        {activeScene === 2 && (
                          <div className="w-full space-y-2.5 font-['JetBrains_Mono',monospace] text-[11px] text-[#e2e8f0] px-2">
                            <div className="flex justify-between text-[#94a3b8]">
                              <span>51LS-101 · 6000 mm</span>
                              <span className="tabular-nums text-[#34D399]">94.6% Yield</span>
                            </div>
                            {[
                              { p1: 'P2 · 2615', p2: 'P2 · 2615', waste: '650' },
                              { p1: 'P1 · 2655', p2: 'P1 · 2655', waste: '570' },
                              { p1: 'P2 · 4090', p2: 'P3 · 1640', waste: '180' }
                            ].map((row, idx) => (
                              <div key={idx} className="flex items-center gap-1.5 h-6">
                                <span className="text-[#94a3b8] w-6 tabular-nums">{idx + 1})</span>
                                <div className="flex-1 bg-[#0284C7]/35 border border-[#38BDF8]/60 h-full flex items-center justify-center text-[10px] rounded-sm">
                                  {row.p1}
                                </div>
                                <div className="flex-1 bg-[#0284C7]/25 border border-[#38BDF8]/40 h-full flex items-center justify-center text-[10px] rounded-sm">
                                  {row.p2}
                                </div>
                                <div className="w-14 bg-[#1E293B] border border-[#334155] h-full flex items-center justify-center text-[10px] text-[#94a3b8] rounded-sm tabular-nums">
                                  {row.waste}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {activeScene === 3 && (
                          <div className="w-full grid grid-cols-2 gap-3 p-1 font-['JetBrains_Mono',monospace]">
                            <div className="p-3 rounded-lg bg-[#1E293B]/60 border border-[#334155]">
                              <div className="text-[10px] text-[#94a3b8]">{lang === 'tr' ? 'Açık Teklifler' : 'Open Quotes'}</div>
                              <div className="text-lg font-bold text-[#f8fafc] tabular-nums mt-0.5">$81.650</div>
                            </div>
                            <div className="p-3 rounded-lg bg-[#1E293B]/60 border border-[#334155]">
                              <div className="text-[10px] text-[#94a3b8]">{lang === 'tr' ? 'Sipariş Onayı' : 'Approved Value'}</div>
                              <div className="text-lg font-bold text-[#34D399] tabular-nums mt-0.5">%24</div>
                            </div>
                            <div className="col-span-2 p-2.5 rounded-lg bg-[#1E293B]/40 border border-[#334155] flex items-center justify-between text-[11px]">
                              <span className="text-[#cbd5e1]">{lang === 'tr' ? 'Müşteri Bazlı Dönüşüm Raporu' : 'Client Conversion Report'}</span>
                              <span className="text-[#38BDF8] tabular-nums">PDF Ready</span>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="sm:col-span-5 flex flex-col justify-center space-y-3">
                        <p className="text-xs sm:text-[13px] text-[#cbd5e1] leading-relaxed">
                          {tourScenes[activeScene].caption}
                        </p>
                        <div className="pt-2 border-t border-[#1E293B]">
                          <div className="text-[11px] text-[#94a3b8]">{tourScenes[activeScene].metricLabel}</div>
                          <div className="text-xs font-semibold font-['JetBrains_Mono',monospace] tabular-nums text-[#f8fafc] mt-0.5">
                            {tourScenes[activeScene].metricValue}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Tour Controls */}
                    <div className="flex items-center justify-between gap-3 border-t border-[#1E293B] pt-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsTourPlaying((p) => !p)}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-[#f8fafc] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                        >
                          {isTourPlaying ? <Pause size={13} /> : <Play size={13} />}
                          <span>{isTourPlaying ? (lang === 'tr' ? 'Duraklat' : 'Pause') : (lang === 'tr' ? 'Oynat' : 'Play')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsTourPlaying(false);
                            setActiveScene((prev) => (prev - 1 + tourScenes.length) % tourScenes.length);
                          }}
                          aria-label={lang === 'tr' ? 'Önceki sahne' : 'Previous scene'}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-[#1E293B] hover:bg-[#334155] text-[#cbd5e1] transition-colors"
                        >
                          <ChevronLeft size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsTourPlaying(false);
                            setActiveScene((prev) => (prev + 1) % tourScenes.length);
                          }}
                          aria-label={lang === 'tr' ? 'Sonraki sahne' : 'Next scene'}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-[#1E293B] hover:bg-[#334155] text-[#cbd5e1] transition-colors"
                        >
                          <ChevronRight size={15} />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {tourScenes.map((scene, idx) => (
                          <button
                            key={scene.id}
                            type="button"
                            onClick={() => {
                              setIsTourPlaying(false);
                              setActiveScene(idx);
                            }}
                            className={`px-2.5 py-1 rounded text-[11px] font-['JetBrains_Mono',monospace] tabular-nums transition-colors ${
                              activeScene === idx
                                ? 'bg-[#0284C7] text-[#ffffff] font-semibold'
                                : 'bg-[#1E293B] text-[#94a3b8] hover:text-[#f8fafc]'
                            }`}
                          >
                            {scene.num}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Member & Demo Access Login Card */}
            <div className="lg:col-span-5 flex">
              <div className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-lg">
                <div>
                  <div className="mb-6">
                    <h2 className="text-xl font-bold text-white tracking-tight">
                      {lang === 'tr' ? 'Üye & Demo Girişi' : 'Member & Demo Sign In'}
                    </h2>
                    <p className="text-sm text-slate-400 mt-1.5">
                      {lang === 'tr'
                        ? 'Aktif lisans anahtarınızla veya 3 günlük demo şifrenizle çalışma alanınıza girin.'
                        : 'Enter your active license key or 3-day demo access key to open your workspace.'}
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className={`space-y-2 ${shaking ? 'animate-shake' : ''}`}>
                      <label htmlFor="license-key-input" className="block text-xs font-semibold text-slate-400">
                        {t(lang, 'passwordLabel')}
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500 group-focus-within:text-[#0284C7] transition-colors">
                          <Key size={18} />
                        </div>
                        <input
                          id="license-key-input"
                          ref={keyInputRef}
                          type={showKey ? 'text' : 'password'}
                          value={key}
                          disabled={isLoading}
                          onChange={(e) => {
                            setKey(e.target.value);
                            setError(false);
                          }}
                          className={`w-full min-h-[48px] bg-slate-950 border ${
                            error ? 'border-red-500 focus:border-red-500' : 'border-slate-700 focus:border-[#0284C7]'
                          } rounded-xl py-3 pl-10 pr-11 text-white placeholder-slate-500 outline-none transition-colors font-['JetBrains_Mono',monospace] text-sm disabled:opacity-50`}
                          placeholder={lang === 'tr' ? 'Lisans veya Demo Şifresi' : 'License or Demo Key'}
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => setShowKey((s) => !s)}
                          aria-label={
                            showKey
                              ? lang === 'tr'
                                ? 'Şifreyi gizle'
                                : 'Hide key'
                              : lang === 'tr'
                              ? 'Şifreyi göster'
                              : 'Show key'
                          }
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300 transition-colors"
                        >
                          {showKey ? <EyeOff size={17} /> : <Eye size={17} />}
                        </button>
                      </div>

                      {error && (
                        <div className="flex items-center gap-2 text-red-400 text-xs mt-2 animate-in slide-in-from-top-1">
                          <AlertCircle size={14} className="shrink-0" />
                          <span>{t(lang, 'wrongPassword')}</span>
                        </div>
                      )}

                      {isExpiredError && (
                        <div className="mt-3 p-4 bg-red-950/60 border border-red-500/40 rounded-xl text-left space-y-2.5 animate-in slide-in-from-top-2">
                          <div className="flex items-center gap-2 text-red-400 text-xs font-bold">
                            <AlertCircle size={16} className="shrink-0" />
                            <span>Demo Süresi Doldu / Trial Expired</span>
                          </div>
                          <div className="text-xs text-slate-200 leading-relaxed border-t border-red-500/20 pt-2">
                            3 günlük deneme süreniz sona ermiştir. Alumetric tam sürüm lisansı ve fiyat teklifi için bizimle iletişime geçin.{' '}
                            <a href="mailto:alumetric@alumetric.net" className="text-sky-400 font-semibold hover:underline">
                              alumetric@alumetric.net
                            </a>
                          </div>
                          <div className="text-xs text-slate-300 leading-relaxed border-t border-red-500/20 pt-2">
                            Your 3-day trial period has expired. Please contact us for the Alumetric full version license and quotation.{' '}
                            <a href="mailto:alumetric@alumetric.net" className="text-sky-400 font-semibold hover:underline">
                              alumetric@alumetric.net
                            </a>
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full min-h-[48px] bg-[#0284C7] hover:bg-[#0369A1] text-[#ffffff] font-semibold py-3 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 group disabled:opacity-60 disabled:cursor-wait"
                    >
                      {isLoading ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <>
                          <span>{t(lang, 'loginBtn')}</span>
                          <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
                        </>
                      )}
                    </button>
                  </form>
                </div>

                {/* Non-member Demo CTA Section */}
                <div className="mt-8 pt-6 border-t border-slate-800 space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      {lang === 'tr' ? 'Henüz üyeliğiniz yok mu?' : 'Not a member yet?'}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {lang === 'tr'
                        ? 'Kurulum yapmadan alüminyum, PVC ve gölgelendirme modüllerini 3 gün boyunca ücretsiz test etmek için demo şifresi isteyin.'
                        : 'Request a 3-day trial key to test aluminum, PVC, and shading workflows directly in your browser.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={scrollToDemoRequest}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-700 hover:border-slate-600 text-slate-200 hover:text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>{lang === 'tr' ? '3 Günlük Demo Şifresi Talep Et' : 'Request 3-Day Demo Key'}</span>
                    <ChevronRight size={15} />
                  </button>

                  <div className="pt-2 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{lang === 'tr' ? 'Bulut Lisans Doğrulama' : 'Cloud License Verification'}</span>
                    <a href="mailto:alumetric@alumetric.net" className="hover:text-[#0284C7] transition-colors">
                      alumetric@alumetric.net
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: 4-Column Capability Strip */}
        <section id="capabilities" className="border-t border-slate-800 bg-slate-900/40">
          <div className="max-w-[1280px] mx-auto px-6 py-14">
            <div className="mb-10 max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {lang === 'tr'
                  ? 'Doğrama ve Gölgelendirme İmalatı İçin Eksiksiz İş Akışı'
                  : 'Complete Workflow for Fenestration & Shading Manufacturers'}
              </h2>
              <p className="text-sm sm:text-[15px] text-slate-400 mt-2 leading-relaxed">
                {lang === 'tr'
                  ? 'Farklı programlar ve karmaşık Excel tabloları yerine tasarım, kesim ve teklif yönetimini tek çatı altında birleştirin.'
                  : 'Replace disconnected desktop CAD tools and manual spreadsheets with one unified engineering and quotation engine.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  num: '01.',
                  icon: Layers,
                  title: lang === 'tr' ? 'Alüminyum, PVC & Gölgelendirme' : 'Aluminum, PVC & Shading',
                  desc:
                    lang === 'tr'
                      ? 'Sürme doğrama, PVC pencere, giyotin cam ve bioklimatik pergolayı aynı projede ve tek teklifte birleştirin.'
                      : 'Combine sliding aluminum, PVC windows, guillotine glass, and bioclimatic pergolas in a single project.'
                },
                {
                  num: '02.',
                  icon: ImageIcon,
                  title: lang === 'tr' ? 'Fotoğraf Üzerine Ürün Montajı' : 'Site Photo Product Overlay',
                  desc:
                    lang === 'tr'
                      ? 'Müşterinizin gönderdiği mekan fotoğrafına gölgelendirme ürününü yerleştirin, bitmiş projeyi göstererek satışı kapatın.'
                      : 'Place shading structures onto client site photos so buyers visualize the finished installation before ordering.'
                },
                {
                  num: '03.',
                  icon: Scissors,
                  title: lang === 'tr' ? 'Atölye Testere & CNC Listesi' : 'Workshop Saw & CNC Output',
                  desc:
                    lang === 'tr'
                      ? 'Manuel testere operatörleri için 45°/90° kesim şeması, minimum fire boy hesabı ve NC makine çıktısı alın.'
                      : 'Generate operator-ready 45°/90° manual cutting sheets, bar yield optimization, and CNC data.'
                },
                {
                  num: '04.',
                  icon: BarChart3,
                  title: lang === 'tr' ? 'Onay ve Dönüşüm Analizi' : 'Approval & Conversion Analytics',
                  desc:
                    lang === 'tr'
                      ? 'Müşteri veritabanı üzerinden verilen tekliflerin adet ve tutar olarak yüzde kaçının siparişe döndüğünü izleyin.'
                      : 'Monitor open quotes, customer order history, and quote-to-production conversion ratios in real time.'
                }
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.num}
                    className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-slate-400">
                        <span className="text-xs font-semibold font-['JetBrains_Mono',monospace] tabular-nums">
                          {item.num}
                        </span>
                        <Icon size={18} className="text-[#0284C7]" />
                      </div>
                      <h3 className="text-base font-bold text-white leading-snug">{item.title}</h3>
                      <p className="text-[13px] text-slate-400 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 2: Cloud Advantage Visual + Interactive Demo Request Funnel */}
        <section id="advantages" className="border-t border-slate-800">
          <div className="max-w-[1280px] mx-auto px-6 py-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Left: Architectural Visual + Concrete Comparison */}
              <div className="lg:col-span-6 flex flex-col justify-between gap-6">
                <div className="rounded-2xl overflow-hidden border border-slate-800 aspect-video bg-[#0B1120] relative">
                  {!villaImgFailed ? (
                    <img
                      src={shadingPreviewVilla}
                      alt={
                        lang === 'tr'
                          ? 'Bioklimatik pergola ve alüminyum sürme cam uygulaması'
                          : 'Bioclimatic louvered pergola and sliding glass installation'
                      }
                      referrerPolicy="no-referrer"
                      onError={() => setVillaImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-500">
                      <Layers size={40} />
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                    {lang === 'tr'
                      ? 'Kurulum Yok, USB Kilit Yok. Her Cihazdan Anında Erişim.'
                      : 'No Desktop Install. No USB Dongles. Instant Cloud Access.'}
                  </h2>

                  <div className="divide-y divide-slate-800 border-y border-slate-800 text-sm">
                    {[
                      {
                        label: lang === 'tr' ? 'Çalışma Ortamı' : 'Deployment',
                        value:
                          lang === 'tr'
                            ? '%100 Tarayıcı (Windows, Mac, Tablet)'
                            : '100% Browser-Based (Windows, Mac, Tablet)'
                      },
                      {
                        label: lang === 'tr' ? 'Teklif & PDF Çıktısı' : 'Proposals',
                        value:
                          lang === 'tr'
                            ? 'Teknik çizimli, kesitli, çoklu para birimli PDF'
                            : 'Technical drawings, cross-sections & multi-currency PDF'
                      },
                      {
                        label: lang === 'tr' ? 'Kesim & Fire Hesabı' : 'Cut Optimization',
                        value:
                          lang === 'tr'
                            ? 'Standart 6m, özel 7m/karma boy ve manuel testere föyü'
                            : 'Standard 6m, mixed bar lengths & manual saw diagrams'
                      },
                      {
                        label: lang === 'tr' ? 'Veri Güvenliği' : 'Cloud Sync',
                        value:
                          lang === 'tr'
                            ? 'Tüm projeleriniz şifreli bulutta anlık yedeklenir'
                            : 'Projects & price rules synced automatically to cloud'
                      }
                    ].map((row) => (
                      <div key={row.label} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <span className="text-slate-400 font-medium">{row.label}</span>
                        <span className="text-white font-semibold sm:text-right">{row.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Validated Demo Request Card */}
              <div id="demo-request" className="lg:col-span-6 flex">
                <div className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                      {lang === 'tr' ? '3 Günlük Demo Erişimi Talep Edin' : 'Request 3-Day Trial Access'}
                    </h2>
                    <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
                      {lang === 'tr'
                        ? 'Bilgilerinizi doldurun; işletmenize özel 3 günlük demo giriş şifrenizi hemen paylaşalım.'
                        : 'Fill out your contact information and we will send your 3-day demo key right away.'}
                    </p>

                    {!reqSubmitted ? (
                      <form onSubmit={handleDemoRequestSubmit} className="mt-6 space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label htmlFor="demo-req-name" className="block text-xs font-semibold text-slate-400">
                              {lang === 'tr' ? 'Adınız Soyadınız' : 'Full Name'}
                            </label>
                            <input
                              id="demo-req-name"
                              ref={demoNameRef}
                              type="text"
                              value={reqName}
                              onChange={(e) => setReqName(e.target.value)}
                              placeholder={lang === 'tr' ? 'Örn. Ahmet Yılmaz' : 'e.g. Alex Mercer'}
                              className="w-full min-h-[44px] bg-slate-950 border border-slate-700 focus:border-[#0284C7] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label htmlFor="demo-req-company" className="block text-xs font-semibold text-slate-400">
                              {lang === 'tr' ? 'Firma Adı' : 'Company Name'}
                            </label>
                            <input
                              id="demo-req-company"
                              type="text"
                              value={reqCompany}
                              onChange={(e) => setReqCompany(e.target.value)}
                              placeholder={lang === 'tr' ? 'Firma / Atölye Adı' : 'Fabrication Co.'}
                              className="w-full min-h-[44px] bg-slate-950 border border-slate-700 focus:border-[#0284C7] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label htmlFor="demo-req-contact" className="block text-xs font-semibold text-slate-400">
                            {lang === 'tr' ? 'E-posta veya Telefon Numarası' : 'Email Address or Phone'}
                          </label>
                          <input
                            id="demo-req-contact"
                            type="text"
                            value={reqContact}
                            onChange={(e) => setReqContact(e.target.value)}
                            placeholder={lang === 'tr' ? 'adiniz@firma.com veya +90 5xx ...' : 'name@company.com or +1 ...'}
                            className="w-full min-h-[44px] bg-slate-950 border border-slate-700 focus:border-[#0284C7] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label htmlFor="demo-req-scope" className="block text-xs font-semibold text-slate-400">
                            {lang === 'tr' ? 'İlgilendiğiniz Sistem Grubu' : 'Primary Product Focus'}
                          </label>
                          <select
                            id="demo-req-scope"
                            value={reqScope}
                            onChange={(e) => setReqScope(e.target.value as any)}
                            className="w-full min-h-[44px] bg-slate-950 border border-slate-700 focus:border-[#0284C7] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none transition-colors"
                          >
                            <option value="all">{scopeLabels.all[lang]}</option>
                            <option value="aluminum">{scopeLabels.aluminum[lang]}</option>
                            <option value="pvc">{scopeLabels.pvc[lang]}</option>
                            <option value="shading">{scopeLabels.shading[lang]}</option>
                          </select>
                        </div>

                        {reqError && (
                          <div className="flex items-center gap-2 text-red-400 text-xs">
                            <AlertCircle size={14} className="shrink-0" />
                            <span>{reqError}</span>
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={reqSending}
                          className="w-full min-h-[48px] bg-[#0284C7] hover:bg-[#0369A1] text-[#ffffff] font-semibold py-3 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-wait"
                        >
                          {reqSending ? (
                            <>
                              <Loader2 size={17} className="animate-spin" />
                              <span>{lang === 'tr' ? 'Gönderiliyor...' : 'Sending...'}</span>
                            </>
                          ) : (
                            <>
                              <Mail size={17} />
                              <span>{lang === 'tr' ? 'Demo Talebi Gönder' : 'Submit Demo Request'}</span>
                            </>
                          )}
                        </button>
                      </form>
                    ) : (
                      <div className="mt-6 p-5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-4">
                        <div className="flex items-start gap-3">
                          <Check size={20} className="text-emerald-400 shrink-0 mt-0.5" />
                          <div>
                            <h3 className="text-sm font-bold text-white">
                              {reqDeliveryMode === 'api'
                                ? lang === 'tr'
                                  ? 'Demo Talebiniz Başarıyla İletildi'
                                  : 'Demo Request Sent Successfully'
                                : lang === 'tr'
                                ? 'Demo Talebiniz Hazırlandı'
                                : 'Your Demo Request Is Ready'}
                            </h3>
                            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                              {reqDeliveryMode === 'api'
                                ? lang === 'tr'
                                  ? 'Bilgileriniz ekibimize otomatik olarak ulaştı. 3 günlük demo şifreniz en kısa sürede tarafınıza iletilecektir.'
                                  : 'Your details have been delivered automatically to our team. We will send your 3-day demo key shortly.'
                                : lang === 'tr'
                                ? 'Talebinizi doğrudan e-posta istemcinizle iletmek için aşağıdaki butona tıklayın veya bilgileri kopyalayıp alumetric@alumetric.net adresine gönderin.'
                                : 'Click below to send your request via email, or copy the details and send to alumetric@alumetric.net.'}
                            </p>
                          </div>
                        </div>

                        {reqDeliveryMode !== 'api' && (
                          <div className="flex flex-col sm:flex-row gap-3">
                            <a
                              href={mailtoHref}
                              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-[#ffffff] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                            >
                              <Mail size={15} />
                              <span>{lang === 'tr' ? 'E-posta ile Gönder' : 'Send via Email'}</span>
                            </a>
                            <button
                              type="button"
                              onClick={handleCopySummary}
                              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-700 hover:border-slate-600 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                            >
                              {copiedSummary ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />}
                              <span>
                                {copiedSummary
                                  ? lang === 'tr'
                                    ? 'Kopyalandı'
                                    : 'Copied'
                                  : lang === 'tr'
                                  ? 'Bilgileri Kopyala'
                                  : 'Copy Details'}
                              </span>
                            </button>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setReqSubmitted(false);
                            setReqDeliveryMode(null);
                          }}
                          className="text-xs text-slate-400 hover:text-white underline"
                        >
                          {reqDeliveryMode === 'api'
                            ? lang === 'tr'
                              ? 'Yeni talep oluştur'
                              : 'Submit another request'
                            : lang === 'tr'
                            ? 'Bilgileri düzenle'
                            : 'Edit details'}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                    <span>{lang === 'tr' ? 'Doğrudan İletişim:' : 'Direct Contact:'}</span>
                    <a href="mailto:alumetric@alumetric.net" className="font-semibold text-[#0284C7] hover:underline">
                      alumetric@alumetric.net
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-800 bg-slate-950">
        <div className="max-w-[1280px] mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-300">Alumetric</span>
            <span aria-hidden="true">·</span>
            <span>&copy; {new Date().getFullYear()} Alumetric Engineering &amp; Shading Suite</span>
          </div>

          <div className="flex items-center gap-4">
            <a href="mailto:alumetric@alumetric.net" className="hover:text-slate-300 transition-colors">
              alumetric@alumetric.net
            </a>
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'light' ? 'Dark theme' : 'Light theme'}
                className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white transition-colors"
              >
                {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
              </button>
            )}
          </div>
        </div>
      </footer>

      <style>{`
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            25% { transform: translateX(-5px); }
            75% { transform: translateX(5px); }
        }
        .animate-shake {
            animation: shake 0.2s ease-in-out 0s 2;
        }
      `}</style>
    </div>
  );
};

export default Login;
