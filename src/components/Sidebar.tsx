import React from 'react';
import { useApp } from '../context/AppContext';
import { BkJudoLogo } from './BkJudoLogo';
import {
  LayoutDashboard,
  Users,
  Sparkles,
  CreditCard,
  CalendarDays,
  Dumbbell,
  Activity,
  MessageSquare,
  FileSpreadsheet,
  CloudUpload,
  HardDrive,
  Settings,
  X,
  ShieldCheck,
  Building2,
  LogOut,
  Inbox,
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    userSession,
    data,
    activeBranchId,
    logout,
  } = useApp();

  const currentBranch = data.branches.find((b) => b.id === activeBranchId);
  const userAllowedBranch =
    userSession.role === 'super_admin'
      ? activeBranchId
      : userSession.branchId || 'all';

  const unreadCount = (data.contactMessages || []).filter(
    (m) => !m.isRead && !m.isArchived && (userAllowedBranch === 'all' || m.branchId === userAllowedBranch)
  ).length;

  const allMenuItems = [
    { id: 'dashboard', label: 'Genel Bakış', icon: LayoutDashboard },
    { id: 'members', label: userSession.role === 'instructor' ? 'Kendi Üyelerim' : 'Üye Yönetimi', icon: Users },
    { id: 'instructors', label: 'Eğitmen Yönetimi', icon: Dumbbell },
    { id: 'schedule', label: 'Ders Programı', icon: CalendarDays },
    { id: 'payments', label: 'Ödemeler ve Finans', icon: CreditCard },
    { id: 'reports', label: 'Finansal Raporlar', icon: FileSpreadsheet },
    { id: 'body', label: 'Vücut Ölçüm Takibi', icon: Activity },
    { id: 'ai-workout', label: 'Antrenman Planlayıcı', icon: Sparkles },
    { id: 'whatsapp', label: 'Whatsapp', icon: MessageSquare },
    { id: 'contact-messages', label: 'İletişim ve Talepler', icon: Inbox, badge: unreadCount > 0 ? `${unreadCount} Yeni` : undefined },
    { id: 'media', label: 'Görsel Deposu', icon: HardDrive },
    { id: 'backup', label: 'Güvenlik ve Yedekleme', icon: CloudUpload },
    { id: 'settings', label: 'Sistem Ayarları', icon: Settings },
  ];

  const menuItems =
    userSession.role === 'instructor'
      ? allMenuItems.filter((item) => item.id === 'members' || item.id === 'schedule' || item.id === 'ai-workout' || item.id === 'body')
      : userSession.role === 'branch_admin'
      ? allMenuItems.filter((item) => item.id !== 'settings' && item.id !== 'reports' && item.id !== 'media' && item.id !== 'backup')
      : allMenuItems;

  return (
    <>
      {/* Desktop Sidebar (hidden on mobile) */}
      <aside className="hidden lg:block lg:w-64 bg-slate-900/95 border-r border-slate-800 text-slate-300 p-4 shrink-0 min-h-[calc(100vh-4rem)]">
        <nav className="flex flex-col gap-1.5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-emerald-500 text-slate-950 font-bold shadow-lg shadow-emerald-500/20'
                    : 'hover:bg-slate-800 text-slate-400 hover:text-slate-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-slate-950' : 'text-slate-400'}`} />
                  <span className="whitespace-nowrap">{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase ${
                      isActive
                        ? 'bg-slate-950 text-emerald-400'
                        : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Mobile Slide-Over Left Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[60]"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          {/* Off-canvas Drawer */}
          <div className="fixed inset-y-0 left-0 z-[70] w-72 max-w-[85vw] bg-slate-900 border-r border-slate-800 text-slate-100 p-4 shadow-2xl flex flex-col justify-between overflow-y-auto animate-in slide-in-from-left duration-200">
            <div>
              {/* Drawer Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
                <BkJudoLogo size="sm" />

                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-xl transition"
                  aria-label="Menüyü Kapat"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Branch Tag inside Drawer */}
              <div className="mb-4 p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/60 flex items-center gap-2 text-xs font-semibold text-slate-300">
                <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="truncate">
                  {activeBranchId === 'all'
                    ? '👑 Tüm Şubeler (Merkezi Yönetim)'
                    : `📍 ${currentBranch?.name || 'Şube'}`}
                </span>
              </div>

              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 px-1">
                Navigasyon & Sayfalar
              </p>

              {/* Drawer Navigation List */}
              <nav className="flex flex-col gap-1.5">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setIsMobileMenuOpen(false);
                      }}
                      className={`flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-semibold transition-all ${
                        isActive
                          ? 'bg-emerald-500 text-slate-950 font-bold shadow-lg shadow-emerald-500/20'
                          : 'hover:bg-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className={`w-4 h-4 ${isActive ? 'text-slate-950' : 'text-emerald-400'}`} />
                        <span>{item.label}</span>
                      </div>
                      {item.badge && (
                        <span
                          className={`text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase ${
                            isActive
                              ? 'bg-slate-950 text-emerald-400'
                              : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Drawer Footer */}
            <div className="mt-6 pt-4 border-t border-slate-800 text-[11px] text-slate-400 space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold text-slate-300">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  {userSession.name}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-400">
                  {userSession.role === 'super_admin' ? 'Süper Yön.' : 'Eğitmen'}
                </span>
              </div>

              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  logout();
                }}
                className="w-full py-2 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-slate-950 border border-rose-500/30 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Oturumu Kapat</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

