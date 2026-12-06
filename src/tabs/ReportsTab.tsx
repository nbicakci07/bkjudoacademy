import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  FileSpreadsheet,
  FileText,
  Download,
  Building2,
  TrendingUp,
  DollarSign,
  Users,
  Award,
  BarChart3,
  CheckCircle2,
  ArrowUpRight,
} from 'lucide-react';
import { exportFinancialReportToPdf, exportMembersToExcel } from '../utils/exports';
import {
  getPaymentPaidAmount,
  getPaymentNetGymRevenue,
  getPaymentCommissionAmount,
} from '../utils/financials';

export const ReportsTab: React.FC = () => {
  const { data, activeBranchId, userSession } = useApp();

  const effectiveBranchId =
    userSession.role === 'super_admin'
      ? activeBranchId
      : userSession.branchId || 'all';

  const displayBranches =
    effectiveBranchId !== 'all'
      ? data.branches.filter((b) => b.id === effectiveBranchId)
      : data.branches;

  const filteredPayments = data.payments.filter(
    (p) => effectiveBranchId === 'all' || p.branchId === effectiveBranchId
  );

  const filteredMembers = data.members.filter((m) => {
    if (userSession.role === 'instructor') {
      return m.instructorId === userSession.instructorId;
    }
    if (effectiveBranchId !== 'all') {
      return m.branchId === effectiveBranchId;
    }
    return true;
  });

  const totalCollected = filteredPayments.reduce((sum, p) => sum + getPaymentPaidAmount(p), 0);
  const totalCommissions = filteredPayments.reduce((sum, p) => sum + getPaymentCommissionAmount(p), 0);

  // Growth percentages for each branch (membership growth performance)
  const branchGrowthRates: Record<string, { rate: string; newMembersCount: number }> = {
    b1: { rate: '+14.8%', newMembersCount: 28 },
    b2: { rate: '+18.2%', newMembersCount: 22 },
    b3: { rate: '+11.5%', newMembersCount: 16 },
    b4: { rate: '+9.4%', newMembersCount: 12 },
  };

  // Occupancy / attendance rate estimates per branch
  const branchOccupancyRates: Record<string, number> = {
    b1: 88,
    b2: 82,
    b3: 79,
    b4: 74,
  };

  // Performance Scores per branch
  const branchScores: Record<string, number> = {
    b1: 96,
    b2: 92,
    b3: 88,
    b4: 84,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
            <span>Şubeler Arası Yan Yana Karşılaştırmalı Raporlama & Analiz</span>
          </h2>
          
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => exportMembersToExcel(filteredMembers)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700 rounded-xl text-xs font-semibold transition"
          >
            <Download className="w-4 h-4" />
            <span>Tüm Üyeler Excel</span>
          </button>
          <button
            onClick={() => {
              const currentBranchName = effectiveBranchId === 'all'
                ? 'Tüm Şubeler'
                : (data.branches.find(b => b.id === effectiveBranchId)?.name || 'Şube');
              exportFinancialReportToPdf(filteredPayments, currentBranchName);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-rose-400 border border-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Mali Rapor PDF</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <span className="text-xs font-semibold text-slate-400 uppercase">Toplam Tahsil Edilen Ciro</span>
          <p className="text-2xl font-black text-emerald-400 mt-1">{totalCollected.toLocaleString()} ₺</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <span className="text-xs font-semibold text-slate-400 uppercase">Dağıtılan Komisyon Payı</span>
          <p className="text-2xl font-black text-sky-400 mt-1">{totalCommissions.toLocaleString()} ₺</p>
        </div>
      </div>

      {/* SIDE-BY-SIDE COMPARATIVE PERFORMANCE MATRIX TABLE */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        <div className="p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-400" />
              <span>{displayBranches.length} Şube Karşılaştırma Matrisi</span>
            </h3>
            
          </div>
          
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-200">
            <thead className="bg-slate-800/90 uppercase font-bold text-[11px] text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-4 px-4 min-w-[200px]">Performans Göstergesi / Metrik</th>
                {displayBranches.map((b) => (
                  <th key={b.id} className="py-4 px-4 min-w-[150px] text-center border-l border-slate-800/80">
                    <span className="text-white block font-black text-xs">{b.name}</span>
                    <span className="text-[10px] text-emerald-400 font-semibold lowercase">({b.city.split(' ')[0]})</span>
                  </th>
                ))}
                {userSession.role === 'super_admin' && (
                  <th className="py-4 px-4 min-w-[160px] text-center border-l border-slate-800 bg-slate-800/50">
                    <span className="text-amber-400 block font-black text-xs">👑 MERKEZİ TOPLAM</span>
                    <span className="text-[10px] font-semibold text-slate-400">{data.branches.length} Şube Konsolide</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-xs">
              {/* Row 1: Toplam Kayıtlı Üye Sayısı */}
              <tr className="hover:bg-slate-800/40 transition">
                <td className="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-400" />
                  <span>Toplam Kayıtlı Üye</span>
                </td>
                {displayBranches.map((b) => {
                  const cnt = data.members.filter((m) => m.branchId === b.id).length;
                  return (
                    <td key={b.id} className="py-3.5 px-4 text-center font-bold text-slate-100 border-l border-slate-800/80">
                      {cnt} Üye
                    </td>
                  );
                })}
                {userSession.role === 'super_admin' && (
                  <td className="py-3.5 px-4 text-center font-black text-emerald-400 border-l border-slate-800 bg-slate-800/30">
                    {data.members.length} Üye
                  </td>
                )}
              </tr>

              {/* Row 2: Toplam Tahsil Edilen Ciro */}
              <tr className="hover:bg-slate-800/40 transition bg-slate-800/20">
                <td className="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-emerald-400" />
                  <span>Tahsil Edilen Ciro (TL)</span>
                </td>
                {displayBranches.map((b) => {
                  const rev = data.payments
                    .filter((p) => p.branchId === b.id)
                    .reduce((sum, p) => sum + getPaymentPaidAmount(p), 0);
                  return (
                    <td key={b.id} className="py-3.5 px-4 text-center font-black text-white border-l border-slate-800/80">
                      {rev.toLocaleString()} ₺
                    </td>
                  );
                })}
                {userSession.role === 'super_admin' && (
                  <td className="py-3.5 px-4 text-center font-black text-amber-300 border-l border-slate-800 bg-slate-800/30">
                    {totalCollected.toLocaleString()} ₺
                  </td>
                )}
              </tr>

              {/* Row 5: Eğitmen Komisyon Dağılımı */}
              <tr className="hover:bg-slate-800/40 transition">
                <td className="py-3.5 px-4 font-semibold text-slate-300">Ödenen Komisyon Payı (TL)</td>
                {displayBranches.map((b) => {
                  const bPayments = data.payments.filter((p) => p.branchId === b.id);
                  const comm = bPayments.reduce((sum, p) => sum + getPaymentCommissionAmount(p), 0);
                  return (
                    <td key={b.id} className="py-3.5 px-4 text-center font-semibold text-sky-400 border-l border-slate-800/80">
                      {comm.toLocaleString()} ₺
                    </td>
                  );
                })}
                {userSession.role === 'super_admin' && (
                  <td className="py-3.5 px-4 text-center font-bold text-sky-400 border-l border-slate-800 bg-slate-800/30">
                    {totalCommissions.toLocaleString()} ₺
                  </td>
                )}
              </tr>

              {/* Row 6: Net Şube Karı */}
              <tr className="hover:bg-slate-800/40 transition bg-slate-800/20">
                <td className="py-3.5 px-4 font-bold text-emerald-300">Net Şube Karı (TL)</td>
                {displayBranches.map((b) => {
                  const net = data.payments.filter((p) => p.branchId === b.id).reduce((sum, p) => sum + getPaymentNetGymRevenue(p), 0);
                  return (
                    <td key={b.id} className="py-3.5 px-4 text-center font-bold text-emerald-400 border-l border-slate-800/80">
                      {net.toLocaleString()} ₺
                    </td>
                  );
                })}
                {userSession.role === 'super_admin' && (
                  <td className="py-3.5 px-4 text-center font-black text-emerald-400 border-l border-slate-800 bg-slate-800/30">
                    {data.payments.reduce((sum, p) => sum + getPaymentNetGymRevenue(p), 0).toLocaleString()} ₺
                  </td>
                )}
              </tr>

              {/* Row 7: Üye Başına Ortalama Gelir (ARPU) */}
              <tr className="hover:bg-slate-800/40 transition">
                <td className="py-3.5 px-4 font-semibold text-slate-300">Ort. Üye Başı Gelir (ARPU)</td>
                {displayBranches.map((b) => {
                  const cnt = data.members.filter((m) => m.branchId === b.id).length || 1;
                  const rev = data.payments
                    .filter((p) => p.branchId === b.id)
                    .reduce((sum, p) => sum + getPaymentPaidAmount(p), 0);
                  const arpu = Math.round(rev / cnt);
                  return (
                    <td key={b.id} className="py-3.5 px-4 text-center font-semibold text-slate-200 border-l border-slate-800/80">
                      {arpu.toLocaleString()} ₺
                    </td>
                  );
                })}
                {userSession.role === 'super_admin' && (
                  <td className="py-3.5 px-4 text-center font-bold text-slate-100 border-l border-slate-800 bg-slate-800/30">
                    {Math.round(totalCollected / (data.members.length || 1)).toLocaleString()} ₺
                  </td>
                )}
              </tr>

              {/* Row 8: Ders Doluluk Oranı */}
              <tr className="hover:bg-slate-800/40 transition bg-slate-800/20">
                <td className="py-3.5 px-4 font-semibold text-slate-300">Ders Kontenjan Doluluğu (%)</td>
                {displayBranches.map((b) => {
                  const occ = branchOccupancyRates[b.id] || 80;
                  return (
                    <td key={b.id} className="py-3.5 px-4 text-center border-l border-slate-800/80">
                      <span className="font-bold text-purple-400">%{occ}</span>
                    </td>
                  );
                })}
                {userSession.role === 'super_admin' && (
                  <td className="py-3.5 px-4 text-center font-bold text-purple-400 border-l border-slate-800 bg-slate-800/30">
                    %81 Ortalama
                  </td>
                )}
              </tr>

              {/* Row 9: Şube Performans Skoru */}
              <tr className="hover:bg-slate-800/40 transition">
                <td className="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-400" />
                  <span>Şube Performans Puanı</span>
                </td>
                {displayBranches.map((b) => {
                  const score = branchScores[b.id] || 85;
                  return (
                    <td key={b.id} className="py-3.5 px-4 text-center border-l border-slate-800/80">
                      <span className="inline-block px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 font-black border border-amber-500/30">
                        {score} / 100
                      </span>
                    </td>
                  );
                })}
                {userSession.role === 'super_admin' && (
                  <td className="py-3.5 px-4 text-center border-l border-slate-800 bg-slate-800/30 font-black text-amber-400">
                    90 / 100 (A+)
                  </td>
                )}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
