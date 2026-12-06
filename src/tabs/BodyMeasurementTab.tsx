import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { BodyMeasurement } from '../types';
import { Activity, Plus, Calendar, X, Search, Users, Pencil, Trash2, Check, ChevronDown } from 'lucide-react';

export const BodyMeasurementTab: React.FC = () => {
  const { data, updateData, showToast, userSession, activeBranchId } = useApp();

  const effectiveBranchId =
    userSession?.role === 'super_admin'
      ? activeBranchId
      : userSession?.branchId || 'all';

  const memberPool = data.members.filter((m) => {
    if (userSession?.role === 'instructor') {
      return m.instructorId === userSession.instructorId;
    }
    if (effectiveBranchId && effectiveBranchId !== 'all') {
      return m.branchId === effectiveBranchId;
    }
    return true;
  });

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedMemberId, setSelectedMemberId] = useState<string>(() => memberPool[0]?.id || '');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMeasId, setEditingMeasId] = useState<string | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  // Auto-sync selected member if current member is not in pool
  useEffect(() => {
    if (memberPool.length > 0 && (!selectedMemberId || !memberPool.some((m) => m.id === selectedMemberId))) {
      setSelectedMemberId(memberPool[0].id);
    }
  }, [memberPool, selectedMemberId]);

  // Close search dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredMembers = memberPool.filter((m) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      m.fullName.toLowerCase().includes(q) ||
      m.phone.toLowerCase().includes(q) ||
      m.branchType.toLowerCase().includes(q) ||
      (m.notes && m.notes.toLowerCase().includes(q))
    );
  });

  // Handle live search text change and auto-sync selected member
  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    setIsSearchOpen(true);
  };

  const handleSelectMember = (id: string) => {
    if (!id) return;
    setSelectedMemberId(id);
    const m = memberPool.find((item) => item.id === id);
    if (m) {
      setSearchQuery('');
    }
    setIsSearchOpen(false);
  };

  const [newMeas, setNewMeas] = useState<Partial<BodyMeasurement>>({
    date: new Date().toISOString().substring(0, 10),
    weight: 80,
    height: 180,
    bodyFatPercentage: 18,
    muscleMassKg: 62,
    armCm: 38,
    chestCm: 102,
    waistCm: 88,
    hipsCm: 98,
    thighCm: 58,
    notes: '',
  });

  const member = data.members.find((m) => m.id === selectedMemberId);
  const memberMeasurements = data.bodyMeasurements
    .filter((bm) => bm.memberId === selectedMemberId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleOpenCreateModal = () => {
    setEditingMeasId(null);
    const last = memberMeasurements[0];
    setNewMeas({
      date: new Date().toISOString().substring(0, 10),
      weight: last ? last.weight : 80,
      height: last ? last.height : 180,
      bodyFatPercentage: last ? last.bodyFatPercentage : 18,
      muscleMassKg: last ? last.muscleMassKg : 62,
      armCm: last ? last.armCm : 38,
      chestCm: last ? last.chestCm : 102,
      waistCm: last ? last.waistCm : 88,
      hipsCm: last ? last.hipsCm : 98,
      thighCm: last ? last.thighCm : 58,
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (meas: BodyMeasurement) => {
    setEditingMeasId(meas.id);
    setNewMeas({ ...meas });
    setIsModalOpen(true);
  };

  const handleDeleteMeasurement = (measId: string) => {
    if (window.confirm('Bu ölçüm kaydını silmek istediğinize emin misiniz?')) {
      updateData((prev) => ({
        ...prev,
        bodyMeasurements: prev.bodyMeasurements.filter((bm) => bm.id !== measId),
      }));
      showToast('🗑️ Ölçüm kaydı başarıyla silindi.', 'info');
    }
  };

  const handleSaveMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMemberId) {
      showToast('Lütfen önce bir üye seçin.', 'error');
      return;
    }

    if (editingMeasId) {
      // Düzenleme işlemi
      updateData((prev) => ({
        ...prev,
        bodyMeasurements: prev.bodyMeasurements.map((bm) =>
          bm.id === editingMeasId
            ? {
                ...bm,
                date: newMeas.date || new Date().toISOString().substring(0, 10),
                weight: Number(newMeas.weight) || 0,
                height: Number(newMeas.height) || 0,
                bodyFatPercentage: Number(newMeas.bodyFatPercentage) || 0,
                muscleMassKg: Number(newMeas.muscleMassKg) || 0,
                armCm: Number(newMeas.armCm) || 0,
                chestCm: Number(newMeas.chestCm) || 0,
                waistCm: Number(newMeas.waistCm) || 0,
                hipsCm: Number(newMeas.hipsCm) || 0,
                thighCm: Number(newMeas.thighCm) || 0,
                notes: newMeas.notes || '',
              }
            : bm
        ),
      }));

      showToast(`✏️ ${member?.fullName || 'Üye'} için vücut ölçümü güncellendi.`);
    } else {
      // Yeni ekleme
      const measRecord: BodyMeasurement = {
        id: `meas-${Date.now()}`,
        memberId: selectedMemberId,
        date: newMeas.date || new Date().toISOString().substring(0, 10),
        weight: Number(newMeas.weight) || 80,
        height: Number(newMeas.height) || 180,
        bodyFatPercentage: Number(newMeas.bodyFatPercentage) || 18,
        muscleMassKg: Number(newMeas.muscleMassKg) || 62,
        armCm: Number(newMeas.armCm) || 38,
        chestCm: Number(newMeas.chestCm) || 102,
        waistCm: Number(newMeas.waistCm) || 88,
        hipsCm: Number(newMeas.hipsCm) || 98,
        thighCm: Number(newMeas.thighCm) || 58,
        notes: newMeas.notes || 'Periyodik ölçüm eklendi.',
      };

      updateData((prev) => ({
        ...prev,
        bodyMeasurements: [measRecord, ...prev.bodyMeasurements],
      }));

      showToast(`📏 ${member?.fullName || 'Üye'} için vücut ölçümü kaydedildi.`);
    }

    setIsModalOpen(false);
    setEditingMeasId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-400" />
            <span>Vücut Ölçüm & Kompozisyon Gelişim Geçmişi</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Üye bazlı boy, kilo, yağ %, kas kütlesi ve çevre ölçümlerinin zaman içindeki değişimi.
          </p>
        </div>

        <button
          onClick={handleOpenCreateModal}
          className="flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition shadow-lg shadow-emerald-500/20"
        >
          <Plus className="w-4 h-4" />
          <span>Yeni Ölçüm Kaydet</span>
        </button>
      </div>

      {/* Member Selector & Search Filter Bar */}
      <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-emerald-400 shrink-0" />
          <label className="text-xs font-bold text-slate-300 shrink-0">
            Ölçüm İncelenecek Üye:
          </label>
          <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded-full text-emerald-400 border border-slate-700 font-mono">
            {filteredMembers.length} / {data.members.length} Üye
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 max-w-xl w-full">
          {/* Live Search Input & Autocomplete Dropdown */}
          <div ref={searchRef} className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              onFocus={() => setIsSearchOpen(true)}
              placeholder="Öğrenci adı, tel veya branş ile ara..."
              className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-8 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white"
                title="Aramayı Temizle"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Instant Clickable Search Popup */}
            {isSearchOpen && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50 max-h-60 overflow-y-auto divide-y divide-slate-800/80">
                {filteredMembers.length === 0 ? (
                  <div className="p-3 text-center text-xs text-slate-400">
                    Aramanıza uygun üye bulunamadı.
                  </div>
                ) : (
                  filteredMembers.map((m) => {
                    const isSelected = m.id === selectedMemberId;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectMember(m.id);
                        }}
                        onClick={() => handleSelectMember(m.id)}
                        className={`w-full flex items-center justify-between p-2.5 text-left text-xs transition hover:bg-emerald-500/10 ${
                          isSelected ? 'bg-emerald-500/15 font-bold text-white' : 'text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={m.photoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                            alt={m.fullName}
                            className="w-7 h-7 rounded-lg object-cover border border-slate-700 shrink-0"
                          />
                          <div className="truncate">
                            <div className="text-white truncate font-medium">{m.fullName}</div>
                            <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                              <span className="text-emerald-400">{m.branchType}</span>
                              {m.phone && <span>• {m.phone}</span>}
                            </div>
                          </div>
                        </div>

                        {isSelected && (
                          <span className="shrink-0 flex items-center gap-1 text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-md font-mono">
                            <Check className="w-3 h-3" />
                            <span>Seçili</span>
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Filtered Dropdown */}
          <select
            value={selectedMemberId}
            onChange={(e) => handleSelectMember(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 sm:max-w-[240px] w-full shrink-0 cursor-pointer"
          >
            {filteredMembers.length === 0 ? (
              <option value="">Aramaya uygun üye bulunamadı</option>
            ) : (
              filteredMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.branchType})
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {/* Member Measurement Cards */}
      {member && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Member Summary Card */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-4 mb-4">
                <img
                  src={member.photoUrl}
                  alt={member.fullName}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-emerald-500/40 shadow-md"
                />
                <div>
                  <h3 className="font-extrabold text-lg text-white">{member.fullName}</h3>
                  <p className="text-xs font-semibold text-emerald-400">{member.branchType}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Kayıt: {member.joinDate}</p>
                </div>
              </div>

              {memberMeasurements.length > 0 && (
                <div className="space-y-2 bg-slate-800/60 p-4 rounded-2xl border border-slate-800 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Son Ölçüm Tarihi:</span>
                    <span className="font-bold text-white">{memberMeasurements[0].date}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Güncel Kilo:</span>
                    <span className="font-black text-emerald-400">{memberMeasurements[0].weight} kg</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Yağ Oranı:</span>
                    <span className="font-bold text-sky-400">%{memberMeasurements[0].bodyFatPercentage}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Kas Kütlesi:</span>
                    <span className="font-bold text-purple-400">{memberMeasurements[0].muscleMassKg} kg</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Measurement Timeline */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
            <h3 className="font-bold text-base text-white mb-4">Ölçüm Kayıtları ve Değişim Analizi</h3>

            {memberMeasurements.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-12">
                Bu üye için henüz vücut ölçüm kaydı bulunmuyor.
              </p>
            ) : (
              <div className="space-y-4">
                {memberMeasurements.map((meas, idx) => {
                  const prevMeas = memberMeasurements[idx + 1];
                  const weightDiff = prevMeas ? meas.weight - prevMeas.weight : 0;
                  const fatDiff = prevMeas ? meas.bodyFatPercentage - prevMeas.bodyFatPercentage : 0;

                  return (
                    <div
                      key={meas.id}
                      className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-5 shadow-inner"
                    >
                      <div className="flex flex-wrap items-center justify-between pb-3 border-b border-slate-700/50 mb-3 gap-2">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-emerald-400" />
                          <span className="font-bold text-xs text-white">{meas.date} Ölçümü</span>
                        </div>

                        <div className="flex items-center gap-3 ml-auto">
                          {prevMeas && (
                            <div className="flex items-center gap-3 text-xs font-bold mr-1">
                              <span className={weightDiff <= 0 ? 'text-emerald-400' : 'text-amber-400'}>
                                Kilo: {weightDiff > 0 ? `+${weightDiff.toFixed(1)}` : weightDiff.toFixed(1)} kg
                              </span>
                              <span className={fatDiff <= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                                Yağ %: {fatDiff > 0 ? `+${fatDiff.toFixed(1)}` : fatDiff.toFixed(1)}%
                              </span>
                            </div>
                          )}

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(meas)}
                              className="px-2.5 py-1.5 bg-slate-700/80 hover:bg-emerald-500 hover:text-slate-950 text-slate-200 text-xs font-semibold rounded-lg transition flex items-center gap-1"
                              title="Ölçümü Düzenle"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Düzenle</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteMeasurement(meas.id)}
                              className="px-2.5 py-1.5 bg-slate-700/80 hover:bg-rose-500 hover:text-white text-rose-300 text-xs font-semibold rounded-lg transition flex items-center gap-1"
                              title="Ölçümü Sil"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Sil</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-slate-300">
                        <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 block">Kilo / Boy</span>
                          <span className="font-bold text-white">{meas.weight} kg / {meas.height} cm</span>
                        </div>
                        <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 block">Yağ / Kas</span>
                          <span className="font-bold text-white">%{meas.bodyFatPercentage} / {meas.muscleMassKg}kg</span>
                        </div>
                        <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 block">Kol / Göğüs</span>
                          <span className="font-bold text-white">{meas.armCm} cm / {meas.chestCm} cm</span>
                        </div>
                        <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 block">Bel / Kalça / Uyluk</span>
                          <span className="font-bold text-white">{meas.waistCm} / {meas.hipsCm} / {meas.thighCm} cm</span>
                        </div>
                      </div>

                      {meas.notes && (
                        <p className="mt-3 text-[11px] text-slate-400 italic bg-slate-900/40 p-2 rounded-lg">
                          Not: {meas.notes}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add/Edit Measurement Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md p-3 sm:p-4 flex items-start sm:items-center justify-center">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => {
                setIsModalOpen(false);
                setEditingMeasId(null);
              }}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold mb-4 text-white">
              {editingMeasId ? 'Vücut Ölçüm Kaydını Düzenle' : 'Vücut Ölçüm Kaydı Ekle'}
            </h3>

            <form onSubmit={handleSaveMeasurement} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Tarih</label>
                  <input
                    type="date"
                    required
                    value={newMeas.date}
                    onChange={(e) => setNewMeas({ ...newMeas, date: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Kilo (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newMeas.weight}
                    onChange={(e) => setNewMeas({ ...newMeas, weight: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Boy (cm)</label>
                  <input
                    type="number"
                    value={newMeas.height}
                    onChange={(e) => setNewMeas({ ...newMeas, height: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Yağ (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newMeas.bodyFatPercentage}
                    onChange={(e) => setNewMeas({ ...newMeas, bodyFatPercentage: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Kas Kütlesi (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newMeas.muscleMassKg}
                    onChange={(e) => setNewMeas({ ...newMeas, muscleMassKg: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Kol (cm)</label>
                  <input
                    type="number"
                    value={newMeas.armCm}
                    onChange={(e) => setNewMeas({ ...newMeas, armCm: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Göğüs (cm)</label>
                  <input
                    type="number"
                    value={newMeas.chestCm}
                    onChange={(e) => setNewMeas({ ...newMeas, chestCm: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Bel (cm)</label>
                  <input
                    type="number"
                    value={newMeas.waistCm}
                    onChange={(e) => setNewMeas({ ...newMeas, waistCm: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Kalça (cm)</label>
                  <input
                    type="number"
                    value={newMeas.hipsCm}
                    onChange={(e) => setNewMeas({ ...newMeas, hipsCm: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Uyluk / Bacak (cm)</label>
                  <input
                    type="number"
                    value={newMeas.thighCm}
                    onChange={(e) => setNewMeas({ ...newMeas, thighCm: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">Notlar / Açıklama</label>
                <textarea
                  rows={2}
                  value={newMeas.notes || ''}
                  onChange={(e) => setNewMeas({ ...newMeas, notes: e.target.value })}
                  placeholder="Örn: Diyete başlandı, antrenör tavsiyeleri..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingMeasId(null);
                  }}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-semibold hover:bg-slate-700"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl shadow-lg shadow-emerald-500/20"
                >
                  {editingMeasId ? 'Güncelle' : 'Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

