import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Role } from '../types';
import { ShieldCheck, Dumbbell, Lock, X, Building2, ShieldAlert, Clock, AlertTriangle } from 'lucide-react';
import {
  verifyPassword,
  recordFailedLoginAttempt,
  getRemainingLockSeconds,
  clearLoginAttempts,
  getLoginSecurityState,
} from '../utils/security';

export const RoleLoginModal: React.FC = () => {
  const {
    data,
    isAuthModalOpen,
    setIsAuthModalOpen,
    setUserSession,
    setActiveBranchId,
    isAuthenticated,
    setIsAuthenticated,
    isVisitorView,
    setIsVisitorView,
    showToast,
    loginWithToken,
  } = useApp();

  const [selectedRole, setSelectedRole] = useState<Role>('super_admin');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('b1');
  const [selectedInstructorId, setSelectedInstructorId] = useState<string>('ins-1');
  const [password, setPassword] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Brute-force protection states
  const [remainingLockSeconds, setRemainingLockSeconds] = useState<number>(0);
  const [failedAttempts, setFailedAttempts] = useState<number>(0);

  // Sync remaining lockout countdown
  useEffect(() => {
    const updateLockStatus = () => {
      const remaining = getRemainingLockSeconds();
      setRemainingLockSeconds(remaining);
      const state = getLoginSecurityState();
      setFailedAttempts(state.failedAttempts);
    };

    updateLockStatus();
    const interval = setInterval(updateLockStatus, 1000);
    return () => clearInterval(interval);
  }, []);

  const isLocked = remainingLockSeconds > 0;

  const handleClose = () => {
    setIsAuthModalOpen(false);
    if (!isAuthenticated) {
      setIsVisitorView(true);
      if (window.location.hash.includes('yonetim')) {
        window.location.hash = '';
      }
    }
  };

  if (!isAuthModalOpen && (isAuthenticated || isVisitorView)) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    // Check if system is currently locked on client
    const currentLock = getRemainingLockSeconds();
    if (currentLock > 0) {
      setRemainingLockSeconds(currentLock);
      setErrorMsg(`Güvenlik kilidi devrede. Lütfen ${currentLock} saniye bekleyin.`);
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Call Server-Side Authentication API
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: selectedRole,
          password,
          branchId: selectedRole === 'super_admin' ? 'all' : selectedBranchId,
          instructorId: selectedRole === 'instructor' ? selectedInstructorId : undefined,
        }),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        const result = recordFailedLoginAttempt();
        setFailedAttempts(result.failedAttempts);

        if (json.isLocked || result.isLocked) {
          const lockTime = json.remainingLockSeconds || result.remainingLockSeconds;
          setRemainingLockSeconds(lockTime);
          setErrorMsg(
            json.error ||
              `⛔ Art arda ${result.failedAttempts} hatalı şifre denemesi! Güvenlik nedeniyle girişler ${lockTime} saniye kilitlendi.`
          );
        } else {
          setErrorMsg(
            json.error ||
              `Geçersiz şifre. Kalan deneme hakkı: ${result.remainingAttemptsBeforeLock} (3 hatalı denemede sistem kilitlenir).`
          );
        }
        return;
      }

      // 2. Authentication successful on server
      clearLoginAttempts();
      setFailedAttempts(0);
      setRemainingLockSeconds(0);

      const userSessionData = {
        role: json.user.role,
        branchId: json.user.role === 'super_admin' ? 'all' : json.user.branchId,
        name: json.user.name,
        instructorId: json.user.instructorId,
      };

      if (json.user.role === 'super_admin') {
        setActiveBranchId('all');
      } else if (json.user.role === 'branch_admin') {
        setActiveBranchId(json.user.branchId);
      } else if (json.user.role === 'instructor' && json.user.branchId) {
        setActiveBranchId(json.user.branchId);
      } else {
        setActiveBranchId('all');
      }

      loginWithToken(json.token, userSessionData, json.data);
      setIsAuthModalOpen(false);
    } catch (err: any) {
      setErrorMsg('Giriş sunucusuna bağlanılamadı: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md p-3 sm:p-4 flex items-start sm:items-center justify-center">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-lg w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800 transition"
          title="Kapat & Ziyaretçi Sayfasına Dön"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Yönetim Paneli Girişi</h2>
            <p className="text-xs text-slate-400">Güvenli oturum açmak için rolünüzü seçin ve şifrenizi girin</p>
          </div>
        </div>

        {/* Lockout Banner */}
        {isLocked && (
          <div className="mb-5 p-4 bg-gradient-to-r from-rose-950/90 to-red-900/80 border-2 border-rose-500/80 rounded-2xl shadow-xl animate-pulse">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-rose-500 text-white rounded-xl shrink-0 shadow-md">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-extrabold text-white text-sm">Geçici Güvenlik Kilidi Aktif!</h4>
                  <span className="text-xs font-mono font-black bg-rose-500 text-white px-2 py-0.5 rounded-full shadow flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {remainingLockSeconds}s
                  </span>
                </div>
                <p className="text-xs text-rose-200/90 mt-1 leading-relaxed">
                  Üst üste çok sayıda hatalı şifre girildiği için sistem geçici olarak kilitlendi. Lütfen süre bitene kadar bekleyin.
                </p>
                <div className="w-full bg-rose-950/80 rounded-full h-1.5 mt-2.5 overflow-hidden border border-rose-700/50">
                  <div
                    className="bg-amber-400 h-full transition-all duration-1000 ease-linear rounded-full"
                    style={{ width: `${Math.min(100, (remainingLockSeconds / 30) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Role Tabs */}
        <div className="grid grid-cols-3 gap-2 p-1.5 bg-slate-800/80 rounded-xl mb-6 border border-slate-700/50 text-xs font-semibold">
          <button
            type="button"
            disabled={isLocked}
            onClick={() => setSelectedRole('super_admin')}
            className={`flex flex-col items-center gap-1 py-2.5 rounded-lg transition ${
              selectedRole === 'super_admin'
                ? 'bg-emerald-500 text-slate-950 shadow-lg font-bold'
                : 'text-slate-400 hover:text-slate-200'
            } ${isLocked ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Süper Yönetici</span>
          </button>
          <button
            type="button"
            disabled={isLocked}
            onClick={() => setSelectedRole('branch_admin')}
            className={`flex flex-col items-center gap-1 py-2.5 rounded-lg transition ${
              selectedRole === 'branch_admin'
                ? 'bg-emerald-500 text-slate-950 shadow-lg font-bold'
                : 'text-slate-400 hover:text-slate-200'
            } ${isLocked ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <Building2 className="w-4 h-4" />
            <span>Şube Yöneticisi</span>
          </button>
          <button
            type="button"
            disabled={isLocked}
            onClick={() => setSelectedRole('instructor')}
            className={`flex flex-col items-center gap-1 py-2.5 rounded-lg transition ${
              selectedRole === 'instructor'
                ? 'bg-emerald-500 text-slate-950 shadow-lg font-bold'
                : 'text-slate-400 hover:text-slate-200'
            } ${isLocked ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <Dumbbell className="w-4 h-4" />
            <span>Eğitmen</span>
          </button>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          {selectedRole === 'super_admin' && (
            <div className="p-3 bg-emerald-950/40 border border-emerald-800/50 rounded-xl text-xs text-emerald-300">
              <span className="font-semibold text-emerald-400">Süper Yönetici Yetkisi:</span> Tüm spor salonu şubelerini yönetebilir.
            </div>
          )}

          {selectedRole === 'branch_admin' && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Şube Seçin</label>
              <select
                disabled={isLocked}
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {data.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.city})
                  </option>
                ))}
              </select>
            </div>
          )}

          {selectedRole === 'instructor' && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Eğitmen Seçin</label>
              <select
                disabled={isLocked}
                value={selectedInstructorId}
                onChange={(e) => setSelectedInstructorId(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {data.instructors.map((ins) => {
                  const br = data.branches.find((b) => b.id === ins.branchId);
                  return (
                    <option key={ins.id} value={ins.id}>
                      {ins.fullName} - {ins.title} ({br?.name || 'Şube'})
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {data.settings.authEnabled && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-300">Şifre</label>
                {failedAttempts > 0 && !isLocked && (
                  <span className="text-[11px] font-semibold text-amber-400 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    Hatalı deneme: {failedAttempts} / 3
                  </span>
                )}
              </div>
              <input
                type="password"
                disabled={isLocked}
                placeholder={isLocked ? 'Güvenlik kilidi aktif...' : 'Giriş şifrenizi girin...'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-slate-900"
              />
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-rose-950/60 border border-rose-800 text-rose-300 text-xs rounded-xl flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLocked || isSubmitting}
            className={`w-full font-bold py-3 rounded-xl transition text-sm flex items-center justify-center gap-2 ${
              isLocked
                ? 'bg-rose-900/60 border border-rose-700/50 text-rose-300 cursor-not-allowed'
                : isSubmitting
                ? 'bg-emerald-600 text-slate-950 opacity-75 cursor-wait'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20 active:scale-[0.99] cursor-pointer'
            }`}
          >
            {isLocked ? (
              <>
                <Clock className="w-4 h-4 animate-spin" />
                <span>Geçici Kilit Aktif ({remainingLockSeconds}s)</span>
              </>
            ) : isSubmitting ? (
              <span>Doğrulanıyor...</span>
            ) : (
              <span>Güvenli Oturum Aç</span>
            )}
          </button>
        </form>

        <div className="mt-6 pt-3 border-t border-slate-800/60 text-center">
          <button
            type="button"
            onClick={handleClose}
            className="text-xs text-slate-400 hover:text-emerald-400 transition font-medium"
          >
            ← Ziyaretçi Sayfasına Dön
          </button>
        </div>
      </div>
    </div>
  );
};

