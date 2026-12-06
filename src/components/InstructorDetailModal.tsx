import React from 'react';
import { Instructor, Branch } from '../types';
import { MedalBadge, getMedalInfo } from './MedalBadge';
import {
  X,
  Phone,
  Mail,
  Award,
  Building2,
  Calendar,
  Sparkles,
  Shield,
  MessageCircle,
  Users,
  ChevronRight,
  Flame,
  CheckCircle2,
  Trophy,
  MapPin,
  ExternalLink,
} from 'lucide-react';

interface InstructorDetailModalProps {
  instructor: Instructor | null;
  branches: Branch[];
  isOpen: boolean;
  onClose: () => void;
  onSelectForInquiry?: (instructor: Instructor) => void;
}

export const InstructorDetailModal: React.FC<InstructorDetailModalProps> = ({
  instructor,
  branches,
  isOpen,
  onClose,
  onSelectForInquiry,
}) => {
  if (!isOpen || !instructor) return null;

  const branch = branches.find((b) => b.id === instructor.branchId);
  const branchName = branch ? branch.name : instructor.branchId === 'all' ? 'Tüm Şubeler (Merkez Dojo)' : 'Şube';

  const achievements = instructor.achievements || [];

  // Count medals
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

  // Contact info visibility checks (defaults to true if undefined, false if explicitly false)
  const canShowPhone = instructor.showPhoneInVisitorView !== false && Boolean(instructor.phone);
  const canShowEmail = instructor.showEmailInVisitorView !== false && Boolean(instructor.email);

  const cleanPhone = (instructor.phone || '').replace(/[^0-9]/g, '');
  const waPhone = cleanPhone.startsWith('0')
    ? '9' + cleanPhone
    : cleanPhone.startsWith('90')
    ? cleanPhone
    : '90' + cleanPhone;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md p-3 sm:p-5 flex items-center justify-center animate-in fade-in duration-200">
      <div
        className="bg-gradient-to-b from-[#121826] to-[#0b0f19] border border-amber-500/30 hover:border-amber-500/50 rounded-3xl max-w-2xl w-full text-slate-100 shadow-[0_20px_60px_rgba(0,0,0,0.9)] relative my-auto max-h-[92vh] flex flex-col overflow-hidden transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle Ambient Decorative Glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -ml-20 -mb-20" />

        {/* ========================================================================= */}
        {/* MODAL HEADER: PHOTO ON TOP-LEFT, NAME & DETAILS NEXT TO IT                */}
        {/* ========================================================================= */}
        <div className="p-5 sm:p-6 border-b border-slate-800/90 relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900/60">
          <div className="flex items-center gap-4 sm:gap-5 w-full sm:w-auto">
            {/* Sol Üst Köşede Eğitmen Fotoğrafı */}
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl sm:rounded-3xl overflow-hidden border-2 border-amber-400/80 shadow-[0_0_20px_rgba(245,158,11,0.3)] shrink-0 bg-slate-950">
              <img
                src={instructor.photoUrl || '/logo.png'}
                alt={instructor.fullName}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent pointer-events-none" />
            </div>

            {/* Yanında İsmi ve Unvanı */}
            <div className="space-y-1 min-w-0 flex-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30 text-[11px] font-extrabold uppercase tracking-wider">
                <Shield className="w-3 h-3 text-amber-400" />
                <span>{instructor.danDegree || 'Siyah Kuşak Sensei'}</span>
              </div>

              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-tight truncate">
                {instructor.fullName}
              </h2>

              <p className="text-xs font-bold text-amber-400/90 flex items-center gap-1.5 truncate">
                <span>{instructor.title}</span>
              </p>

              <div className="flex items-center gap-2 text-[11px] text-slate-400 flex-wrap pt-0.5">
                <span className="flex items-center gap-1 font-semibold text-slate-300">
                  <Building2 className="w-3 h-3 text-emerald-400" />
                  {branchName}
                </span>
                <span className="text-slate-600">•</span>
                <span className="text-slate-300 font-medium">{instructor.specialty}</span>
              </div>
            </div>
          </div>

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 sm:relative sm:top-auto sm:right-auto p-2 text-slate-400 hover:text-white rounded-xl bg-slate-800/80 hover:bg-slate-800 transition cursor-pointer border border-slate-700/60 shrink-0"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ========================================================================= */}
        {/* MODAL BODY (KUTU İÇERİSİNDE DETAYLAR)                                     */}
        {/* ========================================================================= */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs text-slate-300 relative z-10 flex-1">
          {/* Quick Medal Highlights Bar */}
          {achievements.length > 0 && (
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <div className="bg-gradient-to-br from-amber-500/15 via-yellow-500/10 to-transparent border border-amber-400/40 rounded-2xl p-3 text-center shadow-sm">
                <div className="text-xl sm:text-2xl font-black text-amber-300 flex items-center justify-center gap-1.5">
                  <span>🥇</span>
                  <span>{goldCount}</span>
                </div>
                <div className="text-[10px] sm:text-[11px] font-extrabold text-amber-400 uppercase tracking-wide mt-0.5">
                  Altın Madalya
                </div>
              </div>

              <div className="bg-gradient-to-br from-slate-400/15 via-slate-300/10 to-transparent border border-slate-300/40 rounded-2xl p-3 text-center shadow-sm">
                <div className="text-xl sm:text-2xl font-black text-slate-200 flex items-center justify-center gap-1.5">
                  <span>🥈</span>
                  <span>{silverCount}</span>
                </div>
                <div className="text-[10px] sm:text-[11px] font-extrabold text-slate-300 uppercase tracking-wide mt-0.5">
                  Gümüş Madalya
                </div>
              </div>

              <div className="bg-gradient-to-br from-orange-700/15 via-amber-800/10 to-transparent border border-amber-600/40 rounded-2xl p-3 text-center shadow-sm">
                <div className="text-xl sm:text-2xl font-black text-orange-300 flex items-center justify-center gap-1.5">
                  <span>🥉</span>
                  <span>{bronzeCount}</span>
                </div>
                <div className="text-[10px] sm:text-[11px] font-extrabold text-orange-400 uppercase tracking-wide mt-0.5">
                  Bronz Madalya
                </div>
              </div>
            </div>
          )}

          {/* Biyografi & Uzmanlık Açıklaması */}
          {instructor.bio ? (
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-4.5 space-y-1.5">
              <h4 className="text-[11px] font-extrabold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Sensei Biyografisi & Deneyim</span>
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed font-normal">
                {instructor.bio}
              </p>
            </div>
          ) : (
            <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-3.5 text-xs text-slate-400 italic">
              "BK Judo Academy bünyesinde pedagojik formasyon ve lisanslı judo disiplini ile sporcu gelişimini yönetmektedir."
            </div>
          )}

          {/* ========================================================================= */}
          {/* YARIŞMA BAŞARILARI VE DERECELERİ TABLOSU                                  */}
          {/* ========================================================================= */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>Yarışma Başarıları & Madalyalar</span>
                <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full font-bold border border-amber-500/30">
                  {achievements.length} Başarı
                </span>
              </h3>
            </div>

            {achievements.length === 0 ? (
              <div className="p-6 text-center bg-slate-900/60 border border-slate-800/80 rounded-2xl space-y-2">
                <Award className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-xs text-slate-400">Henüz kayıtlı bir yarışma başarısı girilmemiş.</p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 shadow-lg">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
                        <th className="py-3 px-3.5 text-center w-24">Derece</th>
                        <th className="py-3 px-3.5">Yarışma & Turnuva</th>
                        <th className="py-3 px-3.5">Yıl</th>
                        <th className="py-3 px-3.5">Kategori / Detay</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {achievements.map((ach) => {
                        const medal = getMedalInfo(ach.rank);
                        return (
                          <tr
                            key={ach.id}
                            className="hover:bg-slate-800/50 transition-colors group"
                          >
                            {/* Derece / Madalya Sütunu */}
                            <td className="py-3 px-3.5 text-center whitespace-nowrap">
                              <div className="flex flex-col items-center justify-center gap-0.5">
                                <span className="text-xl select-none leading-none">{medal.symbol}</span>
                                <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded ${medal.badgeBg}`}>
                                  {medal.shortLabel}
                                </span>
                              </div>
                            </td>

                            {/* Yarışma Adı */}
                            <td className="py-3 px-3.5">
                              <div className="font-extrabold text-white text-xs group-hover:text-amber-300 transition-colors">
                                {ach.competitionName}
                              </div>
                              {ach.location && (
                                <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                                  <MapPin className="w-3 h-3 text-red-400" />
                                  <span>{ach.location}</span>
                                </div>
                              )}
                            </td>

                            {/* Yıl */}
                            <td className="py-3 px-3.5 whitespace-nowrap">
                              <span className="bg-slate-800 border border-slate-700/80 px-2 py-1 rounded-lg text-slate-200 font-mono font-bold text-[11px]">
                                {ach.year}
                              </span>
                            </td>

                            {/* Kategori / Açıklama */}
                            <td className="py-3 px-3.5">
                              {ach.category && (
                                <div className="font-semibold text-emerald-400 text-[11px]">
                                  {ach.category}
                                </div>
                              )}
                              {ach.notes && (
                                <div className="text-[10px] text-slate-400 italic mt-0.5">
                                  {ach.notes}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* ========================================================================= */}
          {/* İLETİŞİM BİLGİLERİ (GÖSTER/GİZLE AYARINA GÖRE)                             */}
          {/* ========================================================================= */}
          <div className="space-y-2 pt-1">
            <h4 className="text-xs font-extrabold text-slate-300 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-amber-400" />
              <span>İletişim & Ulaşım</span>
            </h4>

            {canShowPhone || canShowEmail ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Telefon & WhatsApp */}
                {canShowPhone && (
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col justify-between gap-2">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Telefon & WhatsApp</span>
                      <span className="text-sm font-bold text-white font-mono">{instructor.phone}</span>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <a
                        href={`tel:${instructor.phone}`}
                        className="flex-1 py-1.5 px-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Phone className="w-3 h-3" />
                        <span>Ara</span>
                      </a>
                      <a
                        href={`https://wa.me/${waPhone}?text=Merhaba%20${encodeURIComponent(instructor.fullName)},%20BK%20Judo%20Academy%20antrenmanları%20hakkında%20bilgi%20almak%20istiyorum.`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 py-1.5 px-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1 cursor-pointer shadow-sm shadow-emerald-500/20"
                      >
                        <MessageCircle className="w-3 h-3 fill-slate-950" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                )}

                {/* E-Posta */}
                {canShowEmail && (
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col justify-between gap-2">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">E-Posta Adresi</span>
                      <span className="text-xs font-bold text-white truncate block">{instructor.email}</span>
                    </div>
                    <a
                      href={`mailto:${instructor.email}?subject=BK%20Judo%20Academy%20Eğitim%20Bilgi%20Talebi`}
                      className="py-1.5 px-2 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/30 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Mail className="w-3 h-3" />
                      <span>E-Posta Gönder</span>
                    </a>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-3 text-[11px] text-slate-400 flex items-center gap-2">
                <Shield className="w-4 h-4 text-slate-500 shrink-0" />
                <span>Eğitmen doğrudan iletişim bilgileri gizlenmiştir. İletişim için şube resepsiyonumuzu arayabilir veya tanışma dersi formunu doldurabilirsiniz.</span>
              </div>
            )}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* MODAL FOOTER ACTIONS                                                     */}
        {/* ========================================================================= */}
        <div className="p-4 sm:p-5 border-t border-slate-800/90 bg-slate-900/90 flex flex-col sm:flex-row items-center justify-between gap-3 relative z-10">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            Pencereyi Kapat
          </button>

          {onSelectForInquiry && (
            <button
              type="button"
              onClick={() => {
                onSelectForInquiry(instructor);
                onClose();
              }}
              className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl text-xs transition shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer active:scale-98"
            >
              <Flame className="w-4 h-4 text-slate-950 fill-slate-950" />
              <span>Bu Eğitmenle Ücretsiz Tanışma Dersi Al</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
