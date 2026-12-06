import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { SecurityHealth } from '../components/SecurityHealth';
import {
  CloudUpload,
  RefreshCw,
  ShieldCheck,
  Download,
  History,
  Database,
  Shield,
  CloudCheck,
  Trash2,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { BackupSnapshot } from '../types';

export const BackupTab: React.FC = () => {
  const { data, triggerBackup, restoreBackup, deleteBackup, clearAllBackups, showToast } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<'backups' | 'security'>('backups');
  const [backupNote, setBackupNote] = useState('');
  const [isBackingUp, setIsBackingUp] = useState(false);

  // Confirmation Modal state
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    type: 'delete_one' | 'delete_all' | 'restore';
    targetSnapshot?: BackupSnapshot;
  }>({
    isOpen: false,
    type: 'delete_one',
  });

  const handleManualBackup = async () => {
    setIsBackingUp(true);
    await triggerBackup(backupNote || 'Manuel Bulut Güvenlik Anlık Görüntüsü');
    setBackupNote('');
    setIsBackingUp(false);
  };

  const handleDownloadJson = () => {
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gym_data_backup_${new Date().toISOString().substring(0, 10)}.json`;
    a.click();
    showToast('💾 Yerel JSON veritabanı yedeği indirildi.');
  };

  const executeConfirmedAction = async () => {
    if (confirmModal.type === 'delete_one' && confirmModal.targetSnapshot) {
      await deleteBackup(confirmModal.targetSnapshot.id);
    } else if (confirmModal.type === 'delete_all') {
      await clearAllBackups();
    } else if (confirmModal.type === 'restore' && confirmModal.targetSnapshot) {
      await restoreBackup(confirmModal.targetSnapshot.id);
    }
    setConfirmModal({ isOpen: false, type: 'delete_one' });
  };

  return (
    <div className="space-y-6">
      {/* Main Header */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-sky-950 border border-emerald-800/60 p-6 rounded-2xl shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-500 text-slate-950 rounded-2xl font-bold shadow-lg shadow-emerald-500/20">
              <CloudUpload className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <span>Yedekleme & Güvenlik</span>
                
              </h2>
              
            </div>
          </div>

          {/* Sub-tab Switcher Buttons */}
          <div className="flex items-center gap-2 bg-slate-950/80 p-1.5 rounded-xl border border-slate-800 shrink-0">
            <button
              onClick={() => setActiveSubTab('backups')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
                activeSubTab === 'backups'
                  ? 'bg-emerald-500 text-slate-950 shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <CloudUpload className="w-4 h-4" />
              <span>Anlık Bulut Yedekleri</span>
            </button>
            <button
              onClick={() => setActiveSubTab('security')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
                activeSubTab === 'security'
                  ? 'bg-emerald-500 text-slate-950 shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Güvenlik & RLS Denetimi</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Tab 1: CLOUD BACKUPS & SNAPSHOTS */}
      {activeSubTab === 'backups' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-200">
          {/* Trigger Backup Form */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Anlık Bulut Görüntüsü Al</span>
            </h3>

            <p className="text-xs text-slate-400">
              Tüm şube verileri, üyeler, ödeme geçmişi ve antrenman planları şifreli bulut snapshots alanına kaydedilir.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Yedek Notu (Opsiyonel)
              </label>
              <input
                type="text"
                placeholder="Örn: Gün sonu hesap kapatma sonrası yedekleme"
                value={backupNote}
                onChange={(e) => setBackupNote(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <button
              onClick={handleManualBackup}
              disabled={isBackingUp}
              className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl transition shadow-lg shadow-emerald-500/20 text-xs flex items-center justify-center gap-2"
            >
              {isBackingUp ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Yedekleniyor...</span>
                </>
              ) : (
                <>
                  <CloudUpload className="w-4 h-4" />
                  <span>Şimdi Anlık Bulut Yedek Al</span>
                </>
              )}
            </button>

            <div className="pt-4 border-t border-slate-800">
              <button
                onClick={handleDownloadJson}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition"
              >
                <Download className="w-4 h-4 text-emerald-400" />
                <span>Yerel JSON Dosyası Olarak İndir</span>
              </button>
            </div>
          </div>

          {/* Historical Backup Snapshots List */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 mb-4">
              <div>
                <h3 className="font-bold text-base text-white flex items-center gap-2">
                  <History className="w-4 h-4 text-emerald-400" />
                  <span>Bulut Yedekleme Anlık Görüntü Geçmişi</span>
                </h3>
                <span className="text-xs text-slate-400">
                  Son Yedekleme: {data.settings.lastBackupTime || 'Yok'} • Toplam {data.backups.length} Yedek
                </span>
              </div>

              {data.backups.length > 0 && (
                <button
                  onClick={() => setConfirmModal({ isOpen: true, type: 'delete_all' })}
                  className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/30 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition self-start sm:self-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Tüm Yedekleri Temizle</span>
                </button>
              )}
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {data.backups.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-12">
                  Henüz kayıtlı bulut yedekleme görüntüsü bulunmuyor.
                </p>
              ) : (
                data.backups.map((bak) => (
                  <div
                    key={bak.id}
                    className="p-4 bg-slate-800/80 border border-slate-700/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition hover:border-emerald-500/50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20 shrink-0">
                        <Database className="w-5 h-5" />
                      </div>
                      <div className="truncate">
                        <p className="font-bold text-xs text-white truncate">{bak.notes}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Tarih: <span className="text-slate-200 font-mono">{bak.timestamp}</span> • Oluşturan: {bak.createdBy} • Boyut: {bak.sizeKb} KB
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                      <button
                        onClick={() => setConfirmModal({ isOpen: true, type: 'restore', targetSnapshot: bak })}
                        className="px-3 py-1.5 bg-slate-700 hover:bg-emerald-500 text-slate-200 hover:text-slate-950 font-bold rounded-xl text-xs transition border border-slate-600 flex items-center gap-1.5"
                        title="Bu yedeği sisteme geri yükle"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Geri Yükle</span>
                      </button>

                      <button
                        onClick={() => setConfirmModal({ isOpen: true, type: 'delete_one', targetSnapshot: bak })}
                        className="p-1.5 bg-slate-700/60 hover:bg-rose-500 text-slate-400 hover:text-white rounded-xl transition border border-slate-600/80"
                        title="Bu yedek kaydını kalıcı olarak sil"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm p-4 flex items-center justify-center animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 text-slate-100 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="p-3 bg-rose-500/15 border border-rose-500/30 rounded-xl">
                <AlertTriangle className="w-6 h-6 text-rose-400" />
              </div>
              <div>
                <h4 className="font-bold text-base text-white">
                  {confirmModal.type === 'delete_one' && 'Yedek Kaydını Sil'}
                  {confirmModal.type === 'delete_all' && 'Tüm Yedekleri Temizle'}
                  {confirmModal.type === 'restore' && 'Yedeği Geri Yükle'}
                </h4>
                <p className="text-xs text-slate-400">Lütfen bu işlemi onaylayın</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {confirmModal.type === 'delete_one' && (
                <>
                  <strong className="text-white font-mono">{confirmModal.targetSnapshot?.timestamp}</strong> tarihli ve{' '}
                  <strong className="text-white">"{confirmModal.targetSnapshot?.notes}"</strong> açıklamalı veritabanı yedeğini silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
                </>
              )}
              {confirmModal.type === 'delete_all' && (
                <>
                  Sistemdeki <strong className="text-rose-300">tüm ({data.backups.length} adet)</strong> veritabanı yedek anlık görüntüleri kalıcı olarak silinecektir. Bu işlem geri alınamaz. Devam etmek istiyor musunuz?
                </>
              )}
              {confirmModal.type === 'restore' && (
                <>
                  <strong className="text-white font-mono">{confirmModal.targetSnapshot?.timestamp}</strong> tarihli yedeğe geri dönülecektir. Mevcut verileriniz bu yedekteki veriler ile değiştirilecektir. Devam etmek istiyor musunuz?
                </>
              )}
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModal({ isOpen: false, type: 'delete_one' })}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={executeConfirmedAction}
                className={`px-4 py-2 font-bold rounded-xl text-xs transition flex items-center gap-1.5 shadow-lg ${
                  confirmModal.type === 'restore'
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
                    : 'bg-rose-500 hover:bg-rose-400 text-white shadow-rose-500/20'
                }`}
              >
                {confirmModal.type === 'restore' ? (
                  <>
                    <RotateCcw className="w-4 h-4" />
                    <span>Evet, Geri Yükle</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Evet, Sil</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sub-Tab 2: SECURITY HEALTH & RLS AUDIT */}
      {activeSubTab === 'security' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* POSTGRESQL DATABASE SECURITY STATUS CARD */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-400" />
                <span>PostgreSQL Veritabanı & Güvenlik Durumu</span>
              </h3>
              <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full flex items-center gap-1.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                <CloudCheck className="w-3.5 h-3.5" />
                <span>PostgreSQL Aktif</span>
              </span>
            </div>

            <div className="text-xs text-slate-300 space-y-3">
              <p>
                <span className="text-emerald-300 font-semibold">
                  ✅ PostgreSQL veritabanı sürücüsü entegre edildi. Tüm veriler veritabanınızda JSONB ve ilişkisel tablolar şeklinde saklanmaktadır.
                </span>
              </p>
              <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl space-y-1.5 font-mono text-[11px] text-slate-400">
                <div className="flex items-center justify-between text-slate-300 font-sans font-semibold mb-1">
                  <span>🛡️ Uygulanan Güvenlik Önlemleri</span>
                </div>
                <div>• SHA-256 Tuzlu (Salted) Parola Hash'leme (Düz metin parola saklanmaz)</div>
                <div>• Row Level Security (RLS) veritabanı erişim kısıtlaması (`logs` tablosu dahil)</div>
                <div>• Hızlı Demo şifresiz girişlerin tamamı kaldırılarak yetkilendirme zorunlu kılındı</div>
                <div>• 30 dakika inaktivite sonrası otomatik güvenli oturum kapatma ve 2 dk kala görsel uyarı</div>
                <div>• Brute-force ve hatalı şifre denemelerine karşı 15 dakika oran sınırlaması (Rate Limiting)</div>
              </div>
            </div>
          </div>

          {/* FULL SECURITY HEALTH COMPONENT */}
          <SecurityHealth />
        </div>
      )}
    </div>
  );
};

