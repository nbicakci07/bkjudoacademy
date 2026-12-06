import React, { useEffect, useState } from 'react';
import { Clock, ShieldAlert, CheckCircle2 } from 'lucide-react';

interface SessionIdleWarningModalProps {
  isOpen: boolean;
  remainingSeconds: number;
  onExtendSession: () => void;
  onLogoutNow: () => void;
}

export const SessionIdleWarningModal: React.FC<SessionIdleWarningModalProps> = ({
  isOpen,
  remainingSeconds,
  onExtendSession,
  onLogoutNow,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(remainingSeconds);

  useEffect(() => {
    setSecondsLeft(remainingSeconds);
  }, [remainingSeconds]);

  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  const minutes = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const timeFormatted = `${minutes}:${secs < 10 ? '0' : ''}${secs}`;

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto flex items-start sm:items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-amber-500/50 rounded-2xl max-w-md w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative space-y-5 my-auto max-h-[92vh] overflow-y-auto">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
          <div className="p-3 bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/30 animate-pulse">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Oturum Süresi Doluyor</h3>
            <p className="text-xs text-amber-300/80 font-medium">Hareketsizlik nedeniyle otomatik çıkış uyarısı</p>
          </div>
        </div>

        <div className="text-center py-2 space-y-3">
          <div className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-slate-800/80 rounded-full border border-amber-500/30 text-amber-400 font-mono font-bold text-xl">
            <Clock className="w-5 h-5 text-amber-400 animate-spin" style={{ animationDuration: '3s' }} />
            <span>Kalan Süre: {timeFormatted}</span>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            Son 28 dakikadır herhangi bir işlem yapmadınız. Salon sisteminizin güvenliğini korumak amacıyla oturumunuz <strong>2 dakika içerisinde</strong> otomatik kapatılacaktır.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            onClick={onLogoutNow}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-semibold rounded-xl text-xs transition"
          >
            Şimdi Çıkış Yap
          </button>
          <button
            onClick={onExtendSession}
            className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Oturumu Açık Tut</span>
          </button>
        </div>
      </div>
    </div>
  );
};
