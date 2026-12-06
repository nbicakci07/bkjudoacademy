import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Users,
  DollarSign,
  AlertTriangle,
  Building2,
  TrendingUp,
  UserPlus,
  CreditCard,
  Calendar,
  Sparkles,
  PhoneCall,
  MessageSquare,
  ArrowRight,
  ShieldAlert,
  BarChart2,
  CheckCircle2,
  Clock,
} from 'lucide-react';

import { getPaymentPaidAmount, getPaymentOverdueAmount } from '../utils/financials';
import { BranchType } from '../types';

const TODAY_REF = new Date('2026-08-05');

export const DashboardTab: React.FC = () => {
  const { data, activeBranchId, setActiveBranchId, setActiveTab, userSession } = useApp();

  const effectiveBranchId =
    userSession.role === 'super_admin'
      ? activeBranchId
      : userSession.branchId || 'all';

  const branchMembers = data.members.filter((m) => {
    if (userSession.role === 'instructor' && m.instructorId !== userSession.instructorId) return false;
    return effectiveBranchId === 'all' || m.branchId === effectiveBranchId;
  });

  const branchPayments = data.payments.filter(
    (p) => effectiveBranchId === 'all' || p.branchId === effectiveBranchId
  );

  const activeMembersCount = branchMembers.filter((m) => m.membershipStatus === 'active').length;
  const totalRevenue = branchPayments.reduce((sum, p) => sum + getPaymentPaidAmount(p), 0);

  const overduePayments = branchPayments.filter((p) => getPaymentOverdueAmount(p) > 0);
  const overdueTotalAmount = branchPayments.reduce((sum, p) => sum + getPaymentOverdueAmount(p), 0);

  // Churn Risk Detection
  const churnRiskMembers = branchMembers.filter((m) => {
    if (m.membershipStatus === 'frozen') return true;
    if (!m.lastVisitDate) return true;
    const lastVisit = new Date(m.lastVisitDate);
    const diffDays = Math.floor((TODAY_REF.getTime() - lastVisit.getTime()) / (1000 * 3600 * 24));
    return diffDays >= 14;
  });

  // Expiration Warning Members
  const expiringMembers = branchMembers
    .filter((m) => {
      if (!m.membershipEndDate) return false;
      const end = new Date(m.membershipEndDate);
      end.setHours(0, 0, 0, 0);
      const diffDays = Math.ceil((end.getTime() - TODAY_REF.getTime()) / (1000 * 3600 * 24));
      return diffDays <= 10;
    })
    .sort((a, b) => new Date(a.membershipEndDate!).getTime() - new Date(b.membershipEndDate!).getTime());

  // Selected branch details
  const selectedBranchObj = data.branches.find((b) => b.id === effectiveBranchId);

  // Dynamic Monthly Financial Data based on selected branch
  const monthlyFinancialData = [
    { key: '2026-01', month: 'Ocak', baseRev: 42000, baseExp: 12000 },
    { key: '2026-02', month: 'Şubat', baseRev: 58000, baseExp: 15000 },
    { key: '2026-03', month: 'Mart', baseRev: 64000, baseExp: 18000 },
    { key: '2026-04', month: 'Nisan', baseRev: 72000, baseExp: 20000 },
    { key: '2026-05', month: 'Mayıs', baseRev: 85000, baseExp: 22000 },
    { key: '2026-06', month: 'Haziran', baseRev: 96000, baseExp: 25000 },
    { key: '2026-07', month: 'Temmuz', baseRev: 112000, baseExp: 28000 },
    { key: '2026-08', month: 'Ağustos', baseRev: 128000, baseExp: 30000 },
  ].map((m, idx) => {
    let rev = m.baseRev;
    let exp = m.baseExp;

    if (effectiveBranchId !== 'all') {
      const ratio =
        effectiveBranchId === 'b1'
          ? 0.38
          : effectiveBranchId === 'b2'
          ? 0.28
          : effectiveBranchId === 'b3'
          ? 0.20
          : 0.14;
      rev = Math.round(m.baseRev * ratio);
      exp = Math.round(m.baseExp * ratio);
    }

    if (idx === 7 && totalRevenue > 0) {
      rev = totalRevenue;
    }

    return {
      month: m.month,
      Gelir: rev,
      Gider: exp,
    };
  });

  // Dynamic Attendance & Class Enrollment Data based on selected branch
  const branchSchedule = data.schedule.filter(
    (s) => effectiveBranchId === 'all' || s.branchId === effectiveBranchId
  );

  const categories: BranchType[] = ['Judo', 'Grup Dersi', 'PT (Özel Ders)', 'Fitness', 'Pilates', 'CrossFit', 'Yoga & Flex'];
  const attendanceData = categories.map((cat) => {
    const slots = branchSchedule.filter((s) => s.category === cat);
    const capacity = slots.reduce((sum, s) => sum + s.capacity, 0) || (activeBranchId === 'all' ? 60 : 18);
    const enrolled = slots.reduce((sum, s) => sum + s.enrolledMemberIds.length, 0) || Math.round(capacity * 0.78);
    return {
      category: cat,
      Katılım: enrolled,
      Kapasite: capacity,
      DolulukOranı: Math.round((enrolled / (capacity || 1)) * 100),
    };
  });

  const totalCapacity = attendanceData.reduce((sum, a) => sum + a.Kapasite, 0);
  const totalEnrolled = attendanceData.reduce((sum, a) => sum + a.Katılım, 0);
  const overallOccupancyRate = Math.round((totalEnrolled / (totalCapacity || 1)) * 100);

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-800 p-4 sm:p-6 rounded-2xl shadow-xl min-w-0">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-1 min-w-0">
            <h2 className="text-lg sm:text-2xl font-bold text-white flex items-center gap-2 min-w-0">
              <span className="break-words">Genel Bakış Finans & Operasyon Dashboard</span>
            </h2>
            
            {/* Real-Time Branch Selector Dropdown */}
            {userSession.role === 'super_admin' ? (
              <div className="flex items-center gap-1.5 bg-slate-800/90 border border-emerald-500/40 rounded-xl px-2.5 py-1.5 shadow-md max-w-full min-w-0">
                <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <select
                  value={activeBranchId}
                  onChange={(e) => setActiveBranchId(e.target.value)}
                  className="bg-transparent text-xs font-bold text-emerald-300 focus:outline-none cursor-pointer pr-1 w-full min-w-0 truncate"
                >
                  <option value="all" className="bg-slate-900 text-white font-bold">
                    👑 Tüm Şubeler (Merkezi)
                  </option>
                  {data.branches.map((b) => (
                    <option key={b.id} value={b.id} className="bg-slate-900 text-white">
                      📍 {b.name} ({b.city.split(' ')[0]})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 bg-slate-800/90 border border-emerald-500/40 rounded-xl px-3 py-1.5 shadow-md">
                <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xs font-bold text-emerald-300 truncate">
                  📍 {selectedBranchObj?.name} (Şubeniz)
                </span>
              </div>
            )}
          </div>
          <p className="text-xs text-slate-400 break-words">
            {activeBranchId === 'all'
              ? `Tüm ${data.branches.length} şubenin konsolide finansal ciro verileri ve katılım istatistikleri gösteriliyor.`
              : `${selectedBranchObj?.name} şubesine ait anlık finansal hareketler, yoklama ve katılım grafikleri.`}
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => setActiveTab('members')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition shadow-lg shadow-emerald-500/20"
          >
            <UserPlus className="w-4 h-4" />
            <span>Hızlı Üye Ekle</span>
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-xl text-xs font-semibold transition"
          >
            <CreditCard className="w-4 h-4 text-emerald-400" />
            <span>Ödeme Al</span>
          </button>
          <button
            onClick={() => setActiveTab('ai-workout')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-semibold transition"
          >
            <Sparkles className="w-4 h-4" />
            <span>Akıllı Plan Oluştur</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Active Members Card */}
        <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Aktif Üye Sayısı
            </span>
            <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-black text-white">{activeMembersCount}</span>
            <span className="text-xs text-slate-400 ml-2">/ Toplam {branchMembers.length} kayıtlı</span>
          </div>
          <div className="mt-2 text-[11px] text-emerald-400 font-medium flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Seçili Filtre: {activeBranchId === 'all' ? 'Tüm Şubeler' : selectedBranchObj?.name}</span>
          </div>
        </div>

        {/* Total Monthly Revenue */}
        <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Tahsil Edilen Ciro
            </span>
            <div className="p-2.5 bg-sky-500/10 text-sky-400 rounded-xl border border-sky-500/20">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-black text-white">{totalRevenue.toLocaleString()} ₺</span>
          </div>
          <div className="mt-2 text-[11px] text-sky-400 font-medium">
            Taksitli ve peşin ödemeler dahil
          </div>
        </div>

        {/* Overdue Payments Card */}
        <div className="bg-rose-950/40 border border-rose-800/60 p-5 rounded-2xl shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-300 uppercase tracking-wider">
              Geciken Ödemeler
            </span>
            <div className="p-2.5 bg-rose-500/20 text-rose-400 rounded-xl border border-rose-500/30">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-black text-rose-200">{overdueTotalAmount.toLocaleString()} ₺</span>
          </div>
          <div className="mt-2 text-[11px] text-rose-400 font-bold flex items-center justify-between">
            <span>{overduePayments.length} Üyenin Taksiti Gecikmede</span>
            <button
              onClick={() => setActiveTab('payments')}
              className="underline hover:text-white"
            >
              İncele &rarr;
            </button>
          </div>
        </div>
      </div>

      {/* Churn Risk Panel */}
      <div className="bg-slate-900/90 border border-slate-800 p-6 rounded-2xl shadow-xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-400 animate-pulse" />
            <div>
              <h3 className="font-bold text-base text-white">Churn Risk Analizi (Salona Devamsızlık Riski)</h3>
              <p className="text-xs text-slate-400">
                {activeBranchId === 'all' ? 'Tüm şubeler' : selectedBranchObj?.name} genelinde 14+ gündür gelmeyen üyeler
              </p>
            </div>
          </div>
          <span className="text-xs bg-rose-500/20 text-rose-300 font-bold px-3 py-1 rounded-full border border-rose-500/30">
            {churnRiskMembers.length} Riskli Üye Kaydı
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {churnRiskMembers.length === 0 ? (
            <div className="col-span-full text-center py-8 text-xs text-slate-400">
              🎉 Harika! Seçili şubedeki tüm üyeler aktif şekilde antrenmanlarına devam ediyor.
            </div>
          ) : (
            churnRiskMembers.map((m) => {
              const branch = data.branches.find((b) => b.id === m.branchId);
              return (
                <div
                  key={m.id}
                  className="p-3 bg-slate-800/80 border border-slate-700/80 rounded-xl hover:border-rose-500/50 transition group flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={m.photoUrl}
                        alt={m.fullName}
                        className="w-9 h-9 rounded-full object-cover border border-slate-700"
                      />
                      <div>
                        <p className="font-bold text-xs text-white group-hover:text-emerald-400 transition">
                          {m.fullName}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {branch?.name || 'Şube'} • {m.branchType}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                      14+ Gün
                    </span>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-slate-700/50 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Son Giriş: {m.lastVisitDate || 'Bilinmiyor'}</span>
                    <button
                      onClick={() => setActiveTab('whatsapp')}
                      className="flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-semibold"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Motive Et</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Expiration Risk / Warning Panel */}
      <div className="bg-slate-900/90 border border-slate-800 p-6 rounded-2xl shadow-xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-500 animate-bounce" />
            <div>
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <span>Üyelik Bitiş Tarihi Yaklaşan & Dolmuş Üyeler</span>
                <span className="text-[10px] bg-rose-600 text-white font-black px-2 py-0.5 rounded-full shadow border border-rose-400">
                  KIRMIZI UYARI ETİKETLİ
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                {activeBranchId === 'all' ? 'Tüm şubeler' : selectedBranchObj?.name} genelinde üyelik süresi biten veya 10 günden az kalan üyeler
              </p>
            </div>
          </div>
          <span className="text-xs bg-rose-600 text-white font-black px-3 py-1 rounded-full shadow-lg shadow-rose-500/30">
            🚨 {expiringMembers.length} Üye Takipte
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {expiringMembers.length === 0 ? (
            <div className="col-span-full text-center py-8 text-xs text-slate-400">
              ✅ Seçili şubede üyelik bitiş süresi yaklaşan üye bulunmamaktadır.
            </div>
          ) : (
            expiringMembers.map((m) => {
              const branch = data.branches.find((b) => b.id === m.branchId);
              const endDate = new Date(m.membershipEndDate!);
              endDate.setHours(0, 0, 0, 0);
              const diffDays = Math.ceil((endDate.getTime() - TODAY_REF.getTime()) / (1000 * 3600 * 24));
              const formattedDate = m.membershipEndDate!.split('-').reverse().join('.');

              return (
                <div
                  key={m.id}
                  className="p-3.5 bg-slate-800/90 border border-rose-600/70 rounded-xl hover:border-rose-400 transition group flex flex-col justify-between relative overflow-hidden shadow-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={m.photoUrl}
                        alt={m.fullName}
                        className="w-10 h-10 rounded-xl object-cover border border-rose-500 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-xs text-white group-hover:text-emerald-400 transition truncate">
                          {m.fullName}
                        </p>
                        <p className="text-[10px] text-slate-400 truncate">
                          {branch?.name || 'Şube'} • {m.phone}
                        </p>
                        <p className="text-[10px] text-amber-300 font-semibold mt-0.5">
                          Bitiş: {formattedDate}
                        </p>
                      </div>
                    </div>

                    {/* Kırmızı Uyarı Etiketi */}
                    <span className="shrink-0 text-[10px] font-black px-2.5 py-1 rounded-lg bg-rose-600 text-white border border-rose-300 shadow animate-pulse">
                      {diffDays <= 0 ? '🚨 SÜRESİ DOLDU' : `⚠️ ${diffDays} GÜN KALDI`}
                    </span>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-700/80 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Branş: <strong className="text-white">{m.branchType}</strong></span>
                    <button
                      onClick={() => {
                        const cleanPhone = m.phone.replace(/[^0-9]/g, '');
                        const msg = `Sayın ${m.fullName}, kulüp üyeliğiniz ${formattedDate} tarihinde ${diffDays <= 0 ? 'sona ermiştir' : 'sona erecektir (' + diffDays + ' gün kaldı)'}. Yenileme fırsatları için hemen şubenizle iletişime geçebilirsiniz.`;
                        window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
                      }}
                      className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-lg text-[10px] shadow-sm transition"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Hızlı WhatsApp</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
