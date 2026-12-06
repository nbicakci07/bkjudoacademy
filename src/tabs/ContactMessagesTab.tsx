import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Inbox,
  Search,
  MessageSquare,
  CheckCircle2,
  Archive,
  Trash2,
  Mail,
  Phone,
  Building2,
  Calendar,
  Filter,
  Eye,
  EyeOff,
  Sparkles,
  Send,
  X,
  FileText,
} from 'lucide-react';
import { ContactMessage } from '../types';

export const ContactMessagesTab: React.FC = () => {
  const { data, updateData, showToast, activeBranchId, userSession } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unread' | 'read' | 'archived'>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [replyModalMessage, setReplyModalMessage] = useState<ContactMessage | null>(null);
  const [replyText, setReplyText] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');

  const allMessages: ContactMessage[] = data.contactMessages || [];

  // Branch isolation logic:
  // If user is a branch_admin or userSession is tied to a specific branch, enforce userSession.branchId.
  // Otherwise, use activeBranchId (which may be 'all' or a selected branch for super_admin).
  const effectiveBranchId =
    userSession.role === 'super_admin'
      ? activeBranchId
      : userSession.branchId || 'all';

  const isBranchRestricted = effectiveBranchId !== 'all';

  // Base messages accessible by current user / active branch context
  const accessibleMessages = allMessages.filter((msg) => {
    // 1. Restricted branch users only see messages for their branch or unassigned messages
    if (userSession.role !== 'super_admin') {
      return !msg.branchId || msg.branchId === 'all' || msg.branchId === userSession.branchId;
    }
    // 2. Tab specific branch filter
    if (branchFilter !== 'all') {
      return !msg.branchId || msg.branchId === 'all' || msg.branchId === branchFilter;
    }
    // 3. Header active branch filter (if specific branch selected)
    if (activeBranchId !== 'all') {
      return !msg.branchId || msg.branchId === 'all' || msg.branchId === activeBranchId;
    }
    return true;
  });

  // Filter messages further by status and search query
  const filteredMessages = accessibleMessages.filter((msg) => {
    // Status filter
    if (statusFilter === 'unread' && (msg.isRead || msg.isArchived)) return false;
    if (statusFilter === 'read' && (!msg.isRead || msg.isArchived)) return false;
    if (statusFilter === 'archived' && !msg.isArchived) return false;
    if (statusFilter !== 'archived' && msg.isArchived) return false;

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = msg.fullName.toLowerCase().includes(q);
      const matchPhone = msg.phone.toLowerCase().includes(q);
      const matchMsg = (msg.message || '').toLowerCase().includes(q);
      return matchName || matchPhone || matchMsg;
    }

    return true;
  });

  // Unread & archived count relative to accessible messages
  const unreadCount = accessibleMessages.filter((m) => !m.isRead && !m.isArchived).length;
  const archivedCount = accessibleMessages.filter((m) => m.isArchived).length;
  const currentBranchObj = data.branches.find((b) => b.id === effectiveBranchId);

  // Handlers
  const handleToggleRead = (id: string, currentRead: boolean) => {
    updateData((prev) => ({
      ...prev,
      contactMessages: (prev.contactMessages || []).map((m) =>
        m.id === id ? { ...m, isRead: !currentRead } : m
      ),
    }));
    showToast(!currentRead ? '✓ Mesaj okundu olarak işaretlendi.' : 'Mesaj okunmadı olarak işaretlendi.', 'info');
  };

  const handleToggleArchive = (id: string, currentArchived: boolean) => {
    updateData((prev) => ({
      ...prev,
      contactMessages: (prev.contactMessages || []).map((m) =>
        m.id === id ? { ...m, isArchived: !currentArchived } : m
      ),
    }));
    showToast(!currentArchived ? 'Mesaj arşivlendi.' : 'Mesaj arşivden çıkarıldı.');
  };

  const handleDelete = (id: string, name: string) => {
    updateData((prev) => ({
      ...prev,
      contactMessages: (prev.contactMessages || []).filter((m) => m.id !== id),
    }));
    showToast('🗑️ Mesaj başarıyla silindi.');
  };

  const handleOpenReplyModal = (msg: ContactMessage) => {
    setReplyModalMessage(msg);
    const branchName = data.branches.find((b) => b.id === msg.branchId)?.name || 'BK Judo Academy';
    const defaultText = `Sayın ${msg.fullName},\n\nBK Judo Academy (${branchName}) dış ziyaretçi sayfamız üzerinden gönderdiğiniz mesajınızı aldık.\n\n" ${msg.message || 'Ücretsiz tanışma dersi & detaylı bilgi talebi'} "\n\nSize yardımcı olmaktan mutluluk duyarız! Tanışma dersi randevunuzu planlamak ve detaylı bilgi vermek için bu hattan bize yanıt verebilirsiniz.\n\nİyi çalışmalar dileriz! 🥋💪`;
    setReplyText(defaultText);

    // Auto mark as read when replying
    if (!msg.isRead) {
      updateData((prev) => ({
        ...prev,
        contactMessages: (prev.contactMessages || []).map((m) =>
          m.id === msg.id ? { ...m, isRead: true } : m
        ),
      }));
    }
  };

  const handleSendWhatsappDirect = (phone: string, text: string) => {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`, '_blank');
    showToast('🚀 WhatsApp uygulaması açılıyor...');
    setReplyModalMessage(null);
  };

  const handleSaveNote = (id: string) => {
    updateData((prev) => ({
      ...prev,
      contactMessages: (prev.contactMessages || []).map((m) =>
        m.id === id ? { ...m, notes: noteText } : m
      ),
    }));
    setEditingNoteId(null);
    showToast('Not kaydedildi.');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950 border border-slate-800 p-6 rounded-2xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-bold mb-2">
            <Inbox className="w-4 h-4" />
            <span>Ziyaretçi Sayfası İletişim Kutusu</span>
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">
            Gelen İletişim Mesajları & Talepler
          </h2>
          <p className="text-slate-400 text-xs mt-1">
            Dış ziyaretçi web sitesinden gönderilen randevu ve bilgi taleplerini WhatsApp ile hızlıca yanıtlayın.
          </p>
        </div>

        {/* Stats Badges */}
        <div className="flex items-center gap-3">
          <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-xl text-center min-w-[90px]">
            <p className="text-[10px] text-slate-400 uppercase font-bold">Toplam</p>
            <p className="text-lg font-black text-white">{accessibleMessages.length}</p>
          </div>
          <div className="bg-emerald-950/60 border border-emerald-800/80 p-3 rounded-xl text-center min-w-[90px]">
            <p className="text-[10px] text-emerald-400 uppercase font-bold">Okunmamış</p>
            <p className="text-lg font-black text-emerald-300">{unreadCount}</p>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-xl text-center min-w-[90px]">
            <p className="text-[10px] text-slate-400 uppercase font-bold">Arşiv</p>
            <p className="text-lg font-black text-slate-300">{archivedCount}</p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="İsim, telefon veya mesaj metninde ara..."
            className="w-full pl-9 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Tabs */}
          <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                statusFilter === 'all' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Tümü ({accessibleMessages.filter((m) => !m.isArchived).length})
            </button>
            <button
              onClick={() => setStatusFilter('unread')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition flex items-center gap-1.5 ${
                statusFilter === 'unread' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>Okunmamış</span>
              {unreadCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
              )}
            </button>
            <button
              onClick={() => setStatusFilter('read')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                statusFilter === 'read' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Okunmuş
            </button>
            <button
              onClick={() => setStatusFilter('archived')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                statusFilter === 'archived' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Arşiv
            </button>
          </div>

          {/* Branch Select or Restricted Badge */}
          {isBranchRestricted ? (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-2 text-xs text-emerald-300 font-bold flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>🏢 {currentBranchObj?.name || 'Kendi Şubeniz'}</span>
            </div>
          ) : (
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">👑 Tüm Şubeler</option>
              {data.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Messages List */}
      <div className="space-y-3">
        {filteredMessages.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 p-12 rounded-2xl text-center space-y-3 text-slate-400">
            <Inbox className="w-12 h-12 text-slate-600 mx-auto" />
            <p className="font-bold text-sm text-slate-300">Kriterlere uygun mesaj bulunamadı.</p>
            <p className="text-xs">Ziyaretçi sayfanızdan gelen yeni talepler burada anlık olarak listelenecektir.</p>
          </div>
        ) : (
          filteredMessages.map((msg) => {
            const branchObj = data.branches.find((b) => b.id === msg.branchId);

            return (
              <div
                key={msg.id}
                className={`bg-slate-900 border rounded-2xl p-5 shadow-lg transition flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  !msg.isRead && !msg.isArchived
                    ? 'border-emerald-500/60 bg-gradient-to-r from-emerald-950/20 to-slate-900'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Left Info Column */}
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Status Badge */}
                    {!msg.isRead && !msg.isArchived ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-extrabold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                        <span>YENİ MESAJ</span>
                      </span>
                    ) : msg.isArchived ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700 text-[10px] font-bold">
                        ARŞİVDE
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 text-[10px] font-bold">
                        OKUNDU
                      </span>
                    )}

                    {/* Branch Badge */}
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 text-[10px] font-semibold flex items-center gap-1">
                      <Building2 className="w-3 h-3 text-emerald-400" />
                      <span>{branchObj?.name || 'Şube'}</span>
                    </span>

                    {/* Date */}
                    <span className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      <span>{msg.date}</span>
                    </span>
                  </div>

                  {/* Name and Contact */}
                  <div className="flex flex-wrap items-center gap-3">
                    <h4 className="font-extrabold text-base text-white">{msg.fullName}</h4>
                    <span className="text-xs text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20 flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      <span>{msg.phone}</span>
                    </span>
                    {msg.email && (
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        <Mail className="w-3 h-3" />
                        <span>{msg.email}</span>
                      </span>
                    )}
                  </div>

                  {/* Message Content */}
                  <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 text-xs text-slate-300 leading-relaxed">
                    <p className="italic text-slate-200">"{msg.message || 'Ücretsiz tanışma dersi talebi'}"</p>
                  </div>

                  {/* Notes Area */}
                  {editingNoteId === msg.id ? (
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder="Dahili yönetici notu ekleyin..."
                        className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-100"
                      />
                      <button
                        onClick={() => handleSaveNote(msg.id)}
                        className="px-2.5 py-1 bg-emerald-500 text-slate-950 font-bold rounded-lg text-xs"
                      >
                        Kaydet
                      </button>
                      <button
                        onClick={() => setEditingNoteId(null)}
                        className="px-2.5 py-1 bg-slate-800 text-slate-400 rounded-lg text-xs"
                      >
                        İptal
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-[11px] text-slate-400">
                      <FileText className="w-3.5 h-3.5 text-slate-500" />
                      <span>{msg.notes ? `Not: ${msg.notes}` : 'Not yok'}</span>
                      <button
                        onClick={() => {
                          setEditingNoteId(msg.id);
                          setNoteText(msg.notes || '');
                        }}
                        className="text-emerald-400 hover:underline text-[10px] font-semibold ml-1"
                      >
                        [{msg.notes ? 'Düzenle' : 'Not Ekle'}]
                      </button>
                    </div>
                  )}
                </div>

                {/* Right Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-slate-800">
                  {/* WhatsApp Reply Button */}
                  <button
                    onClick={() => handleOpenReplyModal(msg)}
                    className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs transition shadow-lg shadow-emerald-500/20 flex items-center gap-1.5"
                    title="WhatsApp ile Mesaj Gönder"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>WhatsApp ile Cevapla</span>
                  </button>

                  {/* Toggle Read */}
                  <button
                    onClick={() => handleToggleRead(msg.id, msg.isRead)}
                    className={`p-2 rounded-xl border text-xs font-semibold transition flex items-center gap-1 ${
                      msg.isRead
                        ? 'bg-slate-800 hover:bg-slate-700 text-slate-400 border-slate-700'
                        : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    }`}
                    title={msg.isRead ? 'Okunmadı İşaretle' : 'Okundu İşaretle'}
                  >
                    {msg.isRead ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    <span className="hidden sm:inline">{msg.isRead ? 'Okunmadı' : 'Okundu'}</span>
                  </button>

                  {/* Toggle Archive */}
                  <button
                    onClick={() => handleToggleArchive(msg.id, msg.isArchived)}
                    className={`p-2 rounded-xl border text-xs font-semibold transition flex items-center gap-1 ${
                      msg.isArchived
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                    }`}
                    title={msg.isArchived ? 'Arşivden Çıkar' : 'Arşivle'}
                  >
                    <Archive className="w-4 h-4" />
                    <span className="hidden sm:inline">{msg.isArchived ? 'Çıkar' : 'Arşivle'}</span>
                  </button>

                  {/* Delete */}
                  <button
                    onClick={() => handleDelete(msg.id, msg.fullName)}
                    className="p-2 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-slate-950 border border-rose-500/30 rounded-xl text-xs transition"
                    title="Mesajı Sil"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* WhatsApp Reply Modal */}
      {replyModalMessage && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] overflow-y-auto flex items-start sm:items-center justify-center p-3 sm:p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl space-y-4 my-auto max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-white">WhatsApp Yanıt Taslağı</h3>
                  <p className="text-[11px] text-slate-400">
                    Alıcı: {replyModalMessage.fullName} ({replyModalMessage.phone})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setReplyModalMessage(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <label className="block font-semibold text-slate-300">
                Gönderilecek Mesaj Metni (İstediğiniz gibi düzenleyebilirsiniz):
              </label>
              <textarea
                rows={7}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 text-xs leading-relaxed focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => setReplyModalMessage(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
              >
                İptal
              </button>
              <button
                onClick={() =>
                  handleSendWhatsappDirect(replyModalMessage.phone, replyText)
                }
                className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs transition shadow-lg shadow-emerald-500/20 flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>WhatsApp İle Şimdi Gönder</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
