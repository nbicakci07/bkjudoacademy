import React, { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { Instructor, Payment, InstructorAchievement } from '../types';
import { hashPassword } from '../utils/security';
import { uploadAndCompressImage } from '../utils/imageCompressor';
import { calculateCommissionAndNetRevenue, getPaymentCommissionAmount, getPaymentPaidAmount } from '../utils/financials';
import { MedalBadge, getMedalInfo } from '../components/MedalBadge';
import { InstructorDetailModal } from '../components/InstructorDetailModal';
import {
  Dumbbell,
  Plus,
  Phone,
  Mail,
  Award,
  Users,
  Edit2,
  Trash2,
  X,
  Lock,
  CheckCircle2,
  Clock,
  Coins,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Upload,
  Trophy,
  Eye,
  EyeOff,
  Shield,
  Sparkles,
  MapPin,
  StickyNote,
  FileText,
  ShieldAlert,
} from 'lucide-react';

export const InstructorsTab: React.FC = () => {
  const { data, activeBranchId, updateData, showToast, userSession } = useApp();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingInstructor, setEditingInstructor] = useState<Instructor | null>(null);
  const [expandedInstructorId, setExpandedInstructorId] = useState<string | null>(null);

  // Preview Modal for Instructors (Visitor style)
  const [previewInstructor, setPreviewInstructor] = useState<Instructor | null>(null);

  // Quick Admin Note Modal State
  const [noteModalInstructor, setNoteModalInstructor] = useState<Instructor | null>(null);
  const [quickNoteText, setQuickNoteText] = useState('');

  // Form Section Tab in Modal
  const [modalTab, setModalTab] = useState<'general' | 'achievements' | 'security'>('general');

  // Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText: string;
    type: 'danger' | 'primary';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Onayla',
    type: 'primary',
    onConfirm: () => {},
  });

  const [formData, setFormData] = useState<Partial<Instructor>>({
    fullName: '',
    title: 'Kişisel Antrenör & Sensei',
    specialty: 'Judo & Savunma Sanatları',
    danDegree: '3. Dan Siyah Kuşak',
    bio: '',
    phone: '+90 5',
    email: '',
    showPhoneInVisitorView: true,
    showEmailInVisitorView: true,
    branchId: activeBranchId === 'all' ? 'b1' : activeBranchId,
    commissionType: 'percent',
    commissionRate: 15,
    passwordHash: '',
    photoUrl: '',
    adminNotes: '',
    achievements: [],
  });

  // New Achievement input form states
  const [newAchCompetition, setNewAchCompetition] = useState('');
  const [newAchYear, setNewAchYear] = useState(new Date().getFullYear().toString());
  const [newAchRank, setNewAchRank] = useState<string>('1');
  const [newAchCategory, setNewAchCategory] = useState('');
  const [newAchLocation, setNewAchLocation] = useState('');
  const [newAchNotes, setNewAchNotes] = useState('');

  // Instructor Photo Browse & Upload Ref and Handler
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [isPhotoUploading, setIsPhotoUploading] = useState<boolean>(false);

  const handleBrowseInstructorPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('⚠️ Lütfen geçerli bir resim dosyası seçin (JPG, PNG, WEBP).', 'error');
      return;
    }

    setIsPhotoUploading(true);
    try {
      showToast('⏳ Eğitmen fotoğrafı optimize ediliyor...');
      const res = await uploadAndCompressImage(file, 'instructor-photos', {
        maxWidth: 800,
        maxHeight: 800,
        quality: 0.82,
        maxSizeBytes: 150 * 1024,
      });

      setFormData((prev) => ({ ...prev, photoUrl: res.url }));
      showToast(`📸 Eğitmen fotoğrafı optimize edildi (${res.sizeKb} KB) ve kaydedildi!`);
    } catch (err: any) {
      showToast(`❌ Fotoğraf yükleme hatası: ${err.message}`, 'error');
    } finally {
      setIsPhotoUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  const effectiveBranchId =
    userSession.role === 'super_admin'
      ? activeBranchId
      : userSession.branchId || 'all';

  const filteredInstructors = data.instructors.filter(
    (i) => effectiveBranchId === 'all' || i.branchId === effectiveBranchId || i.branchId === 'all'
  );

  const handleOpenAdd = () => {
    setEditingInstructor(null);
    setModalTab('general');
    const targetBranch =
      userSession.role === 'super_admin'
        ? activeBranchId === 'all'
          ? 'all'
          : activeBranchId
        : userSession.branchId;

    setFormData({
      fullName: '',
      title: 'Judo Sensei & Antrenör',
      specialty: 'Olimpik Judo & Savunma Sanatları',
      danDegree: '3. Dan Siyah Kuşak',
      bio: '',
      phone: '+90 5',
      email: '',
      showPhoneInVisitorView: true,
      showEmailInVisitorView: true,
      branchId: targetBranch,
      commissionType: 'percent',
      commissionRate: 15,
      passwordHash: '',
      photoUrl: '',
      adminNotes: '',
      achievements: [],
    });

    // Reset achievement fields
    setNewAchCompetition('');
    setNewAchYear(new Date().getFullYear().toString());
    setNewAchRank('1');
    setNewAchCategory('');
    setNewAchLocation('');
    setNewAchNotes('');

    setIsModalOpen(true);
  };

  const handleOpenEdit = (ins: Instructor) => {
    setEditingInstructor(ins);
    setModalTab('general');
    setFormData({
      commissionType: ins.commissionType || 'percent',
      showPhoneInVisitorView: ins.showPhoneInVisitorView !== false,
      showEmailInVisitorView: ins.showEmailInVisitorView !== false,
      adminNotes: ins.adminNotes || '',
      achievements: ins.achievements ? [...ins.achievements] : [],
      ...ins,
    });

    // Reset achievement fields
    setNewAchCompetition('');
    setNewAchYear(new Date().getFullYear().toString());
    setNewAchRank('1');
    setNewAchCategory('');
    setNewAchLocation('');
    setNewAchNotes('');

    setIsModalOpen(true);
  };

  const handleOpenQuickNote = (ins: Instructor) => {
    setNoteModalInstructor(ins);
    setQuickNoteText(ins.adminNotes || '');
  };

  const handleSaveQuickNote = () => {
    if (!noteModalInstructor) return;
    const trimmed = quickNoteText.trim();
    updateData((prev) => ({
      ...prev,
      instructors: prev.instructors.map((i) =>
        i.id === noteModalInstructor.id ? { ...i, adminNotes: trimmed } : i
      ),
    }));
    showToast(`🔒 ${noteModalInstructor.fullName} için yönetici notu güncellendi.`);
    setNoteModalInstructor(null);
  };

  const handleAddAchievement = () => {
    if (!newAchCompetition.trim()) {
      showToast('Lütfen yarışma veya şampiyona adını girin.', 'error');
      return;
    }

    const item: InstructorAchievement = {
      id: `ach-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      competitionName: newAchCompetition.trim(),
      year: newAchYear.trim() || new Date().getFullYear().toString(),
      rank: newAchRank,
      category: newAchCategory.trim() || undefined,
      location: newAchLocation.trim() || undefined,
      notes: newAchNotes.trim() || undefined,
    };

    setFormData((prev) => ({
      ...prev,
      achievements: [item, ...(prev.achievements || [])],
    }));

    setNewAchCompetition('');
    setNewAchCategory('');
    setNewAchLocation('');
    setNewAchNotes('');
    showToast('🏆 Yarışma başarısı listeye eklendi!');
  };

  const handleRemoveAchievement = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      achievements: (prev.achievements || []).filter((a) => a.id !== id),
    }));
    showToast('Başarı kaydı kaldırıldı.', 'info');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName) {
      showToast('Lütfen eğitmen adını girin.', 'error');
      return;
    }

    let finalHash = formData.passwordHash || '';
    if (finalHash && !finalHash.startsWith('hash_') && finalHash.length < 30) {
      finalHash = await hashPassword(finalHash);
    }

    const finalBranchId =
      userSession.role === 'branch_admin' || userSession.branchId !== 'all'
        ? userSession.branchId
        : formData.branchId || 'b1';

    if (editingInstructor) {
      updateData((prev) => ({
        ...prev,
        instructors: prev.instructors.map((i) =>
          i.id === editingInstructor.id
            ? ({
                ...i,
                ...formData,
                branchId: finalBranchId,
                passwordHash: finalHash || i.passwordHash,
                commissionType: formData.commissionType || 'percent',
                commissionRate: Number(formData.commissionRate) || 0,
                showPhoneInVisitorView: formData.showPhoneInVisitorView !== false,
                showEmailInVisitorView: formData.showEmailInVisitorView !== false,
                adminNotes: formData.adminNotes || '',
                achievements: formData.achievements || [],
              } as Instructor)
            : i
        ),
      }));
      showToast(`✅ ${formData.fullName} bilgileri ve başarıları güncellendi.`);
    } else {
      const newIns: Instructor = {
        id: `ins-${Date.now()}`,
        branchId: finalBranchId,
        fullName: formData.fullName || '',
        title: formData.title || 'Antrenör & Sensei',
        specialty: formData.specialty || 'Judo & Savunma Sanatları',
        danDegree: formData.danDegree || '1. Dan Siyah Kuşak',
        bio: formData.bio || '',
        phone: formData.phone || '',
        email: formData.email || '',
        showPhoneInVisitorView: formData.showPhoneInVisitorView !== false,
        showEmailInVisitorView: formData.showEmailInVisitorView !== false,
        photoUrl: formData.photoUrl || '',
        passwordHash: finalHash,
        commissionType: formData.commissionType || 'percent',
        commissionRate: Number(formData.commissionRate) || 0,
        activeStudentCount: 0,
        adminNotes: formData.adminNotes || '',
        achievements: formData.achievements || [],
      };

      updateData((prev) => ({
        ...prev,
        instructors: [...prev.instructors, newIns],
      }));
      showToast(`🎉 ${newIns.fullName} eğitmen olarak eklendi!`);
    }

    setIsModalOpen(false);
  };

  const handleToggleSinglePaymentCommission = (
    payment: Payment,
    currentIsPaid: boolean
  ) => {
    const nextStatus = currentIsPaid ? 'pending' : 'paid';

    setConfirmModal({
      isOpen: true,
      title: currentIsPaid
        ? 'Komisyon Ödeme Durumunu Değiştir'
        : 'Komisyon Ödemesini Onayla',
      message: currentIsPaid
        ? `"${payment.memberName}" üyesine ait komisyon ödemesini tekrar "Ödeme Bekliyor" durumuna almak istediğinize emin misiniz?`
        : `"${payment.memberName}" üyesine ait ödemenin komisyonunu "Ödendi" olarak onaylamak istediğinize emin misiniz?`,
      confirmText: currentIsPaid ? 'Evet, Bekliyor Yap' : 'Evet, Ödendi Onayla',
      type: 'primary',
      onConfirm: () => {
        const today = new Date().toISOString().substring(0, 10);
        updateData((prev) => ({
          ...prev,
          payments: prev.payments.map((p) =>
            p.id === payment.id
              ? {
                  ...p,
                  instructorCommissionStatus: nextStatus,
                  instructorCommissionPaidDate: nextStatus === 'paid' ? today : undefined,
                }
              : p
          ),
        }));
        showToast(
          nextStatus === 'paid'
            ? `🎉 "${payment.memberName}" ödemesi için komisyon "Ödendi" olarak güncellendi.`
            : `ℹ️ "${payment.memberName}" ödemesi için komisyon "Ödeme Bekliyor" yapıldı.`,
          'success'
        );
      },
    });
  };

  const handlePayAllPendingCommissions = (
    ins: Instructor,
    pendingAmount: number,
    paymentsWithComm: { payment: Payment; commAmount: number; isPaid: boolean }[]
  ) => {
    setConfirmModal({
      isOpen: true,
      title: 'Tüm Bekleyen Komisyonları Öde',
      message: `"${ins.fullName}" isimli eğitmene ait toplam ${pendingAmount.toLocaleString()} ₺ tutarındaki bekleyen tüm komisyon ödemelerini "Ödendi" olarak onaylamak istediğinize emin misiniz?`,
      confirmText: 'Evet, Hepsini Ödendi Yap',
      type: 'primary',
      onConfirm: () => {
        const pendingPaymentIds = new Set(
          paymentsWithComm.filter((item) => !item.isPaid).map((item) => item.payment.id)
        );
        const today = new Date().toISOString().substring(0, 10);

        updateData((prev) => ({
          ...prev,
          payments: prev.payments.map((p) =>
            pendingPaymentIds.has(p.id)
              ? {
                  ...p,
                  instructorCommissionStatus: 'paid',
                  instructorCommissionPaidDate: today,
                }
              : p
          ),
          instructors: prev.instructors.map((i) =>
            i.id === ins.id
              ? {
                  ...i,
                  commissionStatus: 'paid',
                  lastCommissionPaidDate: today,
                }
              : i
          ),
        }));

        showToast(
          `🎉 "${ins.fullName}" için ${pendingAmount.toLocaleString()} ₺ tutarındaki bekleyen komisyonlar "Ödendi" olarak işaretlendi.`,
          'success'
        );
      },
    });
  };

  const handleDeleteInstructorClick = (ins: Instructor) => {
    setConfirmModal({
      isOpen: true,
      title: 'Eğitmeni Sil',
      message: `"${ins.fullName}" isimli eğitmeni sistemden silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`,
      confirmText: 'Evet, Eğitmeni Sil',
      type: 'danger',
      onConfirm: () => {
        updateData((prev) => ({
          ...prev,
          instructors: prev.instructors.filter((i) => i.id !== ins.id),
        }));
        showToast(`🗑️ "${ins.fullName}" eğitmen kaydı silindi.`, 'info');
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 sm:p-5 rounded-2xl shadow-xl min-w-0">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <Dumbbell className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="break-words">Eğitmen Yönetimi, Başarılar ve Yetkiler</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1 break-words">
            Sensei kadrosu, yarışma madalyaları, ziyaretçi görünürlük tercihleri ve hakediş komisyonları.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition shadow-lg shadow-emerald-500/20 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Yeni Eğitmen & Başarı Ekle</span>
        </button>
      </div>

      {/* Instructors Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredInstructors.map((ins) => {
          const branch = data.branches.find((b) => b.id === ins.branchId);
          const studentCount = data.members.filter((m) => m.instructorId === ins.id).length;
          const achievements = ins.achievements || [];

          // Medal breakdown
          const goldCount = achievements.filter((a) => {
            const r = String(a.rank).toLowerCase().trim();
            return r === '1' || r === 'champion' || r.includes('altın') || r.includes('gold') || r.includes('1.');
          }).length;

          const silverCount = achievements.filter((a) => {
            const r = String(a.rank).toLowerCase().trim();
            return r === '2' || r === 'finalist' || r.includes('gümüş') || r.includes('silver') || r.includes('2.');
          }).length;

          const bronzeCount = achievements.filter((a) => {
            const r = String(a.rank).toLowerCase().trim();
            return r === '3' || r === 'semi_finalist' || r.includes('bronz') || r.includes('bronze') || r.includes('3.');
          }).length;

          // Compute payments associated with this instructor
          const insPayments = data.payments.filter((p) => {
            if (p.instructorId === ins.id) return true;
            const member = data.members.find((m) => m.id === p.memberId);
            return member?.instructorId === ins.id;
          });

          let paidCommission = 0;
          let pendingCommission = 0;

          const paymentsWithComm = insPayments.map((p) => {
            const commAmount = getPaymentCommissionAmount(p);

            const isPaid = p.instructorCommissionStatus
              ? p.instructorCommissionStatus === 'paid'
              : ins.commissionStatus === 'paid';

            if (isPaid) {
              paidCommission += commAmount;
            } else {
              pendingCommission += commAmount;
            }

            return {
              payment: p,
              commAmount,
              isPaid,
            };
          });

          const totalEarnedCommission = paidCommission + pendingCommission;

          return (
            <div
              key={ins.id}
              className="bg-slate-900 border border-slate-800 hover:border-amber-500/40 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col justify-between group transition backdrop-blur-sm"
            >
              <div>
                {/* Header with Photo, Dan Degree & Name */}
                <div className="flex items-start gap-3.5 mb-4">
                  <div className="relative shrink-0">
                    <img
                      src={ins.photoUrl || '/logo.png'}
                      alt={ins.fullName}
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-400/50 shadow-md bg-slate-950"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                    {ins.danDegree && (
                      <div className="absolute -bottom-1.5 -right-1 bg-amber-500 text-slate-950 text-[9px] font-black px-1.5 py-0.2 rounded-md shadow border border-slate-900">
                        Dan
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <h3 className="font-extrabold text-base text-white group-hover:text-amber-400 transition truncate">
                        {ins.fullName}
                      </h3>
                    </div>
                    <p className="text-xs font-semibold text-amber-400 truncate">{ins.title}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                      📍 {branch?.name || (ins.branchId === 'all' ? 'Tüm Şubeler' : 'Şube')}
                    </p>
                    {ins.danDegree && (
                      <p className="text-[10px] text-emerald-400 font-bold mt-0.5 flex items-center gap-1">
                        <Shield className="w-3 h-3 text-emerald-400" />
                        <span>{ins.danDegree}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Achievements Medal Quick Badge Box */}
                <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80 mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="text-[11px] font-extrabold text-slate-300">Yarışma Başarıları:</span>
                  </div>
                  {achievements.length > 0 ? (
                    <div className="flex items-center gap-1 text-xs">
                      {goldCount > 0 && (
                        <span className="bg-amber-500/20 text-amber-300 font-extrabold px-1.5 py-0.5 rounded border border-amber-500/30 text-[10px]">
                          🥇 {goldCount}
                        </span>
                      )}
                      {silverCount > 0 && (
                        <span className="bg-slate-300/20 text-slate-200 font-extrabold px-1.5 py-0.5 rounded border border-slate-400/30 text-[10px]">
                          🥈 {silverCount}
                        </span>
                      )}
                      {bronzeCount > 0 && (
                        <span className="bg-orange-600/20 text-orange-400 font-extrabold px-1.5 py-0.5 rounded border border-orange-500/30 text-[10px]">
                          🥉 {bronzeCount}
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400 font-bold ml-0.5">({achievements.length})</span>
                    </div>
                  ) : (
                    <span className="text-[10px] text-slate-500 italic">Başarı eklenmedi</span>
                  )}
                </div>

                {/* Instructor Meta Details */}
                <div className="space-y-2 text-xs text-slate-300 bg-slate-800/60 p-3 rounded-xl border border-slate-800 mb-4">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Uzmanlık:</span>
                    <span className="font-semibold text-white truncate max-w-[140px]">
                      {ins.specialty}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Aktif Öğrenci:</span>
                    <span className="font-bold text-emerald-400">{studentCount} Sporcu</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Komisyon Oranı:</span>
                    <span className="font-bold text-sky-400">
                      {ins.commissionType === 'fixed'
                        ? `${ins.commissionRate.toLocaleString()} ₺ (Sabit)`
                        : `%${ins.commissionRate}`}
                    </span>
                  </div>

                  {/* Ziyaretçi Görünürlük Rozetleri */}
                  <div className="flex items-center justify-between pt-1.5 border-t border-slate-700/60 text-[10px]">
                    <span className="text-slate-400">Ziyaretçi Görünümü:</span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-1.5 py-0.5 rounded font-bold flex items-center gap-0.5 ${
                          ins.showPhoneInVisitorView !== false
                            ? 'bg-emerald-950/50 text-emerald-300 border border-emerald-800/50'
                            : 'bg-slate-900 text-slate-500 border border-slate-800'
                        }`}
                        title={ins.showPhoneInVisitorView !== false ? 'Telefon Ziyaretçilere Açık' : 'Telefon Gizli'}
                      >
                        <Phone className="w-2.5 h-2.5" />
                        <span>{ins.showPhoneInVisitorView !== false ? 'Tel: Açık' : 'Tel: Gizli'}</span>
                      </span>

                      <span
                        className={`px-1.5 py-0.5 rounded font-bold flex items-center gap-0.5 ${
                          ins.showEmailInVisitorView !== false
                            ? 'bg-sky-950/50 text-sky-300 border border-sky-800/50'
                            : 'bg-slate-900 text-slate-500 border border-slate-800'
                        }`}
                        title={ins.showEmailInVisitorView !== false ? 'E-posta Ziyaretçilere Açık' : 'E-posta Gizli'}
                      >
                        <Mail className="w-2.5 h-2.5" />
                        <span>{ins.showEmailInVisitorView !== false ? 'Mail: Açık' : 'Mail: Gizli'}</span>
                      </span>
                    </div>
                  </div>

                  {/* Hak Edilen Toplam Komisyon */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-700/60">
                    <span className="text-slate-400 font-medium flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5 text-amber-400" />
                      Toplam Hakediş:
                    </span>
                    <span className="font-black text-amber-400 text-sm">
                      {totalEarnedCommission.toLocaleString()} ₺
                    </span>
                  </div>

                  {/* Ödenen ve Bekleyen Komisyon Ayrımı */}
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Ödenen Komisyon:</span>
                    <span className="font-bold text-emerald-400">{paidCommission.toLocaleString()} ₺</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Ödeme Bekleyen:</span>
                    <span className={`font-bold ${pendingCommission > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
                      {pendingCommission.toLocaleString()} ₺
                    </span>
                  </div>

                  {/* Bulk Payment Button */}
                  {pendingCommission > 0 && (
                    <div className="pt-2 border-t border-slate-700/60">
                      <button
                        type="button"
                        onClick={() => handlePayAllPendingCommissions(ins, pendingCommission, paymentsWithComm)}
                        className="w-full py-2 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/20 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Tüm Bekleyen Komisyonları Öde ({pendingCommission.toLocaleString()} ₺)</span>
                      </button>
                    </div>
                  )}

                  {pendingCommission === 0 && totalEarnedCommission > 0 && (
                    <div className="pt-2 border-t border-slate-700/60 flex items-center justify-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-950/30 py-1.5 rounded-xl border border-emerald-800/40">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Tüm Komisyonlar Ödendi ✓</span>
                    </div>
                  )}
                </div>

                {/* 🔒 Özel Yönetici Notları (Yalnızca Yönetici Görür) */}
                <div className="mb-4">
                  {ins.adminNotes ? (
                    <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-950/40 via-slate-900 to-slate-950 border border-purple-800/40 text-xs shadow-inner">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-extrabold text-[11px] text-purple-300 flex items-center gap-1.5">
                          <StickyNote className="w-3.5 h-3.5 text-purple-400" />
                          <span>Yönetici Notu</span>
                          <span className="text-[9px] bg-purple-500/20 text-purple-300 px-1.5 py-0.2 rounded font-semibold border border-purple-500/30">
                            🔒 Gizli
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleOpenQuickNote(ins)}
                          className="text-[10px] text-purple-300 hover:text-purple-100 flex items-center gap-1 font-bold cursor-pointer transition hover:underline"
                          title="Yönetici Notunu Düzenle"
                        >
                          <Edit2 className="w-2.5 h-2.5" />
                          <span>Düzenle</span>
                        </button>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed line-clamp-3 italic bg-slate-950/40 p-2 rounded-xl border border-purple-900/30">
                        "{ins.adminNotes}"
                      </p>
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        <StickyNote className="w-3.5 h-3.5 text-slate-500" />
                        <span>Yönetici Notu: <span className="text-slate-500 italic">Girilmedi</span></span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleOpenQuickNote(ins)}
                        className="text-[10px] font-bold text-purple-400 hover:text-purple-300 bg-purple-500/10 hover:bg-purple-500/20 px-2.5 py-1 rounded-lg border border-purple-500/30 transition cursor-pointer flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Not Ekle</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Expanded Individual Payment List Accordion */}
                {paymentsWithComm.length > 0 && (
                  <div className="mb-4">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedInstructorId(
                          expandedInstructorId === ins.id ? null : ins.id
                        )
                      }
                      className="w-full text-left flex items-center justify-between p-2.5 bg-slate-800/80 hover:bg-slate-800 rounded-xl text-xs font-semibold text-slate-200 transition border border-slate-700/60 cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <Coins className="w-3.5 h-3.5 text-sky-400" />
                        <span>Komisyon Detayları ({paymentsWithComm.length} Kayıt)</span>
                      </span>
                      <span className="text-[10px] text-sky-400 font-bold flex items-center gap-0.5">
                        {expandedInstructorId === ins.id ? (
                          <>
                            <span>Gizle</span>
                            <ChevronUp className="w-3 h-3" />
                          </>
                        ) : (
                          <>
                            <span>Göster</span>
                            <ChevronDown className="w-3 h-3" />
                          </>
                        )}
                      </span>
                    </button>

                    {expandedInstructorId === ins.id && (
                      <div className="mt-2 space-y-2 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800 text-xs max-h-56 overflow-y-auto">
                        {paymentsWithComm.map(({ payment: p, commAmount, isPaid }) => (
                          <div
                            key={p.id}
                            className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${
                              isPaid
                                ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-200'
                                : 'bg-slate-900 border-slate-800 text-slate-200'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <p className="font-bold truncate text-white">{p.memberName}</p>
                              <p className="text-[10px] text-slate-400">
                                Tahsil Edilen: {getPaymentPaidAmount(p).toLocaleString()} ₺ (Paket: {p.totalAmount.toLocaleString()} ₺) | Hakediş: <span className="font-bold text-amber-300">{commAmount.toLocaleString()} ₺</span>
                              </p>
                              <p className="text-[10px] text-slate-500">{p.paymentDate || p.dueDate}</p>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleToggleSinglePaymentCommission(p, isPaid)}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition shrink-0 cursor-pointer ${
                                isPaid
                                  ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                                  : 'bg-slate-800 hover:bg-emerald-500 text-slate-300 hover:text-slate-950 border border-slate-700'
                              }`}
                            >
                              {isPaid ? 'Ödendi ✓' : 'Öde'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Action Buttons: Preview Modal, Edit, Delete */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-800 text-xs gap-2">
                {/* Visitor Modal Preview Button */}
                <button
                  type="button"
                  onClick={() => setPreviewInstructor(ins)}
                  className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 hover:text-amber-300 rounded-xl transition border border-amber-500/30 flex items-center gap-1.5 font-bold cursor-pointer text-[11px]"
                  title="Ziyaretçi Sayfasındaki Modalı Önizle"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Profili & Başarıları Gör</span>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleOpenEdit(ins)}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-sky-400 hover:text-sky-300 rounded-lg transition border border-slate-700 cursor-pointer"
                    title="Eğitmeni Düzenle"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteInstructorClick(ins)}
                    className="p-1.5 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white rounded-lg transition border border-rose-500/20 cursor-pointer"
                    title="Eğitmeni Sil"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md p-3 sm:p-4 flex items-start sm:items-center justify-center animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-2xl w-full p-5 sm:p-7 text-slate-100 shadow-2xl relative my-auto max-h-[92vh] flex flex-col overflow-hidden">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-100 rounded-xl hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-4">
              <h3 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                <span>{editingInstructor ? 'Eğitmen ve Başarı Bilgilerini Düzenle' : 'Yeni Eğitmen & Başarı Ekle'}</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Sensei profil detayları, yarışma madalyaları ve ziyaretçi görünürlük ayarları.
              </p>
            </div>

            {/* Modal Internal Section Tabs */}
            <div className="grid grid-cols-3 gap-2 border-b border-slate-800 pb-3 mb-4 w-full">
              <button
                type="button"
                onClick={() => setModalTab('general')}
                className={`py-2 px-2 sm:px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer text-center ${
                  modalTab === 'general'
                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                    : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Bilgiler</span>
              </button>

              <button
                type="button"
                onClick={() => setModalTab('achievements')}
                className={`py-2 px-2 sm:px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer text-center ${
                  modalTab === 'achievements'
                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                    : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Trophy className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Başarılar</span>
                <span className="bg-slate-950/50 px-1.5 py-0.2 rounded-full text-[10px] shrink-0">
                  {formData.achievements?.length || 0}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setModalTab('security')}
                className={`py-2 px-2 sm:px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer text-center ${
                  modalTab === 'security'
                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                    : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">İletişim</span>
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs overflow-y-auto flex-1 pr-1">
              {/* TAB 1: TEMEL BİLGİLER */}
              {modalTab === 'general' && (
                <div className="space-y-3">
                  <div>
                    <label className="block font-semibold mb-1 text-slate-300">Ad Soyad *</label>
                    <input
                      type="text"
                      required
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-semibold"
                      placeholder="Örn: Büşra Katipoğlu"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1 text-slate-300">Unvan</label>
                      <input
                        type="text"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                        placeholder="Örn: Kurucu & Baş Antrenör / Sensei"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold mb-1 text-slate-300">Dan / Kuşak Derecesi</label>
                      <input
                        type="text"
                        value={formData.danDegree || ''}
                        onChange={(e) => setFormData({ ...formData, danDegree: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 text-emerald-400 font-bold"
                        placeholder="Örn: 5. Dan Siyah Kuşak"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1 text-slate-300">Uzmanlık Alanı</label>
                      <input
                        type="text"
                        value={formData.specialty}
                        onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                        placeholder="Örn: Olimpik Judo, Çocuk Judo, BJJ"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold mb-1 text-slate-300">Atandığı Şube / Salon *</label>
                      {userSession.role !== 'super_admin' ? (
                        <div className="w-full bg-slate-800/80 border border-emerald-500/40 rounded-xl p-2.5 text-emerald-300 font-bold text-xs flex items-center justify-between">
                          <span>📍 {data.branches.find((b) => b.id === userSession.branchId)?.name || 'Kayıtlı Şubeniz'}</span>
                          <span className="text-[10px] bg-emerald-500/20 px-2 py-0.5 rounded text-emerald-400 font-medium">Sabit Şube</span>
                        </div>
                      ) : (
                        <select
                          value={formData.branchId || (activeBranchId === 'all' ? 'all' : activeBranchId)}
                          onChange={(e) => setFormData({ ...formData, branchId: e.target.value })}
                          className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-semibold focus:ring-2 focus:ring-amber-500"
                        >
                          <option value="all">🌟 Tüm Şubeler (Tüm Salonlarda Geçerli)</option>
                          {data.branches.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name} ({b.city})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1 text-slate-300">Sensei Biyografisi / Deneyim Özeti</label>
                    <textarea
                      rows={3}
                      value={formData.bio || ''}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 text-xs"
                      placeholder="Milli takım tecrübeleri, antrenörlük lisansları ve sporcu yetiştirme vizyonu..."
                    />
                  </div>

                  {/* Photo Section */}
                  <div className="space-y-1.5 pt-1">
                    <label className="block font-semibold text-slate-300">Eğitmen Fotoğrafı</label>
                    <div className="flex flex-col sm:flex-row items-center gap-3 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                      <div className="w-12 h-12 rounded-2xl bg-slate-800 border-2 border-amber-400/50 overflow-hidden shrink-0 flex items-center justify-center shadow-inner">
                        {formData.photoUrl ? (
                          <img
                            src={formData.photoUrl}
                            alt="Eğitmen Fotoğrafı"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                            }}
                          />
                        ) : (
                          <Users className="w-6 h-6 text-slate-500" />
                        )}
                      </div>

                      <div className="flex-1 w-full">
                        <input
                          type="text"
                          value={formData.photoUrl || ''}
                          onChange={(e) => setFormData({ ...formData, photoUrl: e.target.value })}
                          className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-xs text-slate-100 font-mono"
                          placeholder="Gözat ile yükleyin veya resim URL girin..."
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        disabled={isPhotoUploading}
                        className="w-full sm:w-auto px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5 shrink-0 shadow-md shadow-amber-500/10 cursor-pointer"
                      >
                        <Upload className={`w-3.5 h-3.5 ${isPhotoUploading ? 'animate-bounce' : ''}`} />
                        <span>{isPhotoUploading ? 'Yükleniyor...' : 'Gözat & Yükle'}</span>
                      </button>

                      <input
                        type="file"
                        ref={photoInputRef}
                        onChange={handleBrowseInstructorPhoto}
                        accept="image/*"
                        className="hidden"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: YARIŞMA BAŞARILARI VE DERECELERİ (TABLO ŞEKLİNDE) */}
              {modalTab === 'achievements' && (
                <div className="space-y-4">
                  {/* Yeni Başarı Ekleme Kutusu */}
                  <div className="bg-slate-950/80 border border-amber-500/30 rounded-2xl p-3.5 sm:p-4 space-y-3 shadow-inner">
                    <div className="flex items-center justify-between">
                      <h4 className="font-extrabold text-xs text-amber-400 flex items-center gap-1.5">
                        <Trophy className="w-4 h-4 text-amber-400" />
                        <span>Yeni Yarışma Başarısı / Madalya Ekle</span>
                      </h4>
                      {/* Madalya Canlı Önizleme */}
                      <div className="flex items-center gap-1">
                        <MedalBadge rank={newAchRank} size="sm" showLabel={true} />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="sm:col-span-2">
                        <label className="block font-semibold mb-1 text-slate-300 text-[11px]">
                          Yarışma / Şampiyona Adı *
                        </label>
                        <input
                          type="text"
                          value={newAchCompetition}
                          onChange={(e) => setNewAchCompetition(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-xs text-slate-100 font-semibold"
                          placeholder="Örn: Türkiye Büyükler Judo Şampiyonası"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold mb-1 text-slate-300 text-[11px]">
                          Yılı *
                        </label>
                        <input
                          type="text"
                          value={newAchYear}
                          onChange={(e) => setNewAchYear(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-xs text-slate-100 font-mono font-bold"
                          placeholder="2024"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block font-semibold mb-1 text-slate-300 text-[11px]">
                          Derece (Madalya) *
                        </label>
                        <select
                          value={newAchRank}
                          onChange={(e) => setNewAchRank(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-xs text-amber-300 font-bold focus:ring-2 focus:ring-amber-500"
                        >
                          <option value="1">🥇 1. Sıra (Altın Madalya)</option>
                          <option value="2">🥈 2. Sıra (Gümüş Madalya)</option>
                          <option value="3">🥉 3. Sıra (Bronz Madalya)</option>
                          <option value="champion">🏆 Şampiyonluk / 1.lik</option>
                          <option value="finalist">🥈 Finalist / 2.lik</option>
                          <option value="semi_finalist">🥉 Yarı Finalist / 3.lük</option>
                          <option value="participant">🥋 Katılım / Milli Sporcu</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold mb-1 text-slate-300 text-[11px]">
                          Kategori / Sıklet
                        </label>
                        <input
                          type="text"
                          value={newAchCategory}
                          onChange={(e) => setNewAchCategory(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-xs text-slate-100"
                          placeholder="Örn: -63 kg Büyük Kadınlar"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold mb-1 text-slate-300 text-[11px]">
                          Lokasyon (Şehir/Ülke)
                        </label>
                        <input
                          type="text"
                          value={newAchLocation}
                          onChange={(e) => setNewAchLocation(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-xs text-slate-100"
                          placeholder="Örn: Antalya / Türkiye"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold mb-1 text-slate-300 text-[11px]">
                        Ek Açıklama / Not (Opsiyonel)
                      </label>
                      <input
                        type="text"
                        value={newAchNotes}
                        onChange={(e) => setNewAchNotes(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-xs text-slate-100"
                        placeholder="Örn: En Teknik Sporcu Ödülü, Rekor Derece vb."
                      />
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={handleAddAchievement}
                        className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl text-xs transition flex items-center gap-1.5 shadow-md shadow-amber-500/20 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Başarıyı Tabloya Ekle</span>
                      </button>
                    </div>
                  </div>

                  {/* Eklenen Başarılar Tablosu */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-extrabold text-xs text-slate-200">
                        Kayıtlı Yarışma Başarıları ({formData.achievements?.length || 0})
                      </h4>
                    </div>

                    {!formData.achievements || formData.achievements.length === 0 ? (
                      <div className="p-6 text-center bg-slate-950/60 rounded-xl border border-slate-800 space-y-1">
                        <Award className="w-8 h-8 text-slate-600 mx-auto" />
                        <p className="text-xs text-slate-400">Henüz bir yarışma başarısı eklenmedi.</p>
                        <p className="text-[11px] text-slate-500">Yukarıdaki formu doldurup "Başarıyı Tabloya Ekle" butonuna basınız.</p>
                      </div>
                    ) : (
                      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/80">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-900/90 text-slate-400 text-[10px] font-extrabold uppercase border-b border-slate-800">
                            <tr>
                              <th className="py-2.5 px-3 text-center">Derece</th>
                              <th className="py-2.5 px-3">Yarışma Adı</th>
                              <th className="py-2.5 px-3">Yıl</th>
                              <th className="py-2.5 px-3">Kategori</th>
                              <th className="py-2.5 px-3 text-right">İşlem</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60">
                            {formData.achievements.map((ach) => {
                              const medal = getMedalInfo(ach.rank);
                              return (
                                <tr key={ach.id} className="hover:bg-slate-900/50 transition">
                                  <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                    <div className="flex items-center justify-center gap-1">
                                      <span className="text-base leading-none">{medal.symbol}</span>
                                      <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${medal.badgeBg}`}>
                                        {medal.shortLabel}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-3 font-semibold text-white">
                                    <div>{ach.competitionName}</div>
                                    {ach.location && (
                                      <div className="text-[10px] text-slate-400">{ach.location}</div>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 whitespace-nowrap font-mono font-bold text-slate-300">
                                    {ach.year}
                                  </td>
                                  <td className="py-2.5 px-3 text-emerald-400 text-[11px]">
                                    {ach.category || '-'}
                                  </td>
                                  <td className="py-2.5 px-3 text-right">
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveAchievement(ach.id)}
                                      className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg transition cursor-pointer"
                                      title="Başarıyı Sil"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: İLETİŞİM GÖRÜNÜRLÜĞÜ, ŞİFRE VE KOMİSYON */}
              {modalTab === 'security' && (
                <div className="space-y-4">
                  {/* İLETİŞİM BİLGİLERİ VE GÖRÜNÜRLÜK AYARLARI */}
                  <div className="bg-slate-950/80 border border-slate-800 p-4 rounded-2xl space-y-3">
                    <h4 className="font-extrabold text-xs text-amber-400 flex items-center gap-1.5">
                      <Phone className="w-4 h-4 text-amber-400" />
                      <span>İletişim Bilgileri ve Ziyaretçi Görünürlük Tercihleri</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold mb-1 text-slate-300">Telefon Numarası</label>
                        <input
                          type="text"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-mono"
                          placeholder="+90 532 000 0000"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold mb-1 text-slate-300">E-Posta Adresi</label>
                        <input
                          type="email"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                          placeholder="ornek@bkjudoacademy.com"
                        />
                      </div>
                    </div>

                    {/* Visibility Toggles */}
                    <div className="space-y-2 pt-2 border-t border-slate-800">
                      <label className="flex items-center justify-between p-2.5 bg-slate-900/80 rounded-xl border border-slate-800/80 cursor-pointer hover:border-slate-700 transition">
                        <div className="space-y-0.5">
                          <span className="font-extrabold text-xs text-white block">Ziyaretçi Sayfasında Telefon Numarasını Göster</span>
                          <span className="text-[11px] text-slate-400 block">Ziyaretçiler eğitmene doğrudan telefon veya WhatsApp ile ulaşabilir.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={formData.showPhoneInVisitorView !== false}
                          onChange={(e) => setFormData({ ...formData, showPhoneInVisitorView: e.target.checked })}
                          className="w-5 h-5 rounded bg-slate-950 border-slate-700 text-amber-500 focus:ring-amber-500 cursor-pointer accent-amber-500 shrink-0 ml-3"
                        />
                      </label>

                      <label className="flex items-center justify-between p-2.5 bg-slate-900/80 rounded-xl border border-slate-800/80 cursor-pointer hover:border-slate-700 transition">
                        <div className="space-y-0.5">
                          <span className="font-extrabold text-xs text-white block">Ziyaretçi Sayfasında E-Posta Adresini Göster</span>
                          <span className="text-[11px] text-slate-400 block">Ziyaretçiler eğitmenin e-posta adresine doğrudan mesaj gönderebilir.</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={formData.showEmailInVisitorView !== false}
                          onChange={(e) => setFormData({ ...formData, showEmailInVisitorView: e.target.checked })}
                          className="w-5 h-5 rounded bg-slate-950 border-slate-700 text-amber-500 focus:ring-amber-500 cursor-pointer accent-amber-500 shrink-0 ml-3"
                        />
                      </label>
                    </div>
                  </div>

                  {/* GİRİŞ ŞİFRESİ VE KOMİSYON */}
                  <div className="bg-slate-950/80 border border-slate-800 p-4 rounded-2xl space-y-3">
                    <h4 className="font-extrabold text-xs text-sky-400 flex items-center gap-1.5">
                      <Lock className="w-4 h-4 text-sky-400" />
                      <span>Eğitmen Giriş Şifresi & Hakediş Komisyonu</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold mb-1 text-slate-300">Özel Giriş Şifresi</label>
                        <input
                          type="text"
                          value={formData.passwordHash}
                          onChange={(e) => setFormData({ ...formData, passwordHash: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-mono"
                          placeholder="Eğitmen giriş şifresi..."
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block font-semibold text-slate-300">Komisyon Oranı</label>
                          <div className="flex items-center gap-0.5 bg-slate-900 p-0.5 rounded-lg border border-slate-700">
                            <button
                              type="button"
                              onClick={() => setFormData({ ...formData, commissionType: 'percent' })}
                              className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition ${
                                (formData.commissionType || 'percent') === 'percent'
                                  ? 'bg-emerald-500 text-slate-950 shadow'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              % Yüzde
                            </button>
                            <button
                              type="button"
                              onClick={() => setFormData({ ...formData, commissionType: 'fixed' })}
                              className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition ${
                                formData.commissionType === 'fixed'
                                  ? 'bg-emerald-500 text-slate-950 shadow'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              ₺ Sabit
                            </button>
                          </div>
                        </div>

                        <div className="relative">
                          <input
                            type="number"
                            min={0}
                            value={formData.commissionRate ?? 15}
                            onChange={(e) => setFormData({ ...formData, commissionRate: Number(e.target.value) })}
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-bold pr-10 focus:ring-2 focus:ring-emerald-500"
                          />
                          <span className="absolute right-3 top-2.5 text-slate-400 font-bold text-xs pointer-events-none">
                            {formData.commissionType === 'fixed' ? '₺' : '%'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 🔒 ÖZEL YÖNETİCİ NOTLARI (YÖNETİCİYE ÖZEL) */}
                  <div className="bg-gradient-to-br from-purple-950/50 via-slate-950/90 to-slate-900 border border-purple-800/50 p-4 rounded-2xl space-y-2.5 shadow-lg shadow-purple-950/20">
                    <div className="flex items-center justify-between">
                      <h4 className="font-extrabold text-xs text-purple-300 flex items-center gap-1.5">
                        <StickyNote className="w-4 h-4 text-purple-400" />
                        <span>Özel Yönetici Notları</span>
                      </h4>
                      <span className="text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                        <Shield className="w-3 h-3" />
                        <span>Sadece Yönetici Görür</span>
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Bu alana yazılan notlar <strong className="text-purple-300">yalnızca kulüp yöneticileri ve şube idarecilerine</strong> açıktır. Eğitmenlerin kendi ekranlarında, üye arayüzünde veya ziyaretçi sayfasında asla görünmez.
                    </p>

                    <div>
                      <label className="block font-semibold mb-1 text-slate-300 text-[11px]">
                        Yönetici & İdari Notlar / Performans / Özel Anlaşmalar
                      </label>
                      <textarea
                        rows={3}
                        value={formData.adminNotes || ''}
                        onChange={(e) => setFormData({ ...formData, adminNotes: e.target.value })}
                        className="w-full bg-slate-900 border border-purple-700/60 focus:border-purple-400 rounded-xl p-2.5 text-slate-100 text-xs focus:ring-2 focus:ring-purple-500/30"
                        placeholder="Örn: 2026-2027 dönemi sözleşmesi imzalandı. Milli takım kamp izin günleri Salı-Perşembe. Antrenör vizesi güncel..."
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Form Action Buttons */}
              <div className="flex items-center justify-between gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl shadow-lg shadow-amber-500/20 cursor-pointer"
                >
                  {editingInstructor ? 'Değişiklikleri Kaydet' : 'Eğitmeni Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Admin Note Modal */}
      {noteModalInstructor && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md p-3 sm:p-4 flex items-start sm:items-center justify-center animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-purple-800/50 rounded-3xl max-w-lg w-full p-5 sm:p-6 text-slate-100 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setNoteModalInstructor(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-100 rounded-xl hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 rounded-2xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
                <StickyNote className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                  <span>Yönetici Notu: {noteModalInstructor.fullName}</span>
                </h3>
                <span className="text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded-full font-bold inline-flex items-center gap-1 mt-0.5">
                  <Shield className="w-3 h-3" />
                  <span>Sadece Yönetici Panelinde Görünür (Gizli)</span>
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed mb-3 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
              Bu eğitmen hakkındaki idari notları, performans değerlendirmelerini, sözleşme maddelerini veya hatırlatmaları aşağıya yazabilirsiniz.
            </p>

            <div className="space-y-2 mb-4">
              <label className="block font-semibold text-slate-300 text-xs">
                Özel Yönetici Notu İçeriği:
              </label>
              <textarea
                rows={5}
                value={quickNoteText}
                onChange={(e) => setQuickNoteText(e.target.value)}
                className="w-full bg-slate-950 border border-purple-700/60 focus:border-purple-400 rounded-2xl p-3 text-slate-100 text-xs focus:ring-2 focus:ring-purple-500/30 leading-relaxed placeholder:text-slate-600"
                placeholder="Örn: Kulüp koordinasyon sorumlusu. 2026-2027 sözleşmesi güncel. Maaş/komisyon ödemeleri her ayın 1'inde hesaplanır. Veli memnuniyeti yüksek..."
                autoFocus
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setNoteModalInstructor(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Vazgeç
              </button>

              <div className="flex items-center gap-2">
                {noteModalInstructor.adminNotes && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuickNoteText('');
                    }}
                    className="px-3 py-2 text-rose-400 hover:bg-rose-500/10 rounded-xl text-xs font-medium cursor-pointer transition"
                    title="Notu Temizle"
                  >
                    Notu Temizle
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSaveQuickNote}
                  className="px-5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-purple-600/30 transition cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Notu Kaydet</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal Window */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-slate-950/80 backdrop-blur-md p-3 sm:p-4 flex items-start sm:items-center justify-center">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in duration-150">
            <div className="flex items-center gap-3 mb-4">
              <div
                className={`p-3 rounded-xl ${
                  confirmModal.type === 'danger' ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'
                }`}
              >
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">{confirmModal.title}</h3>
                <p className="text-xs text-slate-400 mt-0.5">Lütfen işlemi onaylayın</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-6 bg-slate-800/80 p-3.5 rounded-xl border border-slate-700/60">
              {confirmModal.message}
            </p>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmModal({ ...confirmModal, isOpen: false })}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmModal.onConfirm();
                  setConfirmModal({ ...confirmModal, isOpen: false });
                }}
                className={`px-5 py-2 font-bold rounded-xl text-xs transition shadow-lg cursor-pointer ${
                  confirmModal.type === 'danger'
                    ? 'bg-rose-500 hover:bg-rose-400 text-white shadow-rose-500/20'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
                }`}
              >
                {confirmModal.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Visitor Style Detail Modal Preview */}
      <InstructorDetailModal
        instructor={previewInstructor}
        branches={data.branches}
        isOpen={Boolean(previewInstructor)}
        onClose={() => setPreviewInstructor(null)}
      />
    </div>
  );
};
