import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { BkJudoLogo } from './BkJudoLogo';
import {
  Building2,
  Bell,
  UserCheck,
  ShieldCheck,
  CheckCircle2,
  X,
  Sparkles,
  Menu,
  LogOut,
  Trash2,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const {
    data,
    activeBranchId,
    setActiveBranchId,
    userSession,
    setIsAuthModalOpen,
    isVisitorView,
    markNotificationsRead,
    clearNotifications,
    deleteNotification,
    setActiveTab,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    logout,
  } = useApp();

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const unreadCount = data.notifications.filter(
    (n) => !n.isRead && (activeBranchId === 'all' || n.branchId === 'all' || n.branchId === activeBranchId)
  ).length;

  const currentBranch = data.branches.find((b) => b.id === activeBranchId);

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-slate-100 sticky top-0 z-40 shadow-xl w-full max-w-full overflow-x-clip">
      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 min-h-[4rem] py-2 sm:py-0 flex items-center justify-between gap-2 sm:gap-4 w-full min-w-0">
        {/* Left: Brand & Logo */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {!isVisitorView && (
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl border border-slate-700 transition flex items-center justify-center shrink-0"
              aria-label="Menüyü Aç"
              title="Menüyü Aç"
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5 text-emerald-400" />
              ) : (
                <Menu className="w-5 h-5 text-emerald-400" />
              )}
            </button>
          )}

          <BkJudoLogo size="md" />
        </div>

        {/* Center: Central Multi-Branch Selector (Desktop/Tablet) */}
        {!isVisitorView && (
          <div className="hidden sm:flex items-center gap-1.5 bg-slate-800/90 p-1.5 px-3 rounded-xl border border-slate-700/60 shadow-inner sm:max-w-[240px] md:max-w-xs shrink min-w-0">
            <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
            {userSession.role === 'super_admin' ? (
              <select
                value={activeBranchId}
                onChange={(e) => setActiveBranchId(e.target.value)}
                className="bg-transparent text-xs font-semibold text-slate-100 focus:outline-none cursor-pointer pr-1 w-full min-w-0 truncate"
              >
                <option value="all" className="bg-slate-900 text-slate-100 font-bold">
                  👑 Tüm Şubeler (Merkezi)
                </option>
                {data.branches.map((b) => (
                  <option key={b.id} value={b.id} className="bg-slate-900 text-slate-100">
                    📍 {b.name} ({b.city.split(' ')[0]})
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-xs font-bold text-emerald-300 truncate py-0.5">
                📍 {data.branches.find((b) => b.id === userSession.branchId)?.name || 'Kayıtlı Şube'} (Sabit)
              </span>
            )}
          </div>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Real-time Notification Bell */}
          {!isVisitorView && (
            <div className="relative">
              <button
                onClick={() => {
                  setIsNotifOpen(!isNotifOpen);
                  if (unreadCount > 0) markNotificationsRead();
                }}
                className="relative p-1.5 sm:p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded-xl transition"
                title="Bildirimler"
              >
                <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 bg-rose-500 text-white font-bold text-[9px] sm:text-[10px] rounded-full flex items-center justify-center animate-bounce shadow-md shadow-rose-500/40">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Popover Drawer */}
              {isNotifOpen && (
                <div className="absolute right-0 mt-2 w-72 sm:w-96 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-3 sm:p-4 text-slate-100 z-50 animate-in fade-in zoom-in-95 max-w-[calc(100vw-2rem)]">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
                    <div className="flex items-center gap-2 font-bold text-sm">
                      <Bell className="w-4 h-4 text-emerald-400" />
                      <span>Anlık Sistem Bildirimleri</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {data.notifications.length > 0 && !showClearConfirm && (
                        <button
                          onClick={() => setShowClearConfirm(true)}
                          className="px-2 py-1 bg-rose-500/10 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/20 rounded-lg text-[10px] font-semibold flex items-center gap-1 transition"
                          title="Tüm bildirimleri temizle"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Temizle</span>
                        </button>
                      )}
                      {showClearConfirm && (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              clearNotifications();
                              setShowClearConfirm(false);
                            }}
                            className="px-2 py-0.5 bg-rose-500 hover:bg-rose-600 text-white rounded-md text-[10px] font-bold transition shadow-sm"
                          >
                            Evet, Temizle
                          </button>
                          <button
                            onClick={() => setShowClearConfirm(false)}
                            className="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-md text-[10px] transition"
                          >
                            İptal
                          </button>
                        </div>
                      )}
                      <button
                        onClick={() => {
                          setIsNotifOpen(false);
                          setShowClearConfirm(false);
                        }}
                        className="p-1 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="max-h-72 overflow-y-auto space-y-2 pr-1 text-xs">
                    {data.notifications.length === 0 ? (
                      <p className="text-slate-400 text-center py-6">Bildirim bulunmuyor.</p>
                    ) : (
                      data.notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-3 rounded-xl border transition relative group ${
                            n.type === 'churn_alert'
                              ? 'bg-rose-950/40 border-rose-800/60 text-rose-200'
                              : n.type === 'payment_overdue'
                              ? 'bg-amber-950/40 border-amber-800/60 text-amber-200'
                              : 'bg-slate-800/80 border-slate-700 text-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between font-semibold mb-1 pr-5">
                            <span>{n.title}</span>
                            <span className="text-[10px] text-slate-400">{n.createdAt}</span>
                          </div>
                          
                          {/* Single Notification Delete Button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteNotification(n.id);
                            }}
                            className="absolute top-2.5 right-2 p-1 text-slate-500 hover:text-rose-400 hover:bg-slate-800 rounded-md transition opacity-80 hover:opacity-100"
                            title="Bu bildirimi sil"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>

                          <p className="text-[11px] leading-relaxed opacity-90">{n.message}</p>
                          {n.targetId && (
                            <button
                              onClick={() => {
                                setIsNotifOpen(false);
                                if (n.type === 'churn_alert') setActiveTab('members');
                                else if (n.type === 'payment_overdue') setActiveTab('payments');
                              }}
                              className="mt-2 text-[10px] font-bold text-emerald-400 hover:underline flex items-center gap-1"
                            >
                              <span>İlgili Kayda Git</span> &rarr;
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* User Role Switcher Button */}
          <button
            onClick={() => setIsAuthModalOpen(true)}
            title={`Giriş Yapan: ${userSession.name}`}
            className="flex items-center gap-1.5 px-2 py-1.5 sm:px-3 sm:py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-slate-950 font-bold rounded-xl text-xs transition shadow-md shadow-emerald-500/20"
          >
            {userSession.role === 'super_admin' ? (
              <ShieldCheck className="w-4 h-4 text-slate-950 shrink-0" />
            ) : (
              <UserCheck className="w-4 h-4 text-slate-950 shrink-0" />
            )}
            <span className="hidden md:inline truncate max-w-[100px]">{userSession.name}</span>
          </button>

          {/* Logout Button */}
          <button
            onClick={logout}
            title="Güvenli Çıkış Yap"
            className="flex items-center gap-1.5 px-2 py-1.5 sm:px-3 sm:py-1.5 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-slate-950 border border-rose-500/30 font-bold rounded-xl text-xs transition shadow-md"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className="hidden lg:inline">Çıkış Yap</span>
          </button>
        </div>
      </div>

      {/* Mobile Branch Selector Sub-bar */}
      {!isVisitorView && (
        <div className="sm:hidden px-3 py-1.5 bg-slate-950/80 border-t border-slate-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 bg-slate-800/90 px-2.5 py-1 rounded-xl border border-slate-700/60 w-full min-w-0 shadow-inner">
            <Building2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            {userSession.role === 'super_admin' ? (
              <select
                value={activeBranchId}
                onChange={(e) => setActiveBranchId(e.target.value)}
                className="bg-transparent text-xs font-semibold text-slate-100 focus:outline-none cursor-pointer w-full min-w-0 truncate py-0.5"
              >
                <option value="all" className="bg-slate-900 text-slate-100 font-bold">
                  👑 Tüm Şubeler (Merkezi Yönetim)
                </option>
                {data.branches.map((b) => (
                  <option key={b.id} value={b.id} className="bg-slate-900 text-slate-100">
                    📍 {b.name} ({b.city.split(' ')[0]})
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-xs font-bold text-emerald-300 truncate py-0.5">
                📍 {data.branches.find((b) => b.id === userSession.branchId)?.name || 'Kayıtlı Şube'} (Sabit Şube)
              </span>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
