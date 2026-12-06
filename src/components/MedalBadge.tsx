import React from 'react';
import { Award, Trophy, Medal } from 'lucide-react';
import { InstructorAchievement } from '../types';

interface MedalBadgeProps {
  rank: InstructorAchievement['rank'];
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export const getMedalInfo = (rank: InstructorAchievement['rank']) => {
  const normalized = String(rank).toLowerCase().trim();

  if (normalized === '1' || normalized === 'champion' || normalized.includes('altın') || normalized.includes('gold') || normalized.includes('1.')) {
    return {
      type: 'gold' as const,
      symbol: '🥇',
      label: '1. Sıra (Altın Madalya)',
      shortLabel: '1. Altın',
      badgeBg: 'bg-gradient-to-r from-amber-500/20 via-yellow-500/30 to-amber-600/20 text-amber-300 border-amber-400/50 shadow-amber-500/10',
      iconColor: 'text-amber-400',
      glow: 'shadow-[0_0_15px_rgba(245,158,11,0.25)]',
      borderClass: 'border-amber-400/40',
      ribbonClass: 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black',
    };
  }

  if (normalized === '2' || normalized === 'finalist' || normalized.includes('gümüş') || normalized.includes('silver') || normalized.includes('2.')) {
    return {
      type: 'silver' as const,
      symbol: '🥈',
      label: '2. Sıra (Gümüş Madalya)',
      shortLabel: '2. Gümüş',
      badgeBg: 'bg-gradient-to-r from-slate-300/20 via-slate-400/30 to-zinc-400/20 text-slate-200 border-slate-300/50 shadow-slate-400/10',
      iconColor: 'text-slate-200',
      glow: 'shadow-[0_0_15px_rgba(226,232,240,0.2)]',
      borderClass: 'border-slate-300/40',
      ribbonClass: 'bg-gradient-to-r from-slate-200 to-slate-400 text-slate-950 font-black',
    };
  }

  if (normalized === '3' || normalized === 'semi_finalist' || normalized.includes('bronz') || normalized.includes('bronze') || normalized.includes('3.')) {
    return {
      type: 'bronze' as const,
      symbol: '🥉',
      label: '3. Sıra (Bronz Madalya)',
      shortLabel: '3. Bronz',
      badgeBg: 'bg-gradient-to-r from-amber-700/20 via-orange-800/30 to-amber-900/20 text-amber-400 border-amber-600/50 shadow-orange-600/10',
      iconColor: 'text-orange-400',
      glow: 'shadow-[0_0_15px_rgba(217,119,6,0.2)]',
      borderClass: 'border-amber-600/40',
      ribbonClass: 'bg-gradient-to-r from-amber-600 to-orange-700 text-white font-black',
    };
  }

  return {
    type: 'honor' as const,
    symbol: '🎖️',
    label: rank || 'Derece / Başarı',
    shortLabel: rank || 'Derece',
    badgeBg: 'bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-emerald-300 border-emerald-500/40',
    iconColor: 'text-emerald-400',
    glow: 'shadow-none',
    borderClass: 'border-emerald-500/30',
    ribbonClass: 'bg-emerald-600 text-white font-bold',
  };
};

export const MedalBadge: React.FC<MedalBadgeProps> = ({ rank, size = 'md', showLabel = true }) => {
  const info = getMedalInfo(rank);

  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3.5 py-1.5 gap-2 font-bold',
  };

  return (
    <span
      className={`inline-flex items-center rounded-lg border font-bold backdrop-blur-md transition-all shadow-sm ${info.badgeBg} ${sizeClasses[size]}`}
    >
      <span className="text-sm shrink-0 leading-none select-none">{info.symbol}</span>
      {showLabel && <span className="truncate">{info.label}</span>}
    </span>
  );
};
