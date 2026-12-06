import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { BkJudoLogo } from './BkJudoLogo';
import {
  Building2,
  ShieldCheck,
  Sparkles,
  Phone,
  Mail,
  MapPin,
  Send,
  CheckCircle2,
  Star,
  ArrowRight,
  Award,
  Calendar,
  Clock,
  Users,
  Play,
  Menu,
  X,
  ChevronDown,
  MessageCircle,
  Dumbbell,
  Target,
  Zap,
  Flame,
  Check,
  Instagram,
  Facebook,
  Cookie,
  Shield,
  Lock,
  FileText,
  Bot,
  Info,
  ArrowUpRight,
  Trophy,
} from 'lucide-react';
import { ClassSlot, Instructor } from '../types';
import { InstructorDetailModal } from './InstructorDetailModal';
import { AboutUsModal } from './AboutUsModal';

const DAYS_OF_WEEK = [
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
  'Pazar',
] as const;

export const VisitorLandingPage: React.FC = () => {
  const { data, setIsVisitorView, showToast, updateData, addNotification } = useApp();

  // About Us Modal State
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);

  // Inquiry Form state
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryPhone, setInquiryPhone] = useState('');
  const [inquiryBranch, setInquiryBranch] = useState(data.branches[0]?.id || 'b1');
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [inquiryKvkkAccepted, setInquiryKvkkAccepted] = useState(false);
  const [inquiryConsentAccepted, setInquiryConsentAccepted] = useState(false);
  const [inquirySubmitted, setInquirySubmitted] = useState(false);

  // Anti-Bot & Spam protection states
  const [honeypotHp, setHoneypotHp] = useState('');
  const [captchaNum1, setCaptchaNum1] = useState(3);
  const [captchaNum2, setCaptchaNum2] = useState(4);
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const formLoadTimeRef = React.useRef(Date.now());

  // Instructor Detail & Achievements Modal State for Visitors
  const [selectedInstructorForModal, setSelectedInstructorForModal] = useState<Instructor | null>(null);

  const generateCaptcha = () => {
    const n1 = Math.floor(Math.random() * 7) + 2;
    const n2 = Math.floor(Math.random() * 7) + 1;
    setCaptchaNum1(n1);
    setCaptchaNum2(n2);
    setCaptchaAnswer('');
  };

  useEffect(() => {
    generateCaptcha();
  }, []);

  // KVKK & Legal Modal State
  type KvkkTab = 'kvkk' | 'consent' | 'cookie' | 'privacy';
  const [isKvkkModalOpen, setIsKvkkModalOpen] = useState(false);
  const [activeKvkkTab, setActiveKvkkTab] = useState<KvkkTab>('kvkk');

  const openKvkkModal = (tab: KvkkTab = 'kvkk') => {
    setActiveKvkkTab(tab);
    setIsKvkkModalOpen(true);
  };

  // Cookie Consent Banner State
  const [cookieConsent, setCookieConsent] = useState<string | null>(() => {
    try {
      return localStorage.getItem('bk_cookie_consent');
    } catch {
      return null;
    }
  });

  // Schedule Branch & Day Filter state
  const [selectedBranchTab, setSelectedBranchTab] = useState<string>(data.branches[0]?.id || 'all');
  const [selectedDayFilter, setSelectedDayFilter] = useState<string>('Pazartesi');

  // FAQ Accordion open index state
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Mobile navbar open state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Scroll detection state for sticky header backdrop styling
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSmoothScroll = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    const elem = document.querySelector(targetId);
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const phoneVal = data.settings.phone || '0532 000 0000';
  const whatsappVal = data.settings.whatsappPhone || phoneVal;
  const rawWaDigits = whatsappVal.replace(/[^0-9]/g, '');
  const waPhone = rawWaDigits.startsWith('0')
    ? '9' + rawWaDigits
    : rawWaDigits.startsWith('90')
    ? rawWaDigits
    : '90' + rawWaDigits;

  const rawInstagram = data.settings.instagramUrl || 'https://instagram.com';
  const instagramVal = rawInstagram.startsWith('http://') || rawInstagram.startsWith('https://')
    ? rawInstagram
    : `https://${rawInstagram}`;

  const emailVal = data.settings.email || 'info@bkjudoacademy.com';
  const cleanPhone = phoneVal.replace(/\s+/g, '');

  const heroMediaMode = data.settings.heroMediaMode || 'image';
  const heroImageUrl = data.settings.heroImageUrl || 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=1600&q=80';

  // Dynamic Content Fields from settings
  const vc = data.settings.visitorContent || {};

  // Section Visibility Flags (defaults to true if undefined or not false)
  const showHeroStats = vc.showHeroStats !== false;
  const showBranches = vc.showBranches !== false;
  const showSchedule = vc.showSchedule !== false;
  const showInstructors = vc.showInstructors !== false;
  const showInquiryForm = vc.showInquiryForm !== false;
  const showFaq = vc.showFaq !== false;

  const heroBadgeText = vc.heroBadgeText || "İstanbul'un 4 Seçkin Şubesinde Profesyonel Judo & Savunma Sanatları";
  const heroTitle = vc.heroTitle || "Disiplin, Güç ve Zihinsel Odaklanmaya";
  const heroHighlightTitle = vc.heroHighlightTitle || "BK Judo Academy";
  const heroDescription = vc.heroDescription || "Siyah kuşak ulusal ve uluslararası dereceli Sensei kadromuz, olimpik tatami zeminlerimiz, çocuk ve yetişkin gruplarımız ile 4 şubemizde hizmetinizdeyiz.";
  const heroPrimaryCtaText = vc.heroPrimaryCtaText || "Ücretsiz Tanışma Dersine Kaydol";
  const heroSecondaryCtaText = vc.heroSecondaryCtaText || "Haftalık Ders Programını Gör";

  const stat1Value = vc.stat1Value || "4";
  const stat1Label = vc.stat1Label || "Seçkin Şube";
  const stat2Value = vc.stat2Value || "500+";
  const stat2Label = vc.stat2Label || "Aktif Lisanslı Sporcu";
  const stat3Value = vc.stat3Value || "12+";
  const stat3Label = vc.stat3Label || "Siyah Kuşak Sensei";
  const stat4Value = vc.stat4Value || "%98";
  const stat4Label = vc.stat4Label || "Veli & Sporcu Memnuniyeti";

  const branchesSectionTitle = vc.branchesSectionTitle || "4 Seçkin Şubemiz";
  const branchesSectionSub = vc.branchesSectionSub || "Uluslararası standartlarda antrenman tatamileri, havalandırma sistemleri ve uzman antrenör kadrosu";

  const scheduleSectionTitle = vc.scheduleSectionTitle || "Ders Programı";
  const scheduleSectionSub = vc.scheduleSectionSub || "Şube seçimi yaparak çocuk, genç ve yetişkin Judo gruplarının güncel saatlerini inceleyebilirsiniz.";

  const instructorsSectionTitle = vc.instructorsSectionTitle || "Siyah Kuşak Sensei Kadromuz";
  const instructorsSectionSub = vc.instructorsSectionSub || "Milli takım tecrübeli ve pedagojik formasyonlu antrenörlerimiz ile güvenli gelişim";

  const inquiryTitle = vc.inquiryTitle || "Ücretsiz Tanışma Dersi Talebi";
  const inquirySub = vc.inquirySub || "Formu doldurun, tercih ettiğiniz şubemizin Sensei antrenörü sizi hemen arayıp ders saatinizi planlasın.";
  const inquiryBadge = vc.inquiryBadge || "İlk Antrenmanınız Bizden Hediye!";

  const faqs = vc.faqs && vc.faqs.length > 0 ? vc.faqs : [
    {
      q: 'Judo veya dövüş sanatlarına başlamak için yaş sınırı var mıdır?',
      a: '4 yaşından itibaren çocuk gruplarımız, genç ve yetişkin gruplarımız bulunmaktadır. Yaş sınırı olmaksızın her seviyedeki sporcumuz için özel müfredat ve antrenman düzeni uygulanır.',
    },
    {
      q: 'Daha önce hiç spor yapmadım, tanışma dersine katılabilir miyim?',
      a: 'Kesinlikle! İlk antrenmanımız temel oryantasyon ve esneklik üzerine kuruludur. Uzman Sensei kadromuz seviyenize özel ilgilenir.',
    },
    {
      q: 'Ücretsiz tanışma dersi için yanımda ne getirmeliyim?',
      a: 'Rahat bir eşofman altı ve tişört getirmeniz yeterlidir. Şubelerimizde giyinme odaları ve soyunma dolapları mevcuttur.',
    },
    {
      q: 'Şubelerinizde hangi dövüş ve savunma branşları eğitim vermektedir?',
      a: 'Orijinal Kodokan Judo, BJJ (Brazilian Jiu-Jitsu), Çocuk & Yetişkin Savunma Sanatları, PT (Kişisel Antrenman) ve Fiziksel Kondisyon programlarımız bulunmaktadır.',
    },
  ];

  // Helper to construct background video URL or direct video element
  const promoVideoUrl = data.settings.promoVideoUrl || '';
  const isDirectVideo = Boolean(
    promoVideoUrl &&
    (promoVideoUrl.toLowerCase().startsWith('data:video/') ||
      promoVideoUrl.toLowerCase().endsWith('.mp4') ||
      promoVideoUrl.toLowerCase().endsWith('.webm') ||
      promoVideoUrl.toLowerCase().endsWith('.ogg') ||
      promoVideoUrl.toLowerCase().endsWith('.mov') ||
      promoVideoUrl.toLowerCase().includes('/video/'))
  );

  const getBackgroundVideoEmbedUrl = () => {
    const rawUrl = promoVideoUrl || 'https://www.youtube.com/watch?v=iZoYuQBK3Mo';

    if (rawUrl.includes('vimeo.com')) {
      const parts = rawUrl.split('vimeo.com/');
      let vimeoId = parts[1] ? parts[1].split('?')[0].split('/')[0] : '';
      if (vimeoId) {
        return `https://player.vimeo.com/video/${vimeoId}?autoplay=1&loop=1&muted=1&background=1&autopause=0`;
      }
    }

    let videoId = 'iZoYuQBK3Mo';

    if (rawUrl.includes('youtu.be/')) {
      const parts = rawUrl.split('youtu.be/');
      if (parts[1]) videoId = parts[1].split('?')[0];
    } else if (rawUrl.includes('watch?v=')) {
      const parts = rawUrl.split('watch?v=');
      if (parts[1]) videoId = parts[1].split('&')[0];
    } else if (rawUrl.includes('embed/')) {
      const parts = rawUrl.split('embed/');
      if (parts[1]) videoId = parts[1].split('?')[0];
    } else if (rawUrl.includes('youtube.com/shorts/')) {
      const parts = rawUrl.split('youtube.com/shorts/');
      if (parts[1]) videoId = parts[1].split('?')[0];
    }

    return `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&loop=1&playlist=${videoId}&controls=0&showinfo=0&rel=0&iv_load_policy=3&disablekb=1&modestbranding=1&playsinline=1&enablejsapi=1`;
  };
  const backgroundVideoEmbedUrl = getBackgroundVideoEmbedUrl();

  // Handle Admin Navigation
  const goToAdmin = () => {
    window.location.hash = '#/yonetim';
    setIsVisitorView(false);
  };

  // Handle Inquiry Submit
  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 1. Anti-Bot Honeypot check
    if (honeypotHp) {
      // Fake success for spam bots
      setInquirySubmitted(true);
      return;
    }

    // 2. Anti-Bot Speed check (submitted under 1.5 seconds)
    if (Date.now() - formLoadTimeRef.current < 1500) {
      showToast('Çok hızlı form gönderimi algılandı. Lütfen birkaç saniye bekleyip tekrar deneyiniz.', 'error');
      return;
    }

    // 3. Mandatory Fields check
    if (!inquiryName.trim() || !inquiryPhone.trim()) {
      showToast('Lütfen adınızı ve telefon numaranızı giriniz.', 'error');
      return;
    }

    // 4. KVKK Consent check
    if (!inquiryKvkkAccepted) {
      showToast('Lütfen KVKK Aydınlatma Metnini okuyup onaylayınız.', 'error');
      return;
    }

    if (!inquiryConsentAccepted) {
      showToast('Lütfen Açık Rıza Metnini okuyup onaylayınız.', 'error');
      return;
    }

    // 5. Anti-Bot Math Captcha check
    const expectedCaptcha = captchaNum1 + captchaNum2;
    if (parseInt(captchaAnswer.trim(), 10) !== expectedCaptcha) {
      showToast(`Güvenlik doğrulaması cevabı hatalı! (${captchaNum1} + ${captchaNum2} = ?)`, 'error');
      generateCaptcha();
      return;
    }

    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const selectedBranchObj = data.branches.find((b) => b.id === inquiryBranch);
    const branchName = selectedBranchObj ? selectedBranchObj.name : 'Şube';

    try {
      const resp = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: inquiryName.trim(),
          phone: inquiryPhone.trim(),
          branchId: inquiryBranch,
          message: inquiryMessage.trim() || `${branchName} şubesinde ücretsiz tanışma dersi kaydı.`,
        }),
      });
      const json = await resp.json();
      if (!json.success) {
        showToast(json.error || 'Talebiniz iletilemedi. Lütfen tekrar deneyin.', 'error');
        return;
      }
    } catch (err) {
      console.warn('Contact API error:', err);
    }

    setInquirySubmitted(true);
    showToast('🎉 Talebiniz başarıyla kaydedildi! Müşteri temsilcimiz sizi arayacaktır.');
  };

  // Filter Schedule by Branch and Day
  const getFilteredSchedule = () => {
    let list = data.schedule || [];

    if (selectedBranchTab !== 'all') {
      list = list.filter((item) => item.branchId === selectedBranchTab);
    }

    if (selectedDayFilter) {
      list = list.filter((item) => item.day === selectedDayFilter);
    }

    // Sort by Day sequence and Time
    const dayOrder: Record<string, number> = {
      Pazartesi: 1,
      Salı: 2,
      Çarşamba: 3,
      Perşembe: 4,
      Cuma: 5,
      Cumartesi: 6,
      Pazar: 7,
    };

    return [...list].sort((a, b) => {
      const dayDiff = (dayOrder[a.day] || 99) - (dayOrder[b.day] || 99);
      if (dayDiff !== 0) return dayDiff;
      return a.timeSlot.localeCompare(b.timeSlot);
    });
  };
  const filteredSchedule = getFilteredSchedule();

  // Pre-fill branch in inquiry form when visitor clicks on a schedule card
  const handleSelectClassForInquiry = (slot: ClassSlot) => {
    setInquiryBranch(slot.branchId);
    setInquiryMessage(`${slot.day} günü ${slot.timeSlot} saatindeki "${slot.title}" dersi için kayıt bilgisi almak istiyorum.`);
    
    // Scroll smoothly to inquiry form
    const elem = document.getElementById('inquiry-form');
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const activeBranchName =
    selectedBranchTab === 'all'
      ? 'Tüm Şubelerimiz'
      : data.branches.find((b) => b.id === selectedBranchTab)?.name || 'Şube';

  return (
    <div className="relative min-h-screen bg-slate-950 text-slate-100 selection:bg-amber-500 selection:text-slate-950 overflow-x-clip font-sans scroll-smooth scroll-pt-24">
      {/* ========================================================================= */}
      {/* TOP FLOATING NAVBAR / HEADER                                             */}
      {/* ========================================================================= */}
      <header
        className={`sticky top-0 z-50 w-full transition-all duration-300 backdrop-blur-2xl ${
          isScrolled
            ? 'bg-slate-950/95 border-b border-amber-500/30 shadow-[0_10px_30px_rgba(0,0,0,0.8)] py-0.5'
            : 'bg-slate-950/80 border-b border-slate-800/80 shadow-xl'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BkJudoLogo size="md" />
            
          </div>

          {/* Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-bold text-slate-300">
            <a
              href="#about"
              onClick={(e) => handleSmoothScroll(e, '#about')}
              className="hover:text-amber-400 transition cursor-pointer"
            >
              Ana Sayfa
            </a>
            <button
              type="button"
              onClick={() => setIsAboutModalOpen(true)}
              className="hover:text-amber-400 text-slate-300 transition cursor-pointer font-bold text-xs flex items-center gap-1.5 py-1 px-2 rounded-lg hover:bg-slate-900 border border-transparent hover:border-slate-800"
            >
              <Info className="w-3.5 h-3.5 text-amber-400" />
              <span>Hakkımızda</span>
            </button>
            {showBranches && (
              <a
                href="#branches"
                onClick={(e) => handleSmoothScroll(e, '#branches')}
                className="hover:text-amber-400 transition cursor-pointer"
              >
                Şubelerimiz
              </a>
            )}
            {showInstructors && (
              <a
                href="#trainers"
                onClick={(e) => handleSmoothScroll(e, '#trainers')}
                className="hover:text-amber-400 transition cursor-pointer"
              >
                Sensei Kadrosu
              </a>
            )}
            {showInquiryForm && (
              <a
                href="#inquiry-form"
                onClick={(e) => handleSmoothScroll(e, '#inquiry-form')}
                className="hover:text-amber-400 transition cursor-pointer"
              >
                Tanışma Dersi
              </a>
            )}
            {showSchedule && (
              <a
                href="#schedule"
                onClick={(e) => handleSmoothScroll(e, '#schedule')}
                className="hover:text-amber-400 transition flex items-center gap-1.5 text-amber-400 bg-amber-500/10 px-3 py-1.5 rounded-xl border border-amber-500/30 hover:bg-amber-500/20 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Ders Programı</span>
              </a>
            )}
          </nav>

          {/* Contact & Social Media Icon Links */}
          <div className="flex items-center gap-2">
            {/* Phone */}
            <a
              href={`tel:${cleanPhone}`}
              className="p-2.5 bg-slate-900/90 hover:bg-emerald-500/20 text-slate-300 hover:text-emerald-400 border border-slate-800 hover:border-emerald-500/40 rounded-xl transition-all shadow-sm active:scale-95 cursor-pointer flex items-center justify-center"
              title="Telefon ile Arayın"
            >
              <Phone className="w-4 h-4 text-emerald-400" />
            </a>

            {/* WhatsApp */}
            <a
              href={`https://wa.me/${waPhone}?text=Merhaba,%20BK%20Judo%20Academy%20hakkında%20bilgi%20almak%20istiyorum.`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2.5 bg-slate-900/90 hover:bg-emerald-500/20 text-slate-300 hover:text-emerald-400 border border-slate-800 hover:border-emerald-500/40 rounded-xl transition-all shadow-sm active:scale-95 cursor-pointer flex items-center justify-center"
              title="WhatsApp İletişim Hatı"
            >
              <MessageCircle className="w-4 h-4 text-emerald-400 fill-emerald-400/20" />
            </a>

            {/* Instagram */}
            <a
              href={instagramVal}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2.5 bg-slate-900/90 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 border border-slate-800 hover:border-rose-500/40 rounded-xl transition-all shadow-sm active:scale-95 cursor-pointer flex items-center justify-center"
              title="Instagram"
            >
              <Instagram className="w-4 h-4 text-rose-400" />
            </a>

            {/* Email */}
            <a
              href={`mailto:${emailVal}`}
              className="p-2.5 bg-slate-900/90 hover:bg-sky-500/20 text-slate-300 hover:text-sky-400 border border-slate-800 hover:border-sky-500/40 rounded-xl transition-all shadow-sm active:scale-95 cursor-pointer flex items-center justify-center"
              title="E-posta Gönder"
            >
              <Mail className="w-4 h-4 text-sky-400" />
            </a>

            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-xl transition-all active:scale-95 cursor-pointer flex items-center justify-center ml-1"
              aria-label="Menü Aç / Kapat"
            >
              {mobileMenuOpen ? <X className="w-5 h-5 text-amber-400" /> : <Menu className="w-5 h-5 text-amber-400" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer / Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-slate-950/95 backdrop-blur-2xl border-t border-slate-800/80 px-4 py-5 shadow-2xl space-y-3 transition-all animate-in fade-in slide-in-from-top-2">
            <nav className="flex flex-col gap-2.5 font-bold text-sm text-slate-200">
              <a
                href="#about"
                onClick={(e) => {
                  setMobileMenuOpen(false);
                  handleSmoothScroll(e, '#about');
                }}
                className="px-4 py-2.5 rounded-xl hover:bg-slate-900 text-slate-200 hover:text-amber-400 transition flex items-center justify-between"
              >
                <span>Ana Sayfa</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsAboutModalOpen(true);
                }}
                className="px-4 py-2.5 rounded-xl hover:bg-slate-900 text-slate-200 hover:text-amber-400 transition flex items-center justify-between text-left w-full cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-amber-400" />
                  <span>Hakkımızda</span>
                </span>
                <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full font-semibold border border-amber-500/30">
                  Kulüp Detayı
                </span>
              </button>
              {showBranches && (
                <a
                  href="#branches"
                  onClick={(e) => {
                    setMobileMenuOpen(false);
                    handleSmoothScroll(e, '#branches');
                  }}
                  className="px-4 py-2.5 rounded-xl hover:bg-slate-900 text-slate-200 hover:text-amber-400 transition flex items-center justify-between"
                >
                  <span>Şubelerimiz</span>
                </a>
              )}
              {showInstructors && (
                <a
                  href="#trainers"
                  onClick={(e) => {
                    setMobileMenuOpen(false);
                    handleSmoothScroll(e, '#trainers');
                  }}
                  className="px-4 py-2.5 rounded-xl hover:bg-slate-900 text-slate-200 hover:text-amber-400 transition flex items-center justify-between"
                >
                  <span>Sensei Kadrosu</span>
                </a>
              )}
              {showInquiryForm && (
                <a
                  href="#inquiry-form"
                  onClick={(e) => {
                    setMobileMenuOpen(false);
                    handleSmoothScroll(e, '#inquiry-form');
                  }}
                  className="px-4 py-2.5 rounded-xl hover:bg-slate-900 text-slate-200 hover:text-amber-400 transition flex items-center justify-between"
                >
                  <span>Tanışma Dersi</span>
                </a>
              )}
              {showSchedule && (
                <a
                  href="#schedule"
                  onClick={(e) => {
                    setMobileMenuOpen(false);
                    handleSmoothScroll(e, '#schedule');
                  }}
                  className="px-4 py-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center gap-2 font-black justify-center shadow-lg"
                >
                  <Calendar className="w-4 h-4 text-amber-400" />
                  <span>Ders Programı</span>
                </a>
              )}
            </nav>
          </div>
        )}
      </header>

      {/* ========================================================================= */}
      {/* 2. HERO SECTION WITH 100% FULL WIDTH BACKGROUND MEDIA & CONTENT           */}
      {/* ========================================================================= */}
      <section id="about" className="relative w-full overflow-hidden py-24 sm:py-32 px-4 sm:px-6 lg:px-8 text-center border-b border-slate-900/80">
        {/* HERO FULL-BLEED BACKGROUND MEDIA LAYER (Image or Video) */}
        <div className="absolute inset-0 w-full h-full z-0 overflow-hidden pointer-events-none select-none">
          {heroMediaMode === 'image' || (!promoVideoUrl && heroMediaMode === 'video') ? (
            <img
              src={heroImageUrl}
              alt="BK Judo Hero Background"
              className="absolute inset-0 w-full h-full min-w-full min-h-full object-cover filter brightness-[0.65] contrast-110 saturate-125 scale-105 transition-transform duration-1000"
            />
          ) : isDirectVideo ? (
            <video
              src={promoVideoUrl}
              autoPlay
              loop
              muted
              playsInline
              onEnded={(e) => {
                e.currentTarget.currentTime = 0;
                e.currentTarget.play().catch(() => {});
              }}
              className="absolute inset-0 w-full h-full object-cover filter brightness-[0.55] contrast-120 saturate-125 scale-105"
            />
          ) : (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[177.78vh] min-w-full h-[56.25vw] min-h-full pointer-events-none flex items-center justify-center">
              <iframe
                src={backgroundVideoEmbedUrl}
                className="w-full h-full min-w-full min-h-full filter brightness-[0.55] contrast-120 saturate-125 pointer-events-none border-0"
                allow="autoplay; muted; fullscreen; picture-in-picture"
                title="BK Judo Promo Ambient Background"
              />
            </div>
          )}
          {/* Layered luxury dark gradients & ambient radial glow */}
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/40 to-slate-950/95 z-10 pointer-events-none" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.18)_0%,transparent_70%)] z-10 pointer-events-none" />
        </div>

        {/* HERO CONTENT CONTAINER */}
        <div className="max-w-7xl mx-auto space-y-8 relative z-20">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 text-xs font-black uppercase tracking-widest shadow-lg backdrop-blur-md animate-pulse">
            <Award className="w-4 h-4 text-amber-400" />
            <span>{heroBadgeText}</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white max-w-5xl mx-auto leading-[1.15]">
            {heroTitle} <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-rose-400 to-emerald-400 drop-shadow-sm">
              {heroHighlightTitle}
            </span>
          </h1>

          <p className="text-slate-300 text-base sm:text-xl max-w-3xl mx-auto leading-relaxed font-normal">
            {heroDescription}
          </p>

          {/* Hero CTA Group */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            {showInquiryForm && (
              <a
                href="#inquiry-form"
                onClick={(e) => handleSmoothScroll(e, '#inquiry-form')}
                className="px-8 py-4 bg-slate-900/90 hover:bg-slate-800 text-slate-100 border border-slate-700 rounded-2xl text-sm font-bold transition backdrop-blur-md flex items-center gap-2 hover:border-amber-500/50 cursor-pointer"
              >
                <Flame className="w-5 h-5 text-amber-400" />
                <span>{heroPrimaryCtaText}</span>
              </a>
            )}

            {showSchedule && (
              <a
                href="#schedule"
                onClick={(e) => handleSmoothScroll(e, '#schedule')}
                className="px-8 py-4 bg-slate-900/90 hover:bg-slate-800 text-slate-100 border border-slate-700 rounded-2xl text-sm font-bold transition backdrop-blur-md flex items-center gap-2 hover:border-amber-500/50 cursor-pointer"
              >
                <Calendar className="w-5 h-5 text-amber-400" />
                <span>{heroSecondaryCtaText}</span>
              </a>
            )}
          </div>

          {/* Hero KPI Stats Bar */}
          {showHeroStats && (
            <div className="pt-10 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
              {[
                { value: stat1Value, label: stat1Label, icon: Building2, color: 'text-amber-400' },
                { value: stat2Value, label: stat2Label, icon: Users, color: 'text-emerald-400' },
                { value: stat3Value, label: stat3Label, icon: Award, color: 'text-sky-400' },
                { value: stat4Value, label: stat4Label, icon: Star, color: 'text-rose-400' },
              ].map((stat, idx) => (
                <div
                  key={idx}
                  className="p-5 bg-slate-900/70 border border-slate-800/80 rounded-2xl backdrop-blur-xl shadow-xl hover:border-slate-700 transition"
                >
                  <stat.icon className={`w-6 h-6 ${stat.color} mx-auto mb-2`} />
                  <div className="text-3xl font-black text-white">{stat.value}</div>
                  <div className="text-xs text-slate-400 font-medium mt-1">{stat.label}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
               {/* ========================================================================= */}
      {/* 3. BRANCH LOCATIONS SHOWCASE                                             */}
      {/* ========================================================================= */}
      {showBranches && (
        <section id="branches" className="py-16 px-4 max-w-7xl mx-auto border-t border-slate-900/80">
          <div className="text-center mb-12 space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 text-xs font-bold border border-amber-500/20">
              <Building2 className="w-3.5 h-3.5" />
              <span>Lokasyonlarımız</span>
            </div>
            <h2 className="text-3xl font-black text-white">{branchesSectionTitle}</h2>
            <p className="text-slate-400 text-xs max-w-lg mx-auto">
              {branchesSectionSub}
            </p>
          </div>

          <div
            className={
              data.branches.length === 1
                ? 'grid grid-cols-1 max-w-lg mx-auto gap-6 w-full'
                : data.branches.length === 2
                ? 'grid grid-cols-1 sm:grid-cols-2 gap-6 w-full'
                : data.branches.length === 3
                ? 'grid grid-cols-1 md:grid-cols-3 gap-6 w-full'
                : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 w-full'
            }
          >
            {data.branches.map((b, index) => {
              const defaultImages = [
                'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=800&q=80',
                'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&q=80',
                'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&q=80',
              ];
              const branchImg = b.imageUrl || defaultImages[index % defaultImages.length];
              const badgeText = b.statusBadge || 'Aktif Dojo';
              const defaultNotes = [
                '"Büyük minder alanı, tatami standartları IJF onaylı."',
                '"Salı - Perşembe - Cumartesi seansları tahsis edilmiştir."',
                '"Yetişkin ve Siyah Kuşak müsabık grubu antrenmanları yapılıyor."',
              ];
              const noteText = b.notes ? `"${b.notes.replace(/^"|"$/g, '')}"` : defaultNotes[index % defaultNotes.length];

              return (
                <div
                  key={b.id}
                  className="w-full bg-[#121826] border border-slate-800/90 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden group transition-all duration-300 hover:border-slate-700 hover:shadow-[0_10px_30px_rgba(0,0,0,0.5)] flex flex-col justify-between"
                >
                  {/* Branch Image Container with Badge */}
                  <div className="relative w-full h-48 sm:h-52 overflow-hidden bg-slate-900 shrink-0">
                    <img
                      src={branchImg}
                      alt={b.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#121826] via-transparent to-black/30" />
                    
                    {/* Badge */}
                    <div className="absolute top-3.5 left-3.5 bg-red-600 text-white font-extrabold text-[11px] px-3 py-1 rounded-full shadow-lg border border-red-500/50 flex items-center gap-1.5 tracking-wide">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      <span>{badgeText}</span>
                    </div>
                  </div>

                  {/* Card Content Body */}
                  <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between space-y-4">
                    <div>
                      {/* Branch Name */}
                      <h3 className="font-extrabold text-lg sm:text-xl text-white leading-tight mb-2 group-hover:text-amber-400 transition-colors">
                        {b.name}
                      </h3>

                      {/* Location & Address */}
                      <p className="text-xs text-slate-400 flex items-start gap-1.5 leading-relaxed">
                        <MapPin className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                        <span>{b.address}</span>
                      </p>
                    </div>

                    <div className="space-y-3 pt-2">
                      {/* Phone / Contact Line */}
                      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 text-slate-400 font-medium">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          <span>İletişim</span>
                        </span>
                        <span className="font-extrabold text-white text-sm font-mono tracking-wide">{b.phone}</span>
                      </div>

                      {/* Notes / Particulars Box */}
                      <div className="bg-[#1a2333]/90 border border-slate-800/80 rounded-xl p-3 text-xs italic text-slate-300 leading-relaxed">
                        {noteText}
                      </div>

                      {/* CTA Action Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBranchTab(b.id);
                          setInquiryBranch(b.id);
                          const elem = document.getElementById('inquiry-form') || document.getElementById('schedule');
                          if (elem) elem.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="w-full py-3 px-4 bg-[#1e283a] hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 border border-slate-700/60 shadow-md cursor-pointer group/btn"
                      >
                        <span>Bu Salonda Kayıt Oluştur</span>
                        <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover/btn:text-amber-400 transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* 4. CLASS SCHEDULE / TIMETABLE SECTION WITH BRANCH TABS (DERS PROGRAMI)    */}
      {/* ========================================================================= */}
      {showSchedule && (
        <section id="schedule" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="bg-slate-900/80 border border-slate-800/90 rounded-3xl p-6 sm:p-10 backdrop-blur-2xl shadow-2xl space-y-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800/80 pb-6">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-extrabold border border-emerald-500/20 mb-2">
                  <Calendar className="w-4 h-4" />
                  <span>Haftalık Antrenman Saatleri</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-white">
                  {scheduleSectionTitle} ({activeBranchName})
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  {scheduleSectionSub}
                </p>
              </div>

              {showInquiryForm && (
                <a
                  href="#inquiry-form"
                  onClick={(e) => {
                    if (selectedBranchTab !== 'all') {
                      setInquiryBranch(selectedBranchTab);
                    }
                    handleSmoothScroll(e, '#inquiry-form');
                  }}
                  className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs transition shadow-lg shadow-emerald-500/20 flex items-center gap-2 shrink-0 self-start md:self-auto cursor-pointer"
                >
                  <Flame className="w-4 h-4" />
                  <span>Ücretsiz Deneme Dersi Al</span>
                </a>
              )}
            </div>

            {/* BRANCH TAB SWITCHER */}
            <div className="space-y-4">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <Building2 className="w-4 h-4 text-amber-400" />
                <span>1. Şubenizi Seçin:</span>
              </div>

              <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-none">
                <button
                  onClick={() => setSelectedBranchTab('all')}
                  className={`px-5 py-3 rounded-2xl text-xs font-extrabold transition shrink-0 border flex items-center gap-2 ${
                    selectedBranchTab === 'all'
                      ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 border-amber-400 shadow-lg shadow-amber-500/20 scale-105'
                      : 'bg-slate-800/80 text-slate-300 border-slate-700/80 hover:bg-slate-750'
                  }`}
                >
                  <span>🏢 Tüm Şubeler</span>
                  <span className="bg-slate-950/40 text-xs px-2 py-0.5 rounded-full">
                    {data.schedule.length}
                  </span>
                </button>

                {data.branches.map((b) => {
                  const count = data.schedule.filter((s) => s.branchId === b.id).length;
                  return (
                    <button
                      key={b.id}
                      onClick={() => {
                        setSelectedBranchTab(b.id);
                        setInquiryBranch(b.id);
                      }}
                      className={`px-5 py-3 rounded-2xl text-xs font-extrabold transition shrink-0 border flex items-center gap-2 ${
                        selectedBranchTab === b.id
                          ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 border-amber-400 shadow-lg shadow-amber-500/20 scale-105'
                          : 'bg-slate-800/80 text-slate-300 border-slate-700/80 hover:bg-slate-750'
                      }`}
                    >
                      <span>🥋 {b.name}</span>
                      <span className="bg-slate-950/40 text-xs px-2 py-0.5 rounded-full">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* DAY FILTER CHIPS */}
            <div className="pt-2 space-y-3">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-400" />
                <span>2. Gün Seçin:</span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {DAYS_OF_WEEK.map((day) => (
                  <button
                    key={day}
                    onClick={() => setSelectedDayFilter(day)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition border ${
                      selectedDayFilter === day
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md'
                        : 'bg-slate-800/60 border-slate-700/60 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            {/* SCHEDULE LIST DISPLAY */}
            <div className="pt-4">
              {filteredSchedule.length === 0 ? (
                <div className="p-12 text-center bg-slate-950/60 rounded-2xl border border-slate-800 space-y-3">
                  <Calendar className="w-12 h-12 text-slate-600 mx-auto" />
                  <h3 className="text-base font-bold text-white">Seçili Gün ve Şubeye Uygun Ders Bulunamadı</h3>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Lütfen farklı bir şube veya gün seçerek güncel antrenman saatlerini görüntüleyin.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {filteredSchedule.map((slot) => {
                    const branchObj = data.branches.find((b) => b.id === slot.branchId);
                    const branchName = branchObj ? branchObj.name : 'Dojo';

                    return (
                      <div
                        key={slot.id}
                        className="bg-slate-950/80 border border-slate-800 hover:border-amber-500/50 rounded-2xl p-4.5 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 group hover:shadow-lg hover:shadow-amber-500/5"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-extrabold text-base text-white group-hover:text-amber-400 transition">
                              {slot.title}
                            </h4>
                            <span className="px-2.5 py-0.5 bg-amber-500/10 text-amber-300 border border-amber-500/20 rounded-md text-xs font-extrabold">
                              {slot.day}
                            </span>
                            <span className="px-2.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-md text-xs font-extrabold flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-emerald-400" />
                              <span>{slot.timeSlot}</span>
                            </span>
                          </div>

                          <div className="flex items-center gap-3 text-xs text-slate-400 flex-wrap">
                            <span className="flex items-center gap-1 font-semibold text-slate-300">
                              <Building2 className="w-3.5 h-3.5 text-amber-400" />
                              {branchName}
                            </span>
                            <span className="hidden sm:inline text-slate-700">•</span>
                            <span>Eğitmen: <strong className="text-white">{slot.instructorName}</strong></span>
                          </div>
                        </div>

                        {/* Action Button */}
                        {showInquiryForm && (
                          <button
                            type="button"
                            onClick={() => handleSelectClassForInquiry(slot)}
                            className="px-4 py-2.5 bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 transition flex items-center justify-center gap-2 group-hover:border-amber-400 cursor-pointer shrink-0 self-stretch sm:self-auto"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Katıl & Bilgi Al</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* 5. INSTRUCTORS & SENSEI SHOWCASE                                         */}
      {/* ========================================================================= */}
      {showInstructors && (
        <section id="trainers" className="py-16 px-4 max-w-7xl mx-auto border-t border-slate-900">
          <div className="text-center mb-12 space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 text-rose-400 text-xs font-bold border border-rose-500/20">
              <Award className="w-3.5 h-3.5" />
              <span>Uzman Antrenörlerimiz</span>
            </div>
            <h2 className="text-3xl font-black text-white">{instructorsSectionTitle}</h2>
            <p className="text-slate-400 text-xs max-w-lg mx-auto">
              {instructorsSectionSub}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6 w-full">
            {data.instructors.map((trainer) => {
              const achievements = trainer.achievements || [];
              const goldCount = achievements.filter((a) => {
                const r = String(a.rank).toLowerCase().trim();
                return r === '1' || r === 'champion' || r.includes('altın') || r.includes('gold') || r.includes('1.');
              }).length;
              const silverCount = achievements.filter((a) => {
                const r = String(a.rank).toLowerCase().trim();
                return r === '2' || r === 'finalist' || r.includes('gümüş') || r.includes('silver') || r.includes('2.');
              }).length;
              const bronzeCount = achievements.filter((a) => {
                const r = String(a.rank).toLowerCase().trim();
                return r === '3' || r === 'semi_finalist' || r.includes('bronz') || r.includes('bronze') || r.includes('3.');
              }).length;

              return (
                <div
                  key={trainer.id}
                  onClick={() => setSelectedInstructorForModal(trainer)}
                  className="w-full bg-slate-900/90 border border-slate-800 hover:border-amber-400/60 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 lg:p-6 shadow-xl text-center space-y-3 sm:space-y-4 transition-all duration-300 group backdrop-blur-xl transform hover:-translate-y-1.5 cursor-pointer relative overflow-hidden flex flex-col justify-between"
                  title="Detaylı profil ve madalyaları görmek için tıklayınız"
                >
                  {/* Subtle hover glow */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />

                  <div>
                    {/* Photo with Gold Ring */}
                    <div className="relative w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 mx-auto rounded-2xl sm:rounded-3xl overflow-hidden border-2 border-amber-400/60 shadow-[0_0_15px_rgba(245,158,11,0.2)] group-hover:border-amber-400 group-hover:scale-105 transition-all duration-300 bg-slate-950">
                      <img
                        src={trainer.photoUrl || 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=400'}
                        alt={trainer.fullName}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                      {trainer.danDegree && (
                        <div className="absolute bottom-1 sm:bottom-1.5 inset-x-1.5 sm:inset-x-2 bg-slate-950/90 backdrop-blur-sm border border-amber-500/40 text-amber-300 text-[9px] sm:text-[10px] font-extrabold py-0.5 rounded-md sm:rounded-lg shadow truncate">
                          {trainer.danDegree}
                        </div>
                      )}
                    </div>

                    <div className="mt-3 sm:mt-4 space-y-0.5 sm:space-y-1">
                      <h3 className="font-black text-sm sm:text-base lg:text-lg text-white group-hover:text-amber-400 transition-colors truncate">
                        {trainer.fullName}
                      </h3>
                      <p className="text-[11px] sm:text-xs font-bold text-amber-400/90 truncate">{trainer.title}</p>
                      <p className="text-[10px] sm:text-xs text-slate-400 line-clamp-1">{trainer.specialty}</p>
                    </div>

                    {/* Medal Badges Highlight */}
                    {achievements.length > 0 && (
                      <div className="mt-2.5 sm:mt-3.5 p-1.5 sm:p-2 rounded-xl sm:rounded-2xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-center gap-1 sm:gap-2 text-[10px] sm:text-xs flex-wrap">
                        {goldCount > 0 && (
                          <span className="inline-flex items-center gap-0.5 sm:gap-1 text-[10px] sm:text-[11px] font-extrabold text-amber-300 bg-amber-500/15 px-1.5 sm:px-2 py-0.5 rounded-lg border border-amber-500/30">
                            <span>🥇</span>
                            <span>{goldCount}</span>
                          </span>
                        )}
                        {silverCount > 0 && (
                          <span className="inline-flex items-center gap-0.5 sm:gap-1 text-[10px] sm:text-[11px] font-extrabold text-slate-200 bg-slate-400/15 px-1.5 sm:px-2 py-0.5 rounded-lg border border-slate-400/30">
                            <span>🥈</span>
                            <span>{silverCount}</span>
                          </span>
                        )}
                        {bronzeCount > 0 && (
                          <span className="inline-flex items-center gap-0.5 sm:gap-1 text-[10px] sm:text-[11px] font-extrabold text-orange-300 bg-orange-600/15 px-1.5 sm:px-2 py-0.5 rounded-lg border border-orange-600/30">
                            <span>🥉</span>
                            <span>{bronzeCount}</span>
                          </span>
                        )}
                        <span className="text-[9px] sm:text-[10px] text-slate-400 font-bold hidden xs:inline">Madalya</span>
                      </div>
                    )}
                  </div>

                  {/* Card Action footer */}
                  <div className="pt-2.5 sm:pt-3 border-t border-slate-800/80 flex items-center justify-between text-[10px] sm:text-xs">
                    <span className="text-[10px] sm:text-[11px] text-slate-400 font-medium">
                      {trainer.activeStudentCount || 20}+ Sporcu
                    </span>
                    <span className="text-amber-400 font-extrabold text-[10px] sm:text-[11px] group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5 sm:gap-1">
                      <span>Başarılar</span>
                      <ArrowRight className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* 6. PROSPECTIVE MEMBER INQUIRY FORM                                       */}
      {/* ========================================================================= */}
      {showInquiryForm && (
        <section id="inquiry-form" className="py-20 px-4 max-w-3xl mx-auto">
          <div className="bg-slate-900/90 border border-slate-800 p-8 sm:p-10 rounded-3xl shadow-2xl backdrop-blur-2xl text-center space-y-6 relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs font-extrabold uppercase tracking-widest">
              <Flame className="w-4 h-4" />
              <span>{inquiryBadge}</span>
            </div>

            <h2 className="text-3xl font-black text-white">{inquiryTitle}</h2>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
              {inquirySub}
            </p>

            {inquirySubmitted ? (
              <div className="p-8 bg-emerald-950/80 border border-emerald-800/80 rounded-2xl text-emerald-200 text-xs space-y-3 shadow-xl">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                <h3 className="font-extrabold text-base text-white">Talebiniz Başarıyla Alındı!</h3>
                <p className="text-slate-300 leading-relaxed max-w-md mx-auto">
                  Sensei antrenörümüz ve müşteri temsilcimiz en kısa sürede vermiş olduğunuz telefon numarasından sizinle iletişime geçecektir.
                </p>
                <button
                  onClick={() => setInquirySubmitted(false)}
                  className="mt-4 px-6 py-2.5 bg-emerald-500 text-slate-950 font-bold rounded-xl text-xs hover:bg-emerald-400 transition cursor-pointer"
                >
                  Yeni Form Doldur
                </button>
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} className="space-y-4 text-xs text-left">
                {/* Anti-Bot Honeypot Field (Hidden) */}
                <input
                  type="text"
                  name="user_website_url_hp"
                  value={honeypotHp}
                  onChange={(e) => setHoneypotHp(e.target.value)}
                  className="hidden"
                  tabIndex={-1}
                  autoComplete="off"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold mb-1 text-slate-300">Adınız Soyadınız *</label>
                    <input
                      type="text"
                      required
                      value={inquiryName}
                      onChange={(e) => setInquiryName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      placeholder="Örn: Ahmet Yılmaz"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1 text-slate-300">Telefon Numaranız *</label>
                    <input
                      type="text"
                      required
                      value={inquiryPhone}
                      onChange={(e) => setInquiryPhone(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      placeholder="0532 000 00 00"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Tercih Ettiğiniz Şube</label>
                  <select
                    value={inquiryBranch}
                    onChange={(e) => setInquiryBranch(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-3 text-slate-100 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {data.branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.address})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Mesajınız / Notunuz (Opsiyonel)</label>
                  <textarea
                    rows={3}
                    value={inquiryMessage}
                    onChange={(e) => setInquiryMessage(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-3 text-slate-100 text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    placeholder="Çocuk judo grupları, yetişkin özel dersler veya yaş/saat sorgusu ile ilgili notunuzu yazabilirsiniz..."
                  />
                </div>

                {/* Anti-Bot CAPTCHA Field */}
                <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1">
                  <label className="block font-semibold text-slate-300 text-[11px] flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-amber-400">
                      <Bot className="w-3.5 h-3.5" /> Güvenlik Doğrulaması (Spam Koruması) *
                    </span>
                    <span className="text-amber-400 font-bold bg-slate-900 px-2 py-0.5 rounded border border-amber-500/30">
                      {captchaNum1} + {captchaNum2} = ?
                    </span>
                  </label>
                  <input
                    type="number"
                    required
                    value={captchaAnswer}
                    onChange={(e) => setCaptchaAnswer(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-lg p-2.5 text-slate-100 text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    placeholder="Toplama sonucunu yazınız..."
                  />
                </div>

                {/* KVKK & Açık Rıza Consent Checkboxes */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      id="inquiryKvkk"
                      checked={inquiryKvkkAccepted}
                      onChange={(e) => setInquiryKvkkAccepted(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded bg-slate-950 border-slate-700 text-amber-500 focus:ring-amber-500 focus:ring-offset-slate-900 cursor-pointer accent-amber-500 shrink-0"
                    />
                    <label htmlFor="inquiryKvkk" className="text-[11px] text-slate-300 leading-snug cursor-pointer select-none">
                      <span className="text-amber-400 font-bold">*</span> Kişisel verilerimin{' '}
                      <button
                        type="button"
                        onClick={() => openKvkkModal('kvkk')}
                        className="text-amber-400 underline font-bold hover:text-amber-300 transition"
                      >
                        KVKK Aydınlatma Metni
                      </button>{' '}
                      kapsamında işlenmesini ve tarafımla iletişime geçilmesini onaylıyorum.
                    </label>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      id="inquiryConsent"
                      checked={inquiryConsentAccepted}
                      onChange={(e) => setInquiryConsentAccepted(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded bg-slate-950 border-slate-700 text-amber-500 focus:ring-amber-500 focus:ring-offset-slate-900 cursor-pointer accent-amber-500 shrink-0"
                    />
                    <label htmlFor="inquiryConsent" className="text-[11px] text-slate-300 leading-snug cursor-pointer select-none">
                      <span className="text-amber-400 font-bold">*</span> Sağlık/özel verilerimin işlenmesi, görsel-işitsel antrenman içeriklerinin yayınlanması ve bilgilendirme iletileri için{' '}
                      <button
                        type="button"
                        onClick={() => openKvkkModal('consent')}
                        className="text-amber-400 underline font-bold hover:text-amber-300 transition"
                      >
                        Açık Rıza Metni
                      </button>
                      'ni okudum ve onaylıyorum.
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-slate-900/90 hover:bg-slate-800 text-slate-100 border border-slate-700 rounded-xl text-sm font-bold transition backdrop-blur-md flex items-center justify-center gap-2 hover:border-amber-500/50 cursor-pointer shadow-lg active:scale-98"
                >
                  <Send className="w-4 h-4 text-amber-400" />
                  <span>Ücretsiz Deneme Dersi İçin Hemen Kaydol</span>
                </button>
              </form>
            )}
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* 7. FAQ ACCORDION SECTION                                                 */}
      {/* ========================================================================= */}
      {showFaq && (
        <section className="py-16 px-4 max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-black text-white">Sıkça Sorulan Sorular</h2>
            <p className="text-xs text-slate-400 mt-1">Aklınıza takılan tüm soruların yanıtları</p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden backdrop-blur-xl transition"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 font-bold text-sm text-white hover:text-amber-400 transition cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-amber-400 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-xs text-slate-300 leading-relaxed border-t border-slate-800/60 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* FOOTER                                                                   */}
      {/* ========================================================================= */}
      <footer className="py-12 border-t border-slate-900/80 text-center text-xs text-slate-500 bg-slate-950/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <BkJudoLogo size="sm" showText={false} />
              <span className="font-bold text-slate-200 text-sm">BK Judo Academy © 2026</span>
            </div>

            {/* KVKK / Legal Links */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-4 text-[11px] text-slate-300">
              <button
                type="button"
                onClick={() => openKvkkModal('kvkk')}
                className="hover:text-amber-400 underline transition cursor-pointer"
              >
                KVKK Aydınlatma Metni
              </button>
              <span className="text-slate-700">•</span>
              <button
                type="button"
                onClick={() => openKvkkModal('consent')}
                className="hover:text-amber-400 underline transition cursor-pointer"
              >
                Açık Rıza Metni
              </button>
              <span className="text-slate-700">•</span>
              <button
                type="button"
                onClick={() => openKvkkModal('cookie')}
                className="hover:text-amber-400 underline transition cursor-pointer"
              >
                Çerez Politikası
              </button>
              <span className="text-slate-700">•</span>
              <button
                type="button"
                onClick={() => openKvkkModal('privacy')}
                className="hover:text-amber-400 underline transition cursor-pointer"
              >
                Gizlilik & Güvenlik
              </button>
            </div>

            <div className="flex items-center gap-4">
              <a
                href="https://nbweb.tr"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-slate-400 hover:text-emerald-400 font-medium transition cursor-pointer"
              >
                Designed By: <span className="font-bold underline text-slate-200 hover:text-emerald-400">NBWeb</span>
              </a>

              <button
                onClick={goToAdmin}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-amber-400 border border-slate-800 rounded-xl font-bold transition shadow hover:border-amber-500/40 text-xs cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                <span>Yönetim Masası</span>
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* ========================================================================= */}
      {/* COOKIE CONSENT BANNER                                                    */}
      {/* ========================================================================= */}
      {!cookieConsent && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-6 sm:right-auto sm:max-w-md z-40 bg-slate-900/95 border border-slate-700/90 rounded-2xl p-5 shadow-2xl backdrop-blur-2xl space-y-3 animate-in fade-in slide-in-from-bottom-5 duration-300">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-amber-400 font-extrabold text-sm">
              <Cookie className="w-5 h-5 text-amber-400 shrink-0" />
              <span>Çerez & KVKK Tercihleri</span>
            </div>
            <button
              onClick={() => {
                localStorage.setItem('bk_cookie_consent', 'essential');
                setCookieConsent('essential');
              }}
              className="text-slate-400 hover:text-white p-1 transition"
              title="Kapat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-[11px] text-slate-300 leading-relaxed">
            Web sitemizde gezinti deneyiminizi iyileştirmek, güvenliği sağlamak ve kişiselleştirilmiş hizmet sunmak amacıyla zorunlu ve performans çerezleri kullanılmaktadır. Detaylı bilgi için KVKK Politikamızı inceleyebilirsiniz.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                localStorage.setItem('bk_cookie_consent', 'accepted');
                setCookieConsent('accepted');
                showToast('Çerez tercihleriniz kaydedildi.');
              }}
              className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs rounded-lg transition shadow cursor-pointer active:scale-95"
            >
              Tümünü Kabul Et
            </button>

            <button
              type="button"
              onClick={() => {
                localStorage.setItem('bk_cookie_consent', 'essential');
                setCookieConsent('essential');
                showToast('Sadece zorunlu çerezler etkinleştirildi.');
              }}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-lg border border-slate-700 transition cursor-pointer active:scale-95"
            >
              Sadece Zorunlu
            </button>

            <button
              type="button"
              onClick={() => openKvkkModal('cookie')}
              className="text-xs text-amber-400 hover:underline font-bold ml-auto transition"
            >
              Detaylar
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* KVKK & LEGAL POLICY MODAL                                                */}
      {/* ========================================================================= */}
      {isKvkkModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md overflow-y-auto flex items-start sm:items-center justify-center p-3 sm:p-4">
          <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-3xl w-full my-auto max-h-[90vh] flex flex-col overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-white text-base">BK Judo Academy - Yasal Bilgilendirme</h3>
                  <p className="text-xs text-slate-400">KVKK Aydınlatma Metni, Çerez ve Gizlilik Politikası</p>
                </div>
              </div>
              <button
                onClick={() => setIsKvkkModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex items-center border-b border-slate-800 bg-slate-950/30 px-4 pt-2 gap-2 overflow-x-auto">
              <button
                onClick={() => setActiveKvkkTab('kvkk')}
                className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition flex items-center gap-2 border-b-2 whitespace-nowrap cursor-pointer ${
                  activeKvkkTab === 'kvkk'
                    ? 'border-amber-400 text-amber-400 bg-slate-800/80'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>KVKK Aydınlatma Metni</span>
              </button>

              <button
                onClick={() => setActiveKvkkTab('consent')}
                className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition flex items-center gap-2 border-b-2 whitespace-nowrap cursor-pointer ${
                  activeKvkkTab === 'consent'
                    ? 'border-amber-400 text-amber-400 bg-slate-800/80'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Açık Rıza Metni</span>
              </button>

              <button
                onClick={() => setActiveKvkkTab('cookie')}
                className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition flex items-center gap-2 border-b-2 whitespace-nowrap cursor-pointer ${
                  activeKvkkTab === 'cookie'
                    ? 'border-amber-400 text-amber-400 bg-slate-800/80'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                <Cookie className="w-4 h-4" />
                <span>Çerez Politikası</span>
              </button>

              <button
                onClick={() => setActiveKvkkTab('privacy')}
                className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition flex items-center gap-2 border-b-2 whitespace-nowrap cursor-pointer ${
                  activeKvkkTab === 'privacy'
                    ? 'border-amber-400 text-amber-400 bg-slate-800/80'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                <Lock className="w-4 h-4" />
                <span>Gizlilik & Güvenlik</span>
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-4 text-xs text-slate-300 leading-relaxed">
              {activeKvkkTab === 'kvkk' && (
                <div className="space-y-4">
                  <h4 className="text-sm font-extrabold text-white border-b border-slate-800 pb-2">
                    6698 SAYILI KİŞİSEL VERİLERİN KORUNMASI KANUNU (KVKK) AYDINLATMA METNİ
                  </h4>
                  <p>
                    <strong>BK Judo Academy</strong> olarak, 6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca, veri sorumlusu sıfatıyla, sporcularımızın, velilerimizin ve web sitemizi ziyaret eden kullanıcılarımızın kişisel verilerinin gizliliğine ve güvenliğine büyük önem vermekteyiz.
                  </p>

                  <div className="p-3 bg-slate-800/50 border border-slate-700/60 rounded-xl space-y-1">
                    <h5 className="font-bold text-amber-400">1. Veri Sorumlusu</h5>
                    <p className="text-[11px] text-slate-300">BK Judo Academy Spor Kulübü (Tüm Şubelerimiz)</p>
                  </div>

                  <div className="space-y-1.5">
                    <h5 className="font-bold text-white">2. Kişisel Verilerin İşlenme Amaçları</h5>
                    <p>İletişim ve kayıt formları aracılığıyla toplanan ad, soyad, telefon numarası, e-posta adresi ve tercih edilen şube bilgileri;</p>
                    <ul className="list-disc list-inside space-y-1 text-slate-300 pl-2">
                      <li>Ücretsiz tanışma dersi taleplerinin organize edilmesi ve Sensei antrenörlerimizin sizinle iletişime geçmesi,</li>
                      <li>Ders programı, antrenman saatleri ve kulüp duyurularının iletilmesi,</li>
                      <li>Acil durumlarda veli veya sporcu ile iletişim kurulması,</li>
                      <li>Yasal yükümlülüklerin yerine getirilmesi amaçlarıyla işlenmektedir.</li>
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <h5 className="font-bold text-white">3. Kişisel Verilerin Aktarılması</h5>
                    <p>Kişisel verileriniz üçüncü şahıslara veya reklam ortaklarına pazarlama amaçlarıyla kesinlikle devredilmez, satılmaz. Verileriniz yalnızca yasal zorunluluklar halinde yetkili kamu kurum ve kuruluşları ile paylaşılabilir.</p>
                  </div>

                  <div className="space-y-1.5">
                    <h5 className="font-bold text-white">4. Haklarınız (KVKK Madde 11)</h5>
                    <p>KVKK'nın 11. maddesi uyarınca veri sahipleri;</p>
                    <ul className="list-disc list-inside space-y-1 text-slate-300 pl-2">
                      <li>Kişisel verilerinin işlenip işlenmediğini öğrenme,</li>
                      <li>İşlenmişse buna ilişkin bilgi talep etme,</li>
                      <li>Kişisel verilerin düzeltilmesini, silinmesini veya yok edilmesini isteme haklarına sahiptir.</li>
                    </ul>
                    <p className="pt-2 text-amber-400 font-semibold">Başvurularınızı kulübümüz iletişim kanallarından veya doğrudan şubelerimizden iletebilirsiniz.</p>
                  </div>
                </div>
              )}

              {activeKvkkTab === 'consent' && (
                <div className="space-y-4">
                  <h4 className="text-sm font-extrabold text-white border-b border-slate-800 pb-2">
                    6698 SAYILI KVKK KAPSAMINDA AÇIK RIZA METNİ
                  </h4>
                  <p>
                    <strong>BK Judo Academy Spor Kulübü</strong> tarafından sunulan antrenman, spor eğitimi, üyelik ve kulüp içi organizasyon hizmetlerinden faydalanmam kapsamında;
                  </p>

                  <div className="space-y-3">
                    <div className="p-3.5 bg-slate-800/50 border border-slate-700/60 rounded-xl space-y-1">
                      <h5 className="font-bold text-amber-400 flex items-center gap-1.5">
                        <span>1. Özel Nitelikli Kişisel Verilerin İşlenmesi (Sağlık Bilgileri)</span>
                      </h5>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Judo ve spor faaliyetlerine katılım elverişliliğimin değerlendirilmesi, sakatlık riski analizi, acil tıbbi müdahale ve kişiselleştirilmiş antrenman programı oluşturulması amacıyla tarafımca beyan edilen kan grubu, kronik rahatsızlık, alerji ve geçmiş sağlık/sakatlık verilerimin işlenmesine ve gerektiğinde ilgili sağlık kurumları/personelleri ile paylaşılmasına açık rıza veriyorum.
                      </p>
                    </div>

                    <div className="p-3.5 bg-slate-800/50 border border-slate-700/60 rounded-xl space-y-1">
                      <h5 className="font-bold text-emerald-400 flex items-center gap-1.5">
                        <span>2. Görsel ve İşitsel İçeriklerin Yayınlanması (Fotoğraf & Video)</span>
                      </h5>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Kulüp antrenmanları, kuşak sınavları, turnuva, seminer ve sosyal faaliyetler esnasında çekilen fotoğraf, video ve ses kayıtlarımın BK Judo Academy’nin resmî web sitesinde, Instagram/YouTube/TikTok vb. sosyal medya kanallarında, basın ve tanıtım broşürlerinde yayınlanmasına rıza gösteriyorum.
                      </p>
                    </div>

                    <div className="p-3.5 bg-slate-800/50 border border-slate-700/60 rounded-xl space-y-1">
                      <h5 className="font-bold text-sky-400 flex items-center gap-1.5">
                        <span>3. Ticari Elektronik İleti ve İletişim İzni</span>
                      </h5>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Ders ve antrenman saatlerindeki güncellemeler, şampiyona/kuşak sınavı duyuruları, üyelik bilgileri ve kulüp organizasyonları hakkında tarafıma SMS, WhatsApp, Telefon araması veya E-posta yoluyla bilgilendirme ve iletişim iletileri gönderilmesini onaylıyorum.
                      </p>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 italic pt-2">
                    * İşbu Açık Rıza Metni'ne verdiğiniz onayı dilediğiniz zaman kulübümüz yönetimine yazılı başvuruda bulunarak geri alabilirsiniz.
                  </p>
                </div>
              )}

              {activeKvkkTab === 'cookie' && (
                <div className="space-y-4">
                  <h4 className="text-sm font-extrabold text-white border-b border-slate-800 pb-2">
                    ÇEREZ (COOKIE) POLİTİKASI VE TERCİH YÖNETİMİ
                  </h4>
                  <p>
                    BK Judo Academy web sitesinde gezinti deneyiminizi geliştirmek, site trafiğini anonim olarak analiz etmek ve güvenliği sağlamak amacıyla çerezler kullanılmaktadır.
                  </p>

                  <div className="space-y-3">
                    <div className="p-3 bg-slate-800/40 border border-slate-700/50 rounded-xl">
                      <h5 className="font-bold text-amber-400">1. Zorunlu Çerezler (Essential Cookies)</h5>
                      <p className="mt-1 text-[11px] text-slate-300">Web sitesinin temel fonksiyonlarının (sayfa navigasyonu, form güvenliği, oturum yönetimi) çalışması için zorunludur. Devre dışı bırakılamazlar.</p>
                    </div>

                    <div className="p-3 bg-slate-800/40 border border-slate-700/50 rounded-xl">
                      <h5 className="font-bold text-emerald-400">2. Performans ve Analitik Çerezleri</h5>
                      <p className="mt-1 text-[11px] text-slate-300">Ziyaretçilerin siteyi nasıl kullandıklarını (en çok ziyaret edilen sayfalar, hata mesajları) anlamamıza yardımcı olur. Veriler tamamen anonim tutulur.</p>
                    </div>

                    <div className="p-3 bg-slate-800/40 border border-slate-700/50 rounded-xl">
                      <h5 className="font-bold text-sky-400">3. İşlevsellik Çerezleri</h5>
                      <p className="mt-1 text-[11px] text-slate-300">Tercih ettiğiniz şube filtrelerinin ve dil seçimlerinin hatırlanmasını sağlayarak daha kişisel bir kullanım sunar.</p>
                    </div>
                  </div>

                  <div className="pt-2">
                    <h5 className="font-bold text-white mb-1">Çerez Tercihlerini Değiştirme</h5>
                    <p>Tarayıcınızın ayarlar menüsünden (Chrome, Safari, Firefox vb.) çerez izinlerini dilediğiniz an değiştirebilir veya temizleyebilirsiniz.</p>
                  </div>
                </div>
              )}

              {activeKvkkTab === 'privacy' && (
                <div className="space-y-4">
                  <h4 className="text-sm font-extrabold text-white border-b border-slate-800 pb-2">
                    GİZLİLİK, VERİ GÜVENLİĞİ VE SPAM KORUMA TAAHHÜDÜ
                  </h4>
                  <p>
                    BK Judo Academy olarak sporcu ve velilerimizin dijital veri güvenliğini en yüksek seviyede tutuyoruz.
                  </p>

                  <div className="space-y-3">
                    <div className="flex items-start gap-3 p-3 bg-emerald-950/30 border border-emerald-800/50 rounded-xl">
                      <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <h5 className="font-bold text-white text-xs">256-Bit SSL Şifreleme</h5>
                        <p className="text-[11px] text-slate-300 mt-0.5">Sitemiz üzerindeki tüm iletişim formları ve veri aktarımları endüstri standardı SSL sertifikası ile koruma altındadır.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 bg-amber-950/30 border border-amber-800/50 rounded-xl">
                      <Bot className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <h5 className="font-bold text-white text-xs">Anti-Spam ve Bot Koruması</h5>
                        <p className="text-[11px] text-slate-300 mt-0.5">Formlarımız otomatik bot yazılımlarına ve sahte kayıtlara karşı Honeypot (Gizli Alan), Zaman Denetimi ve Güvenlik Sorusu doğrulaması ile koruma altındadır.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 bg-sky-950/30 border border-sky-800/50 rounded-xl">
                      <Lock className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                      <div>
                        <h5 className="font-bold text-white text-xs">Aramama ve Spam Yapmama Garantisi</h5>
                        <p className="text-[11px] text-slate-300 mt-0.5">İletişim bilgileriniz izniniz dışında promosyonel mesaj gönderimleri veya 3. taraf aramalarda kullanılmaz.</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between">
              <span className="text-[11px] text-slate-500">BK Judo Academy • Yasal Haklar Saklıdır</span>
              <button
                type="button"
                onClick={() => setIsKvkkModalOpen(false)}
                className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl transition cursor-pointer active:scale-95"
              >
                Anladım ve Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* INSTRUCTOR DETAIL & ACHIEVEMENTS MODAL                                    */}
      {/* ========================================================================= */}
      <InstructorDetailModal
        instructor={selectedInstructorForModal}
        branches={data.branches}
        isOpen={Boolean(selectedInstructorForModal)}
        onClose={() => setSelectedInstructorForModal(null)}
        onSelectForInquiry={(ins) => {
          if (ins.branchId && ins.branchId !== 'all') {
            setInquiryBranch(ins.branchId);
          } else if (data.branches[0]?.id) {
            setInquiryBranch(data.branches[0].id);
          }
          setInquiryMessage(`Sensei ${ins.fullName} eğitmenimizden tanışma dersi almak istiyorum.`);
          const formEl = document.getElementById('inquiry-form');
          if (formEl) {
            formEl.scrollIntoView({ behavior: 'smooth' });
          }
          showToast(`🥋 Sensei ${ins.fullName} tanışma dersi formuna seçildi!`, 'info');
        }}
      />

      {/* ========================================================================= */}
      {/* ABOUT US MODAL                                                            */}
      {/* ========================================================================= */}
      <AboutUsModal
        isOpen={isAboutModalOpen}
        onClose={() => setIsAboutModalOpen(false)}
        aboutData={data.settings.visitorContent?.aboutModal}
        fallbackTitle={data.settings.visitorContent?.aboutTitle}
        fallbackContent={data.settings.visitorContent?.aboutContent}
        fallbackImageUrl={data.settings.visitorContent?.aboutImageUrl}
        phone={data.settings.phone}
        whatsappPhone={data.settings.whatsappPhone}
        onInquiryClick={() => {
          setIsAboutModalOpen(false);
          const elem = document.getElementById('inquiry-form');
          if (elem) {
            elem.scrollIntoView({ behavior: 'smooth' });
          }
        }}
      />

      {/* ========================================================================= */}
      {/* FLOATING WHATSAPP CTA                                                     */}
      {/* ========================================================================= */}
      <a
        href={`https://wa.me/${waPhone}?text=Merhaba,%20BK%20Judo%20Academy%20tanışma%20dersi%20hakkında%20bilgi%20almak%20istiyorum.`}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-50 p-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-full shadow-2xl shadow-emerald-500/40 transition transform hover:scale-110 active:scale-95 flex items-center justify-center group"
        title="WhatsApp Canlı Destek"
      >
        <MessageCircle className="w-6 h-6 fill-slate-950" />
        <span className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-300 ease-in-out whitespace-nowrap text-xs font-black pl-0 group-hover:pl-2">
          Canlı WhatsApp Bilgi Hattı
        </span>
      </a>
    </div>
  );
};
