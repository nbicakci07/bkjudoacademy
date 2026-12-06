import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ClassSlot, BranchType } from '../types';
import {
  CalendarDays,
  Clock,
  UserCheck,
  Plus,
  Users,
  X,
  CheckCircle2,
  Dumbbell,
  Building2,
  Edit2,
  Trash2,
} from 'lucide-react';

const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'] as const;

export const ScheduleTab: React.FC = () => {
  const { data, activeBranchId, updateData, showToast, userSession } = useApp();

  const [selectedDay, setSelectedDay] = useState<string>('Pazartesi');
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<ClassSlot | null>(null);

  const [slotToDelete, setSlotToDelete] = useState<ClassSlot | null>(null);
  const [showClearAllConfirm, setShowClearAllConfirm] = useState(false);

  // New & Edit Slot Modal
  const [isNewSlotModalOpen, setIsNewSlotModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<ClassSlot | null>(null);
  const [newSlotData, setNewSlotData] = useState<Partial<ClassSlot>>({
    branchId: activeBranchId === 'all' ? (data.branches[0]?.id || 'b1') : activeBranchId,
    day: 'Pazartesi',
    timeSlot: '10:00 - 11:00',
    title: 'Judo',
    category: 'Judo',
    instructorId: 'ins-1',
    capacity: 10,
  });

  // Open modal for new slot
  const handleOpenAddSlot = () => {
    setEditingSlot(null);
    const defaultBranch =
      userSession.role === 'super_admin'
        ? activeBranchId === 'all'
          ? data.branches[0]?.id || 'b1'
          : activeBranchId
        : userSession.branchId;

    setNewSlotData({
      branchId: defaultBranch,
      day: (selectedDay as any) || 'Pazartesi',
      timeSlot: '10:00 - 11:00',
      title: 'Judo',
      category: 'Judo',
      instructorId: data.instructors[0]?.id || 'ins-1',
      capacity: 10,
    });
    setIsNewSlotModalOpen(true);
  };

  // Open modal for editing existing slot
  const handleOpenEditSlot = (slot: ClassSlot) => {
    setEditingSlot(slot);
    setNewSlotData({
      branchId: slot.branchId,
      day: slot.day,
      timeSlot: slot.timeSlot,
      title: slot.title,
      category: slot.category,
      instructorId: slot.instructorId,
      capacity: slot.capacity,
    });
    setIsNewSlotModalOpen(true);
  };

  // Confirm Delete Single Slot
  const confirmDeleteSlot = (slot: ClassSlot) => {
    updateData((prev) => ({
      ...prev,
      schedule: prev.schedule.filter((s) => s.id !== slot.id),
    }));

    setSlotToDelete(null);
    showToast('🗑️ Ders slotu haftalık programdan silindi.', 'info');
  };

  // Confirm Clear All Schedule
  const confirmClearAllSchedule = () => {
    updateData((prev) => ({
      ...prev,
      schedule: [],
    }));

    setShowClearAllConfirm(false);
    showToast('🗑️ Tüm ders programı başarıyla temizlendi.', 'info');
  };

  const effectiveBranchId =
    userSession.role === 'super_admin'
      ? activeBranchId
      : userSession.branchId || 'all';

  // Filter schedule by active branch
  const filteredSchedule = data.schedule.filter((s) => {
    const matchesBranch = effectiveBranchId === 'all' || s.branchId === effectiveBranchId;
    const matchesDay = s.day === selectedDay;
    return matchesBranch && matchesDay;
  });

  // Add Member to Class Slot
  const handleEnrollMember = (memberId: string) => {
    if (!selectedSlot) return;

    if (selectedSlot.enrolledMemberIds.includes(memberId)) {
      showToast('Üye zaten bu derse kayıtlı.', 'info');
      return;
    }

    if (selectedSlot.enrolledMemberIds.length >= selectedSlot.capacity) {
      showToast('Ders kontenjanı dolmuştur!', 'error');
      return;
    }

    updateData((prev) => ({
      ...prev,
      schedule: prev.schedule.map((s) =>
        s.id === selectedSlot.id
          ? { ...s, enrolledMemberIds: [...s.enrolledMemberIds, memberId] }
          : s
      ),
    }));

    setSelectedSlot((prev) =>
      prev ? { ...prev, enrolledMemberIds: [...prev.enrolledMemberIds, memberId] } : null
    );

    showToast('✅ Üye derse başarıyla kaydedildi.');
  };

  // Remove Member from Class Slot
  const handleUnenrollMember = (memberId: string) => {
    if (!selectedSlot) return;

    updateData((prev) => ({
      ...prev,
      schedule: prev.schedule.map((s) =>
        s.id === selectedSlot.id
          ? { ...s, enrolledMemberIds: s.enrolledMemberIds.filter((id) => id !== memberId) }
          : s
      ),
    }));

    setSelectedSlot((prev) =>
      prev
        ? { ...prev, enrolledMemberIds: prev.enrolledMemberIds.filter((id) => id !== memberId) }
        : null
    );

    showToast('Üye ders kaydı silindi.', 'info');
  };

  // Create or Update Class Slot
  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    const instructor = data.instructors.find((i) => i.id === newSlotData.instructorId);
    const targetBranchId =
      userSession.role === 'super_admin'
        ? newSlotData.branchId || (activeBranchId === 'all' ? (data.branches[0]?.id || 'b1') : activeBranchId)
        : userSession.branchId;

    const slotInsId =
      userSession.role === 'instructor' && userSession.instructorId
        ? userSession.instructorId
        : newSlotData.instructorId || 'ins-1';

    const slotInsName =
      userSession.role === 'instructor'
        ? userSession.name
        : instructor?.fullName || 'Eğitmen';

    if (editingSlot) {
      updateData((prev) => ({
        ...prev,
        schedule: prev.schedule.map((s) =>
          s.id === editingSlot.id
            ? {
                ...s,
                branchId: targetBranchId,
                day: newSlotData.day as any,
                timeSlot: newSlotData.timeSlot || '10:00 - 11:00',
                title: newSlotData.title || 'Ders Slotu',
                category: (newSlotData.category as BranchType) || 'Fitness',
                instructorId: slotInsId,
                instructorName: slotInsName,
                capacity: Number(newSlotData.capacity) || 10,
              }
            : s
        ),
      }));
      showToast(`✏️ "${newSlotData.title}" ders slotu güncellendi.`);
    } else {
      const newSlot: ClassSlot = {
        id: `sch-${Date.now()}`,
        branchId: targetBranchId,
        day: newSlotData.day as any,
        timeSlot: newSlotData.timeSlot || '10:00 - 11:00',
        title: newSlotData.title || 'Ders Slotu',
        category: (newSlotData.category as BranchType) || 'Fitness',
        instructorId: slotInsId,
        instructorName: slotInsName,
        capacity: Number(newSlotData.capacity) || 10,
        enrolledMemberIds: [],
      };

      updateData((prev) => ({
        ...prev,
        schedule: [...prev.schedule, newSlot],
      }));

      showToast(`📅 "${newSlot.title}" haftalık programa eklendi.`);
    }

    setIsNewSlotModalOpen(false);
    setEditingSlot(null);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-emerald-400" />
            <span>Haftalık Ders Programı & Kontenjan Takibi</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Grup dersleri, PT randevuları, eğitmen atamaları ve canlı katılımcı kontenjanları.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {data.schedule.length > 0 && (
            <button
              onClick={() => setShowClearAllConfirm(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white font-bold rounded-xl text-xs transition border border-rose-500/20"
              title="Tüm programı temizle"
            >
              <Trash2 className="w-4 h-4" />
              <span>Tümünü Temizle</span>
            </button>
          )}
          <button
            onClick={handleOpenAddSlot}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition shadow-lg shadow-emerald-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>Yeni Ders Slotu Ekle</span>
          </button>
        </div>
      </div>

      {/* Days Filter Bar */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
        {DAYS.map((day) => {
          const isActive = selectedDay === day;
          return (
            <button
              key={day}
              onClick={() => setSelectedDay(day)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition shrink-0 ${
                isActive
                  ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>

      {/* Class Slots Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSchedule.length === 0 ? (
          <div className="col-span-full text-center py-12 bg-slate-900 border border-slate-800 rounded-2xl text-slate-400 text-sm">
            {selectedDay} günü için ders kaydı bulunmuyor.
          </div>
        ) : (
          filteredSchedule.map((slot) => {
            const enrolledCount = slot.enrolledMemberIds.length;
            const fillPct = Math.round((enrolledCount / slot.capacity) * 100);
            const isFull = enrolledCount >= slot.capacity;
            const branch = data.branches.find((b) => b.id === slot.branchId);

            return (
              <div
                key={slot.id}
                className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-lg flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          {slot.category}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-emerald-400" />
                          <span>{branch?.name || 'Şube'}</span>
                        </span>
                      </div>
                      <h3 className="font-bold text-base text-white mt-2">{slot.title}</h3>
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <div className="flex items-center gap-1 text-xs text-emerald-400 font-mono bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{slot.timeSlot}</span>
                      </div>

                      {/* Edit & Delete Actions */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenEditSlot(slot)}
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-sky-400 hover:text-sky-300 rounded-lg transition border border-slate-700"
                          title="Dersi Düzenle"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setSlotToDelete(slot)}
                          className="p-1.5 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white rounded-lg transition border border-rose-500/20"
                          title="Dersi Sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 mb-4">
                    Eğitmen: <span className="font-semibold text-white">{slot.instructorName}</span>
                  </p>

                  {/* Capacity Progress Bar */}
                  <div className="space-y-1.5 bg-slate-800/60 p-3 rounded-xl border border-slate-800">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Katılımcı Kontenjanı:</span>
                      <span className={`font-bold ${isFull ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {enrolledCount} / {slot.capacity} Kisi
                      </span>
                    </div>
                    <div className="w-full bg-slate-700 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          isFull ? 'bg-rose-500' : 'bg-emerald-400'
                        }`}
                        style={{ width: `${Math.min(fillPct, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    {isFull ? '🚨 Kontenjan Doldu' : `Uygun: ${slot.capacity - enrolledCount} yer`}
                  </span>

                  <button
                    onClick={() => {
                      setSelectedSlot(slot);
                      setIsEnrollModalOpen(true);
                    }}
                    className="px-3.5 py-1.5 bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 font-bold rounded-xl text-xs transition border border-emerald-500/30 flex items-center gap-1"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Katılımcı Listesi</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Member Enrollment Modal */}
      {isEnrollModalOpen && selectedSlot && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md p-3 sm:p-4 flex items-start sm:items-center justify-center">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setIsEnrollModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-bold mb-1 text-white">{selectedSlot.title}</h3>
            <p className="text-xs text-slate-400 mb-4">
              {selectedSlot.day} | {selectedSlot.timeSlot} | Kontenjan: {selectedSlot.enrolledMemberIds.length}/{selectedSlot.capacity}
            </p>

            {/* Quick Add Member Dropdown */}
            <div className="mb-4 bg-slate-800/80 p-3 rounded-xl border border-slate-700">
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Derse Yeni Üye Kaydet
              </label>
              <select
                onChange={(e) => {
                  if (e.target.value) {
                    handleEnrollMember(e.target.value);
                    e.target.value = '';
                  }
                }}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-xs text-slate-100 focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">-- Derse Eklenecek Üyeyi Seçin --</option>
                {data.members
                  .filter((m) => {
                    if (userSession.role === 'instructor') {
                      return m.instructorId === userSession.instructorId;
                    }
                    if (selectedSlot) {
                      return m.branchId === selectedSlot.branchId;
                    }
                    if (effectiveBranchId !== 'all') {
                      return m.branchId === effectiveBranchId;
                    }
                    return true;
                  })
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} ({m.phone})
                    </option>
                  ))}
              </select>
            </div>

            {/* Enrolled Members List */}
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              <h4 className="font-bold text-xs text-slate-300">Kayıtlı Katılımcı Listesi:</h4>
              {selectedSlot.enrolledMemberIds.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-4 text-center">
                  Henüz derse üye kaydedilmedi.
                </p>
              ) : (
                selectedSlot.enrolledMemberIds.map((memId) => {
                  const member = data.members.find((m) => m.id === memId);
                  return (
                    <div
                      key={memId}
                      className="p-2.5 bg-slate-800 rounded-xl border border-slate-700/80 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <img
                          src={member?.photoUrl}
                          alt=""
                          className="w-7 h-7 rounded-full object-cover"
                        />
                        <span className="font-semibold text-white">{member?.fullName || 'Üye'}</span>
                      </div>
                      <button
                        onClick={() => handleUnenrollMember(memId)}
                        className="text-rose-400 hover:underline text-[11px]"
                      >
                        Çıkar
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="mt-6 text-right">
              <button
                onClick={() => setIsEnrollModalOpen(false)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Slot Modal */}
      {isNewSlotModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md p-3 sm:p-4 flex items-start sm:items-center justify-center">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setIsNewSlotModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold mb-4 text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-emerald-400" />
              <span>{editingSlot ? 'Ders Slotunu Düzenle' : 'Yeni Ders Programı Slotu'}</span>
            </h3>

            <form onSubmit={handleSaveSlot} className="space-y-3 text-xs">
              {/* Şube / Salon Seçimi */}
              <div>
                <label className="block font-semibold mb-1 text-slate-300">
                  Şube / Salon <span className="text-emerald-400 font-bold">*</span>
                </label>
                {userSession.role !== 'super_admin' ? (
                  <div className="w-full bg-slate-800/80 border border-emerald-500/40 rounded-xl p-2.5 text-emerald-300 font-bold text-xs flex items-center justify-between">
                    <span>📍 {data.branches.find((b) => b.id === userSession.branchId)?.name || 'Kayıtlı Şubeniz'}</span>
                    <span className="text-[10px] bg-emerald-500/20 px-2 py-0.5 rounded text-emerald-400 font-medium">Sabit Şube</span>
                  </div>
                ) : (
                  <select
                    required
                    value={newSlotData.branchId || (activeBranchId === 'all' ? (data.branches[0]?.id || 'b1') : activeBranchId)}
                    onChange={(e) => setNewSlotData({ ...newSlotData, branchId: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-semibold focus:ring-2 focus:ring-emerald-500"
                  >
                    {data.branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.city})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">Ders Başlığı</label>
                <input
                  type="text"
                  required
                  value={newSlotData.title || ''}
                  onChange={(e) => setNewSlotData({ ...newSlotData, title: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                  placeholder="Örn: Reformer Pilates Klinik"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Gün</label>
                  <select
                    value={newSlotData.day}
                    onChange={(e) => setNewSlotData({ ...newSlotData, day: e.target.value as any })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                  >
                    {DAYS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Saat Slotu</label>
                  <input
                    type="text"
                    value={newSlotData.timeSlot || ''}
                    onChange={(e) => setNewSlotData({ ...newSlotData, timeSlot: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                    placeholder="10:00 - 11:00"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">Grup / Branş</label>
                <select
                  value={newSlotData.category}
                  onChange={(e) => setNewSlotData({ ...newSlotData, category: e.target.value as BranchType })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                >
                  {(data.sportsCategories || ['Judo', 'Fitness', 'Pilates', 'CrossFit', 'PT (Özel Ders)', 'Grup Dersi', 'Yoga & Flex']).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Eğitmen</label>
                  {userSession.role === 'instructor' ? (
                    <input
                      type="text"
                      disabled
                      value={`${userSession.name} (Siz)`}
                      className="w-full bg-slate-800/80 border border-emerald-500/40 rounded-xl p-2.5 text-emerald-300 font-bold text-xs"
                    />
                  ) : (
                    <select
                      value={newSlotData.instructorId}
                      onChange={(e) => setNewSlotData({ ...newSlotData, instructorId: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                    >
                      {data.instructors
                        .filter(
                          (ins) =>
                            ins.branchId === 'all' ||
                            ins.branchId === (newSlotData.branchId || activeBranchId)
                        )
                        .map((ins) => (
                          <option key={ins.id} value={ins.id}>
                            {ins.fullName} ({ins.specialty})
                          </option>
                        ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Max Kontenjan</label>
                  <input
                    type="number"
                    value={newSlotData.capacity || 10}
                    onChange={(e) => setNewSlotData({ ...newSlotData, capacity: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsNewSlotModalOpen(false);
                    setEditingSlot(null);
                  }}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-semibold"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl shadow-lg shadow-emerald-500/20"
                >
                  {editingSlot ? 'Güncelle' : 'Oluştur'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Single Slot Modal */}
      {slotToDelete && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 overflow-y-auto flex items-start sm:items-center justify-center p-3 sm:p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-4 sm:p-6 shadow-2xl space-y-4 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="p-3 bg-rose-500/10 rounded-xl border border-rose-500/20">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-white">Ders Slotunu Sil</h3>
                <p className="text-xs text-slate-400">Bu işlem geri alınamaz.</p>
              </div>
            </div>
            <p className="text-sm text-slate-300">
              <strong className="text-white">"{slotToDelete.title}"</strong> dersini haftalık programdan silmek istediğinize emin misiniz?
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800/80">
              <button
                type="button"
                onClick={() => setSlotToDelete(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={() => confirmDeleteSlot(slotToDelete)}
                className="px-5 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-rose-500/20"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Schedule Modal */}
      {showClearAllConfirm && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 overflow-y-auto flex items-start sm:items-center justify-center p-3 sm:p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-4 sm:p-6 shadow-2xl space-y-4 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="p-3 bg-rose-500/10 rounded-xl border border-rose-500/20">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-white">Tüm Programı Sil</h3>
                <p className="text-xs text-slate-400">Tüm haftalık ders programı sıfırlanacaktır.</p>
              </div>
            </div>
            <p className="text-sm text-slate-300">
              Eklenecek tüm haftalık ders programı kayıtlarını silmek istediğinize emin misiniz?
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800/80">
              <button
                type="button"
                onClick={() => setShowClearAllConfirm(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={() => confirmClearAllSchedule()}
                className="px-5 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-rose-500/20"
              >
                Evet, Tümünü Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
