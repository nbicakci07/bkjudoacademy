import React, { useState } from 'react';
import {
  X,
  Award,
  Sparkles,
  Target,
  Compass,
  CheckCircle2,
  Calendar,
  Phone,
  MessageCircle,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { AboutModalSettings } from '../types';

interface AboutUsModalProps {
  isOpen: boolean;
  onClose: () => void;
  aboutData?: AboutModalSettings;
  fallbackTitle?: string;
  fallbackContent?: string;
  fallbackImageUrl?: string;
  onInquiryClick?: () => void;
  phone?: string;
  whatsappPhone?: string;
}

export const AboutUsModal: React.FC<AboutUsModalProps> = ({
  isOpen,
  onClose,
  aboutData,
  fallbackTitle,
  fallbackContent,
  fallbackImageUrl,
  onInquiryClick,
  phone = '+90 212 280 0101',
  whatsappPhone = '+90 532 000 0000',
}) => {
  // Visibility from settings
  const configShowMissionVision = aboutData?.showMissionVision !== false;
  const configShowWhyUs = aboutData?.showWhyUs !== false;
  const whyUsTitle = aboutData?.whyUsTitle || 'Neden BK Judo Academy?';

  // Interactive local toggle state for viewing - must be declared unconditionally at top
  const [showMissionVision, setShowMissionVision] = useState(configShowMissionVision);
  const [showWhyUs, setShowWhyUs] = useState(configShowWhyUs);

  // Sync when prop updates
  React.useEffect(() => {
    setShowMissionVision(aboutData?.showMissionVision !== false);
    setShowWhyUs(aboutData?.showWhyUs !== false);
  }, [aboutData?.showMissionVision, aboutData?.showWhyUs]);

  if (!isOpen) return null;

  const title = aboutData?.title || fallbackTitle || 'BK Judo Academy Hakkında';
  const subtitle =
    aboutData?.subtitle || 'Şampiyonların Yolunda, Güçlü Karakter ve Beden Eğitimi';
  const badge =
    aboutData?.badge || 'Olimpik Ruh • Disiplin • Karakter Gelişimi';
  const imageUrl =
    aboutData?.imageUrl ||
    fallbackImageUrl ||
    'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=1200&q=80';
  const content =
    aboutData?.content ||
    fallbackContent ||
    `BK Judo Academy, olimpik sporcu ve milli judocu Büşra Katipoğlu liderliğinde, Türkiye'de judo sporunun yaygınlaştırılması ve dünya standartlarında sporcular yetiştirilmesi amacıyla kurulmuştur.

Akademimiz; 4 yaşından itibaren çocukların motor becerilerini, özgüvenini ve disiplinini geliştiren pedagojik çocuk programlarından; yetişkinler için savunma sanatları, kondisyon ve siyah kuşak müsabık eğitimlerine kadar kapsamlı bir müfredat sunar.

Tüm şubelerimizde Uluslararası Judo Federasyonu (IJF) standartlarına uygun darbe emici olimpik tatamiler, iklimlendirme sistemleri ve birinci sınıf antrenman ekipmanları kullanılmaktadır.`;

  const missionTitle = aboutData?.missionTitle || 'Misyonumuz (Seiryoku Zenyo)';
  const missionText =
    aboutData?.missionText ||
    'Enerjiyi en verimli şekilde kullanarak bireylerin hem zihinsel hem de fiziksel potansiyellerini en üst seviyeye çıkarmak, sporu yaşam boyu sürecek bir karaktere ve ahlaka dönüştürmektir.';

  const visionTitle = aboutData?.visionTitle || 'Vizyonumuz (Jita Kyoei)';
  const visionText =
    aboutData?.visionText ||
    'Birlikte gelişme ve toplumsal refah ilkesiyle, uluslararası arenada ülkemizi gururla temsil edecek olimpik sporcular yetiştiren lider spor akademisi olmaktır.';

  const highlights = aboutData?.highlights && aboutData.highlights.length > 0
    ? aboutData.highlights
    : [
        {
          id: 'hl-1',
          title: 'Olimpik & Milli Takım Tecrübesi',
          description:
            'Uluslararası madalyalı baş antrenörümüz ve siyah kuşak Sensei kadromuzla doğrudan profesyonel eğitim.',
        },
        {
          id: 'hl-2',
          title: 'IJF Onaylı Olimpik Tatami Zeminler',
          description:
            'Sakatlık riskini minimuma indiren darbe emici, hijyenik ve sertifikalı profesyonel zeminler.',
        },
        {
          id: 'hl-3',
          title: 'Pedagojik & Yaşa Özel Müfredat',
          description:
            '4-7 yaş, 8-14 yaş çocuk ve genç gruplarına özel motor gelişim ve odaklanma programları.',
        },
        {
          id: 'hl-4',
          title: 'Çoklu Şube & Esnek Ders Saatleri',
          description:
            'İstanbul genelindeki seçkin şubelerimizde hafta içi ve hafta sonu esnek seans seçenekleri.',
        },
      ];

  const cleanWaPhone = whatsappPhone.replace(/[^0-9]/g, '');

  const hasAnySecondarySection = configShowMissionVision || configShowWhyUs;
  const isBothCurrentlyVisible = showMissionVision && showWhyUs;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md p-3 sm:p-5 flex items-start sm:items-center justify-center animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-3xl w-full my-auto max-h-[92vh] flex flex-col overflow-hidden shadow-2xl relative animate-in zoom-in-95 duration-200">
        {/* Top Floating Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2.5 bg-slate-950/80 hover:bg-slate-800 text-slate-400 hover:text-white rounded-full border border-slate-700/70 transition shadow-lg cursor-pointer active:scale-95"
          aria-label="Kapat"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Hero Banner / Visual with Overlay */}
        <div className="relative w-full h-52 sm:h-60 shrink-0 bg-slate-950 overflow-hidden">
          <img
            src={imageUrl}
            alt={title}
            className="w-full h-full object-cover object-center transform scale-105 hover:scale-100 transition duration-700 opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-transparent to-transparent" />

          {/* Badge & Title on Image */}
          <div className="absolute bottom-4 left-5 right-12 z-10 space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/40 backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>{badge}</span>
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight drop-shadow-md">
              {title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 font-medium">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-5 sm:p-7 overflow-y-auto space-y-6 text-slate-200 text-xs sm:text-sm flex-1">
          {/* Main Description (Paragraphs) */}
          <div className="space-y-3 bg-slate-800/40 p-4 sm:p-5 rounded-2xl border border-slate-800 leading-relaxed text-slate-300">
            {content.split('\n\n').map((paragraph, pIdx) => (
              <p key={pIdx} className="leading-relaxed">
                {paragraph}
              </p>
            ))}
          </div>

          {/* Optional Quick Interactive Toggle Bar for Mission-Vision & Why Us */}
          {hasAnySecondarySection && (
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
              <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Misyon, Vizyon ve Değerlerimiz</span>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextState = !(showMissionVision || showWhyUs);
                    setShowMissionVision(nextState);
                    setShowWhyUs(nextState);
                  }}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white border border-slate-700 transition flex items-center gap-1.5 cursor-pointer"
                  title="Tüm detayları göster / gizle"
                >
                  {showMissionVision || showWhyUs ? (
                    <>
                      <EyeOff className="w-3 h-3 text-amber-400" />
                      <span>Tümünü Gizle</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3 h-3 text-emerald-400" />
                      <span>Tümünü Göster</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Mission & Vision Cards */}
          {showMissionVision && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in duration-200">
              <div className="bg-slate-800/60 border border-slate-700/70 p-4 sm:p-5 rounded-2xl space-y-2">
                <div className="flex items-center gap-2 text-amber-400 font-black text-xs sm:text-sm">
                  <Target className="w-4 h-4 text-amber-400" />
                  <h4>{missionTitle}</h4>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {missionText}
                </p>
              </div>

              <div className="bg-slate-800/60 border border-slate-700/70 p-4 sm:p-5 rounded-2xl space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 font-black text-xs sm:text-sm">
                  <Compass className="w-4 h-4 text-emerald-400" />
                  <h4>{visionTitle}</h4>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {visionText}
                </p>
              </div>
            </div>
          )}

          {/* Highlights & Values Grid (Neden BK Judo Academy / Neden Biz) */}
          {showWhyUs && (
            <div className="space-y-3 animate-in fade-in duration-200">
              <h4 className="font-extrabold text-xs sm:text-sm text-white flex items-center gap-2 border-b border-slate-800 pb-2">
                <Award className="w-4 h-4 text-amber-400" />
                <span>{whyUsTitle}</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {highlights.map((hl, idx) => (
                  <div
                    key={hl.id || idx}
                    className="p-3.5 bg-slate-800/40 hover:bg-slate-800/70 border border-slate-800 hover:border-slate-700 rounded-xl transition space-y-1"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <h5 className="font-bold text-xs text-white">{hl.title}</h5>
                    </div>
                    <p className="text-[11px] text-slate-400 pl-6 leading-normal">
                      {hl.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-950/70 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 text-xs text-slate-400 w-full sm:w-auto justify-center sm:justify-start">
            <a
              href={`tel:${phone.replace(/[^0-9+]/g, '')}`}
              className="flex items-center gap-1.5 text-slate-300 hover:text-emerald-400 transition font-medium"
            >
              <Phone className="w-3.5 h-3.5 text-emerald-400" />
              <span>{phone}</span>
            </a>
            <span>•</span>
            <a
              href={`https://wa.me/${cleanWaPhone}?text=Merhaba,%20BK%20Judo%20Academy%20hakkında%20bilgi%20almak%20istiyorum.`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-slate-300 hover:text-emerald-400 transition font-medium"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
              <span>WhatsApp Bilgi</span>
            </a>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl transition cursor-pointer"
            >
              Kapat
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onInquiryClick) {
                  onInquiryClick();
                }
              }}
              className="flex-1 sm:flex-none px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl transition shadow-lg shadow-amber-500/20 cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
            >
              <Calendar className="w-4 h-4" />
              <span>Ücretsiz Tanışma Dersi</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

