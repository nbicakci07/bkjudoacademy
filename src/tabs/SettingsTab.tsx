import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { hashPassword } from '../utils/security';
import { uploadAndCompressImage } from '../utils/imageCompressor';
import {
  Settings,
  Lock,
  ShieldCheck,
  Video,
  Phone,
  Mail,
  MapPin,
  Save,
  ToggleLeft,
  ToggleRight,
  HardDrive,
  ArrowRight,
  UserCheck,
  KeyRound,
  Building2,
  Plus,
  Edit3,
  Trash2,
  X,
  AlertTriangle,
  Hash,
  CheckCircle2,
  Award,
  Dumbbell,
  Tag,
  Check,
  Eye,
  EyeOff,
  Instagram,
  MessageCircle,
  Upload,
  Bot,
  Key,
  Sparkles,
  ExternalLink,
  Zap,
  Cpu,
  Info,
  BookOpen,
} from 'lucide-react';
import { Branch, AboutModalHighlight } from '../types';
import { AboutUsModal } from '../components/AboutUsModal';

export const DEFAULT_ABOUT_HIGHLIGHTS: AboutModalHighlight[] = [
  {
    id: 'hl-1',
    title: 'Olimpik & Milli Takım Tecrübesi',
    description:
      'Uluslararası madalyalı baş antrenörümüz ve siyah kuşak Sensei kadromuzla doğrudan profesyonel eğitim.',
  },
  {
    id: 'hl-2',
    title: 'IJF Onaylı Olimpik Tatami Zeminler',
    description:
      'Sakatlık riskini minimuma indiren darbe emici, hijyenik ve sertifikalı profesyonel zeminler.',
  },
  {
    id: 'hl-3',
    title: 'Pedagojik & Yaşa Özel Müfredat',
    description:
      '4-7 yaş, 8-14 yaş çocuk ve genç gruplarına özel motor gelişim ve odaklanma programları.',
  },
  {
    id: 'hl-4',
    title: 'Çoklu Şube & Esnek Ders Saatleri',
    description:
      'İstanbul genelindeki seçkin şubelerimizde hafta içi ve hafta sonu esnek seans seçenekleri.',
  },
];

export const SettingsTab: React.FC = () => {
  const { data, updateData, userSession, showToast, setActiveTab } = useApp();

  const [isPreviewAboutModalOpen, setIsPreviewAboutModalOpen] = useState(false);

  const [settingsForm, setSettingsForm] = useState(() => ({
    ...data.settings,
    visitorContent: {
      showHeroStats: true,
      showBranches: true,
      showSchedule: true,
      showInstructors: true,
      showInquiryForm: true,
      showFaq: true,
      heroBadgeText: "İstanbul'un Seçkin Şubelerinde Profesyonel Judo & Savunma Sanatları",
      heroTitle: "Disiplin, Güç ve Zihinsel Odaklanmaya",
      heroHighlightTitle: "BK Judo Academy",
      heroDescription: "Siyah kuşak ulusal ve uluslararası dereceli Sensei kadromuz, olimpik tatami zeminlerimiz, çocuk ve yetişkin gruplarımız ile şubelerimizde hizmetinizdeyiz.",
      heroPrimaryCtaText: "Ücretsiz Tanışma Dersine Kaydol",
      heroSecondaryCtaText: "Haftalık Ders Programını Gör",
      stat1Value: "4",
      stat1Label: "Seçkin Şube",
      stat2Value: "500+",
      stat2Label: "Aktif Lisanslı Sporcu",
      stat3Value: "12+",
      stat3Label: "Siyah Kuşak Sensei",
      stat4Value: "%98",
      stat4Label: "Veli & Sporcu Memnuniyeti",
      branchesSectionTitle: "Seçkin Şubelerimiz",
      branchesSectionSub: "Uluslararası standartlarda antrenman tatamileri, iklimlendirme sistemleri ve uzman antrenör kadrosu",
      scheduleSectionTitle: "Ders Programı",
      scheduleSectionSub: "Şube seçimi yaparak çocuk, genç ve yetişkin Judo gruplarının güncel saatlerini inceleyebilirsiniz.",
      instructorsSectionTitle: "Siyah Kuşak Sensei Kadromuz",
      instructorsSectionSub: "Milli takım tecrübeli ve pedagojik formasyonlu antrenörlerimiz ile güvenli gelişim",
      inquiryTitle: "Ücretsiz Tanışma Dersi Talebi",
      inquirySub: "Formu doldurun, tercih ettiğiniz şubemizin Sensei antrenörü sizi hemen arayıp ders saatinizi planlasın.",
      inquiryBadge: "İlk Antrenmanınız Bizden Hediye!",
      faqs: [
        {
          id: 'faq-1',
          q: 'Judo veya dövüş sanatlarına başlamak için yaş sınırı var mıdır?',
          a: '4 yaşından itibaren çocuk gruplarımız, genç ve yetişkin gruplarımız bulunmaktadır. Yaş sınırı olmaksızın her seviyedeki sporcumuz için özel müfredat ve antrenman düzeni uygulanır.',
        },
        {
          id: 'faq-2',
          q: 'Daha önce hiç spor yapmadım, tanışma dersine katılabilir miyim?',
          a: 'Kesinlikle! İlk antrenmanımız temel oryantasyon ve esneklik üzerine kuruludur. Uzman Sensei kadromuz seviyenize özel ilgilenir.',
        },
      ],
      ...(data.settings.visitorContent || {}),
    },
  }));

  // File Upload & Compression Helper (WebP 100-200 KB)
  const handleImageFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    callback: (uploadedUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('⚠️ Lütfen geçerli bir görsel dosyası seçin (JPG, PNG, WEBP, SVG).', 'error');
      return;
    }

    try {
      showToast('⏳ Görsel WebP formatında optimize ediliyor ve yükleniyor...');
      const res = await uploadAndCompressImage(file, 'site-assets', {
        maxWidth: 1400,
        maxHeight: 1400,
        quality: 0.82,
        maxSizeBytes: 200 * 1024,
      });

      callback(res.url);
      showToast(`🖼️ Görsel optimize edildi (${res.sizeKb} KB) ve /public/uploads/ klasörüne kaydedildi!`);
    } catch (err: any) {
      showToast(`❌ Görsel yükleme hatası: ${err.message}`, 'error');
    } finally {
      if (e.target) e.target.value = '';
    }
  };

  const updateVisitorField = (field: string, value: any) => {
    setSettingsForm((prev) => ({
      ...prev,
      visitorContent: {
        ...(prev.visitorContent || {}),
        [field]: value,
      },
    }));
  };

  const updateAboutModalField = (field: string, value: any) => {
    setSettingsForm((prev) => {
      const curAbout = prev.visitorContent?.aboutModal || {
        badge: 'Olimpik Ruh • Disiplin • Karakter Gelişimi',
        title: 'BK Judo Academy Hakkında',
        subtitle: 'Şampiyonların Yolunda, Güçlü Karakter ve Beden Eğitimi',
        content: prev.visitorContent?.aboutContent || '',
        imageUrl: prev.visitorContent?.aboutImageUrl || '',
        showMissionVision: true,
        showWhyUs: true,
        whyUsTitle: 'Neden BK Judo Academy?',
      };
      const updatedAbout = {
        ...curAbout,
        [field]: value,
      };
      return {
        ...prev,
        visitorContent: {
          ...(prev.visitorContent || {}),
          aboutModal: updatedAbout,
          ...(field === 'title' ? { aboutTitle: value } : {}),
          ...(field === 'content' ? { aboutContent: value } : {}),
          ...(field === 'imageUrl' ? { aboutImageUrl: value } : {}),
        },
      };
    });
  };

  // Self password change state
  const [newSelfPassword, setNewSelfPassword] = useState('');

  // Branch manager passwords form state (for super_admin or editing branch manager passwords)
  const [branchPasswords, setBranchPasswords] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    data.branches.forEach((b) => {
      map[b.id] = b.managerPassword || data.settings.branchAdminPassword || '';
    });
    return map;
  });

  // Dynamic Branch Management States
  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [deleteConfirmBranch, setDeleteConfirmBranch] = useState<Branch | null>(null);
  const [showGeminiApiKey, setShowGeminiApiKey] = useState(false);
  const [showGroqApiKey, setShowGroqApiKey] = useState(false);
  const [showGlobalAiKeys, setShowGlobalAiKeys] = useState(false);

  const [branchForm, setBranchForm] = useState<{
    name: string;
    code: string;
    city: string;
    address: string;
    phone: string;
    managerName: string;
    managerPassword: string;
    imageUrl: string;
    statusBadge: string;
    notes: string;
    aiProvider: 'groq' | 'gemini';
    groqApiKey: string;
    groqModel: string;
    geminiApiKey: string;
  }>({
    name: '',
    code: '',
    city: 'İstanbul',
    address: '',
    phone: '',
    managerName: '',
    managerPassword: '',
    imageUrl: '',
    statusBadge: 'Aktif Dojo',
    notes: '',
    aiProvider: 'groq',
    groqApiKey: '',
    groqModel: 'llama-3.3-70b-versatile',
    geminiApiKey: '',
  });

  const openAddBranchModal = () => {
    setEditingBranch(null);
    setShowGeminiApiKey(false);
    setShowGroqApiKey(false);
    setBranchForm({
      name: '',
      code: `B${data.branches.length + 1}`,
      city: 'İstanbul',
      address: '',
      phone: '',
      managerName: '',
      managerPassword: '',
      imageUrl: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=800&q=80',
      statusBadge: 'Aktif Dojo',
      notes: 'Büyük minder alanı, tatami standartları IJF onaylı.',
      aiProvider: data.settings.aiProvider || 'groq',
      groqApiKey: '',
      groqModel: data.settings.groqModel || 'llama-3.3-70b-versatile',
      geminiApiKey: '',
    });
    setIsBranchModalOpen(true);
  };

  const openEditBranchModal = (branch: Branch) => {
    setEditingBranch(branch);
    setShowGeminiApiKey(false);
    setShowGroqApiKey(false);
    setBranchForm({
      name: branch.name,
      code: branch.code || '',
      city: branch.city || 'İstanbul',
      address: branch.address || '',
      phone: branch.phone || '',
      managerName: branch.managerName || '',
      managerPassword: branch.managerPassword || '',
      imageUrl: branch.imageUrl || '',
      statusBadge: branch.statusBadge || 'Aktif Dojo',
      notes: branch.notes || '',
      aiProvider: branch.aiProvider || data.settings.aiProvider || 'groq',
      groqApiKey: branch.groqApiKey || '',
      groqModel: branch.groqModel || data.settings.groqModel || 'llama-3.3-70b-versatile',
      geminiApiKey: branch.geminiApiKey || '',
    });
    setIsBranchModalOpen(true);
  };

  const handleSaveBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchForm.name.trim()) {
      showToast('⚠️ Lütfen şube adını girin.', 'error');
      return;
    }

    if (editingBranch) {
      // Update existing branch
      updateData((prev) => ({
        ...prev,
        branches: prev.branches.map((b) =>
          b.id === editingBranch.id
            ? {
                ...b,
                name: branchForm.name.trim(),
                code: branchForm.code.trim() || b.code,
                city: branchForm.city.trim() || 'İstanbul',
                address: branchForm.address.trim(),
                phone: branchForm.phone.trim(),
                managerName: branchForm.managerName.trim() || 'Şube Yöneticisi',
                managerPassword: branchForm.managerPassword.trim() || b.managerPassword,
                imageUrl: branchForm.imageUrl.trim(),
                statusBadge: branchForm.statusBadge.trim() || 'Aktif Dojo',
                notes: branchForm.notes.trim(),
                aiProvider: branchForm.aiProvider,
                groqApiKey: branchForm.groqApiKey.trim(),
                groqModel: branchForm.groqModel,
                geminiApiKey: branchForm.geminiApiKey.trim(),
              }
            : b
        ),
      }));

      setBranchPasswords((prev) => ({
        ...prev,
        [editingBranch.id]: branchForm.managerPassword.trim() || prev[editingBranch.id] || '',
      }));

      showToast(`✏️ "${branchForm.name}" şube bilgileri başarıyla güncellendi!`);
    } else {
      // Add new branch
      const newId = `b-${Date.now()}`;
      const newBranch: Branch = {
        id: newId,
        name: branchForm.name.trim(),
        code: branchForm.code.trim() || `B${data.branches.length + 1}`,
        city: branchForm.city.trim() || 'İstanbul',
        address: branchForm.address.trim(),
        phone: branchForm.phone.trim(),
        managerName: branchForm.managerName.trim() || 'Şube Yöneticisi',
        managerPassword: branchForm.managerPassword.trim(),
        activeMembersCount: 0,
        imageUrl: branchForm.imageUrl.trim() || 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=800&q=80',
        statusBadge: branchForm.statusBadge.trim() || 'Aktif Dojo',
        notes: branchForm.notes.trim(),
        aiProvider: branchForm.aiProvider,
        groqApiKey: branchForm.groqApiKey.trim(),
        groqModel: branchForm.groqModel,
        geminiApiKey: branchForm.geminiApiKey.trim(),
      };

      updateData((prev) => ({
        ...prev,
        branches: [...prev.branches, newBranch],
      }));

      setBranchPasswords((prev) => ({
        ...prev,
        [newId]: branchForm.managerPassword.trim(),
      }));

      showToast(`🎉 "${newBranch.name}" başarıyla yeni şube olarak eklendi!`);
    }

    setIsBranchModalOpen(false);
    setEditingBranch(null);
  };

  const handleDeleteBranch = (branchId: string) => {
    const branchToDelete = data.branches.find((b) => b.id === branchId);
    if (!branchToDelete) return;

    if (data.branches.length <= 1) {
      showToast('⚠️ Sistemde en az 1 aktif şube kalmalıdır!', 'error');
      return;
    }

    updateData((prev) => ({
      ...prev,
      branches: prev.branches.filter((b) => b.id !== branchId),
    }));

    showToast(`🗑️ "${branchToDelete.name}" şubesi sistemden kaldırıldı.`, 'info');
    setDeleteConfirmBranch(null);
  };

  // Dynamic Sports Category / Branş Management States
  const sportsCategoriesList = data.sportsCategories || [
    'Judo',
    'Fitness',
    'Pilates',
    'CrossFit',
    'PT (Özel Ders)',
    'Grup Dersi',
    'Yoga & Flex',
  ];
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategory, setEditingCategory] = useState<{ oldName: string; newName: string } | null>(null);

  const handleAddSportsCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) {
      showToast('⚠️ Lütfen bir branş adı girin.', 'error');
      return;
    }
    const trimmed = newCategoryName.trim();
    if (sportsCategoriesList.map((c) => c.toLowerCase()).includes(trimmed.toLowerCase())) {
      showToast('⚠️ Bu spor branşı zaten sistemde mevcut!', 'error');
      return;
    }

    updateData((prev) => ({
      ...prev,
      sportsCategories: [...(prev.sportsCategories || sportsCategoriesList), trimmed],
    }));

    showToast(`🥋 "${trimmed}" spor branşı başarıyla eklendi!`);
    setNewCategoryName('');
  };

  const handleUpdateSportsCategory = (oldName: string, newName: string) => {
    if (!newName.trim()) return;
    const trimmed = newName.trim();

    updateData((prev) => ({
      ...prev,
      sportsCategories: (prev.sportsCategories || sportsCategoriesList).map((c) => (c === oldName ? trimmed : c)),
      members: prev.members.map((m) => (m.branchType === oldName ? { ...m, branchType: trimmed as any } : m)),
      schedule: prev.schedule.map((s) => (s.category === oldName ? { ...s, category: trimmed as any } : s)),
    }));

    showToast(`✏️ Branş adı "${oldName}" -> "${trimmed}" olarak güncellendi!`);
    setEditingCategory(null);
  };

  const handleDeleteSportsCategory = (catName: string) => {
    if (sportsCategoriesList.length <= 1) {
      showToast('⚠️ Sistemde en az 1 aktif spor branşı bulunmalıdır!', 'error');
      return;
    }

    updateData((prev) => ({
      ...prev,
      sportsCategories: (prev.sportsCategories || sportsCategoriesList).filter((c) => c !== catName),
    }));

    showToast(`🗑️ "${catName}" branşı sistemden kaldırıldı.`, 'info');
  };

  const handleSelfPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSelfPassword.trim()) {
      showToast('⚠️ Lütfen yeni bir şifre girin.', 'error');
      return;
    }

    const hashed = await hashPassword(newSelfPassword.trim());

    if (userSession.role === 'super_admin') {
      updateData((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          superAdminPassword: hashed,
        },
      }));
      setSettingsForm((prev) => ({ ...prev, superAdminPassword: hashed }));
      showToast('🔑 Süper Yönetici şifreniz güvenli bir şekilde şifrelenerek güncellendi!');
    } else if (userSession.role === 'branch_admin') {
      const bId = userSession.branchId;
      updateData((prev) => ({
        ...prev,
        branches: prev.branches.map((b) =>
          b.id === bId ? { ...b, managerPassword: hashed } : b
        ),
      }));
      setBranchPasswords((prev) => ({ ...prev, [bId]: hashed }));
      showToast('🏢 Şube Yöneticisi şifreniz güvenli bir şekilde şifrelenerek güncellendi!');
    } else if (userSession.role === 'instructor' && userSession.instructorId) {
      const insId = userSession.instructorId;
      updateData((prev) => ({
        ...prev,
        instructors: prev.instructors.map((ins) =>
          ins.id === insId ? { ...ins, passwordHash: hashed } : ins
        ),
      }));
      showToast('🏋️‍♂️ Eğitmen giriş şifreniz güvenli bir şekilde şifrelenerek güncellendi!');
    }

    setNewSelfPassword('');
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();

    // Update branches with manager passwords
    updateData((prev) => ({
      ...prev,
      settings: settingsForm,
      branches: prev.branches.map((b) => ({
        ...b,
        managerPassword: branchPasswords[b.id] || b.managerPassword || '',
      })),
    }));

    showToast('⚙️ Tüm sistem ayarları ve şube yöneticisi şifreleri kaydedildi.');
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-emerald-400" />
            <span>Sistem Ayarları, Profil & Şifre Yönetimi</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Giriş yapan profil şifresini değiştirebilir. Her şubenin yöneticisi kendisine özel şifreye sahiptir.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-800/80 px-3.5 py-2 rounded-xl border border-slate-700 text-xs shrink-0">
          <UserCheck className="w-4 h-4 text-emerald-400" />
          <span className="font-bold text-white">{userSession.name}</span>
        </div>
      </div>

      {/* 1. PERSONAL PASSWORD CHANGE CARD (ACCESSIBLE TO CURRENT LOGGED-IN ROLE) */}
      <div className="bg-slate-900 border border-emerald-500/40 p-6 rounded-2xl shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-bold text-sm text-white flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-emerald-400" />
            <span>Kişisel Oturum Şifrenizi Değiştirin ({userSession.name})</span>
          </h3>
          <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            {userSession.role === 'super_admin'
              ? '👑 Süper Admin'
              : userSession.role === 'branch_admin'
              ? '🏢 Şube Yöneticisi'
              : '🏋️‍♂️ Eğitmen'}
          </span>
        </div>

        <form onSubmit={handleSelfPasswordChange} className="flex flex-col sm:flex-row items-end gap-3">
          <div className="flex-1 w-full text-xs space-y-1">
            <label className="block font-semibold text-slate-300">Yeni Şifreniz</label>
            <input
              type="password"
              placeholder="Yeni şifrenizi girin..."
              value={newSelfPassword}
              onChange={(e) => setNewSelfPassword(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-mono text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full sm:w-auto px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition shadow-lg shadow-emerald-500/20 shrink-0 flex items-center justify-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>Şifremi Güncelle</span>
          </button>
        </form>
      </div>

      <form onSubmit={handleSaveSettings} className="space-y-6">
        {/* 0. DYNAMIC BRANCH MANAGEMENT (SUPER ADMIN ONLY) */}
        {userSession.role === 'super_admin' && (
          <div className="bg-slate-900 border border-emerald-500/30 p-6 rounded-2xl shadow-xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-emerald-400" />
                  <span>Dinamik Şube Yönetimi ({data.branches.length} Aktif Şube)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Sistemdeki tüm şubelerin adres, telefon, yönetici ve giriş bilgilerini düzenleyin veya yeni şube ekleyin.
                </p>
              </div>

              <button
                type="button"
                onClick={openAddBranchModal}
                className="px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold rounded-xl text-xs transition shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Yeni Şube Ekle</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.branches.map((b) => {
                const branchMembersCount = data.members.filter((m) => m.branchId === b.id).length;
                const branchInstructorsCount = data.instructors.filter((i) => i.branchId === b.id).length;

                return (
                  <div
                    key={b.id}
                    className="bg-slate-800/80 border border-slate-700/80 hover:border-slate-600 rounded-2xl p-4 transition space-y-3 relative group shadow-md"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-white text-sm">{b.name}</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                            {b.code}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-500" />
                          <span>{b.city}</span> {b.address && `• ${b.address}`}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditBranchModal(b)}
                          className="p-1.5 bg-slate-700/80 hover:bg-emerald-500 hover:text-slate-950 text-slate-300 rounded-lg transition"
                          title="Şubeyi Düzenle"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmBranch(b)}
                          disabled={data.branches.length <= 1}
                          className="p-1.5 bg-slate-700/80 hover:bg-rose-500 hover:text-white text-slate-300 rounded-lg transition disabled:opacity-40"
                          title={data.branches.length <= 1 ? 'Sistemde en az 1 şube kalmalıdır' : 'Şubeyi Sil'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] pt-2 border-t border-slate-700/50">
                      <div>
                        <span className="text-slate-400 block">Şube Yöneticisi</span>
                        <span className="font-bold text-slate-200">{b.managerName}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Giriş Şifresi</span>
                        <span className="font-mono text-emerald-400 font-semibold">{b.managerPassword ? '••••••••' : 'Belirlenmedi'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Kayıtlı Üyeler</span>
                        <span className="font-bold text-sky-400">{branchMembersCount} Üye</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Eğitmen Sayısı</span>
                        <span className="font-bold text-purple-400">{branchInstructorsCount} Eğitmen</span>
                      </div>
                      <div className="col-span-2 pt-1.5 border-t border-slate-700/40 flex items-center justify-between text-[11px]">
                        <span className="text-slate-400 flex items-center gap-1">
                          <Bot className="w-3 h-3 text-cyan-400" />
                          <span>AI Motoru:</span>
                        </span>
                        {b.groqApiKey ? (
                          <span className="font-mono text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-md border border-amber-500/30 font-bold text-[10px] flex items-center gap-1">
                            <Zap className="w-3 h-3 text-amber-400" />
                            <span>Groq (Özel Key)</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 bg-slate-800 px-2 py-0.5 rounded text-[10px] flex items-center gap-1 font-mono">
                            <Zap className="w-2.5 h-2.5 text-amber-400" />
                            <span>Groq ({data.settings.groqModel || 'Llama 3.3'})</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {b.phone && (
                      <p className="text-[11px] text-slate-400 flex items-center gap-1 font-mono pt-1">
                        <Phone className="w-3 h-3 text-slate-500" />
                        <span>{b.phone}</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SPOR BRANŞLARI & KATEGORİLER YÖNETİMİ (EKLE, DÜZENLE, SİL) */}
        <div className="bg-slate-900 border border-amber-500/30 p-6 rounded-2xl shadow-xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-400" />
                <span>Spor Branşları & Ders Kategorileri Yönetimi ({sportsCategoriesList.length} Aktif Branş)</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Spor salonunuzda sunulan branşları (Judo, Fitness, Pilates, BJJ, CrossFit vb.) ekleyin, düzenleyin veya silin.
              </p>
            </div>
          </div>

          {/* Yeni Branş Ekleme */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Tag className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSportsCategory(e);
                  }
                }}
                placeholder="Örn: Taekwondo, Kickboks, BJJ, Jimnastik..."
                className="w-full pl-9 pr-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>
            <button
              type="button"
              onClick={(e) => handleAddSportsCategory(e)}
              className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-black rounded-xl text-xs transition shadow-md shadow-amber-500/20 flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Branş Ekle</span>
            </button>
          </div>

          {/* Mevcut Branşlar Listesi */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {sportsCategoriesList.map((catName) => {
              const memberCount = data.members.filter((m) => m.branchType === catName).length;
              const scheduleCount = data.schedule.filter((s) => s.category === catName).length;
              const isEditing = editingCategory?.oldName === catName;

              return (
                <div
                  key={catName}
                  className="bg-slate-800/80 border border-slate-700 hover:border-slate-600 rounded-xl p-3 flex items-center justify-between gap-2 shadow-sm"
                >
                  {isEditing ? (
                    <div className="flex items-center gap-1.5 flex-1">
                      <input
                        type="text"
                        value={editingCategory.newName}
                        onChange={(e) => setEditingCategory({ ...editingCategory, newName: e.target.value })}
                        className="w-full bg-slate-900 border border-amber-500 rounded-lg px-2 py-1 text-xs text-white"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => handleUpdateSportsCategory(catName, editingCategory.newName)}
                        className="p-1.5 bg-emerald-500 text-slate-950 rounded-lg font-bold hover:bg-emerald-400"
                        title="Kaydet"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCategory(null)}
                        className="p-1.5 bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600"
                        title="İptal"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-white truncate">{catName}</span>
                          {catName === 'Judo' && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[10px] font-extrabold">
                              Ana Branş
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400">
                          {memberCount} Kayıtlı Üye • {scheduleCount} Program Dersi
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditingCategory({ oldName: catName, newName: catName })}
                          className="p-1.5 bg-slate-700/60 hover:bg-slate-700 text-slate-300 rounded-lg transition"
                          title="Branşı Düzenle"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSportsCategory(catName)}
                          className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg transition"
                          title="Branşı Sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. BRANCH MANAGERS UNIQUE PASSWORDS MANAGEMENT (SUPER ADMIN OR ALL BRANCHES) */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
          <h3 className="font-bold text-sm text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <Building2 className="w-4 h-4 text-emerald-400" />
            <span>Şube Yöneticileri Özel Giriş Şifreleri (Her Şube Farklı)</span>
          </h3>

          <p className="text-xs text-slate-400">
            Her şube yöneticisi sadece kendi tanımlı şifresiyle oturum açabilir ve sadece kendi şubesine ait üyeleri görebilir.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {data.branches.map((b) => (
              <div key={b.id} className="bg-slate-800/60 p-4 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-xs">{b.name}</span>
                  <span className="text-[10px] text-emerald-400 font-semibold">{b.managerName}</span>
                </div>
                <label className="block text-[11px] text-slate-400">Yönetici Giriş Şifresi</label>
                <input
                  type="text"
                  value={branchPasswords[b.id] || ''}
                  disabled={userSession.role === 'branch_admin' && userSession.branchId !== b.id}
                  onChange={(e) => setBranchPasswords({ ...branchPasswords, [b.id]: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-mono text-xs focus:ring-2 focus:ring-emerald-500 disabled:opacity-50"
                />
              </div>
            ))}
          </div>
        </div>

        {/* 3. SYSTEM SECURITY & AUTH SWITCH */}
        {userSession.role === 'super_admin' && (
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
            <h3 className="font-bold text-sm text-white flex items-center gap-2 border-b border-slate-800 pb-3">
              <Lock className="w-4 h-4 text-emerald-400" />
              <span>Sözleşmeli Genel Şifreler & Güvenlik Kilidi</span>
            </h3>

            <div className="flex items-center justify-between p-4 bg-slate-800/60 rounded-xl border border-slate-800">
              <div>
                <p className="font-bold text-xs text-white">Giriş Kimlik Doğrulaması (Auth) Anahtarı</p>
                <p className="text-[11px] text-slate-400">
                  Kapatıldığında şifre sormadan doğrudan hızlı role geçişine izin verir.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSettingsForm({ ...settingsForm, authEnabled: !settingsForm.authEnabled })}
                className={`p-2 rounded-xl flex items-center gap-2 text-xs font-bold transition ${
                  settingsForm.authEnabled
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                }`}
              >
                {settingsForm.authEnabled ? <ToggleRight className="w-6 h-6" /> : <ToggleLeft className="w-6 h-6" />}
                <span>{settingsForm.authEnabled ? 'Auth Açık' : 'Auth Kapalı'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold mb-1 text-slate-300">Süper Yönetici Genel Şifresi</label>
                <input
                  type="text"
                  value={settingsForm.superAdminPassword}
                  onChange={(e) => setSettingsForm({ ...settingsForm, superAdminPassword: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">Genel Eğitmen Varsayılan Şifresi</label>
                <input
                  type="text"
                  value={settingsForm.instructorPassword}
                  onChange={(e) => setSettingsForm({ ...settingsForm, instructorPassword: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-mono"
                />
              </div>
            </div>
          </div>
        )}

        {/* Operating Modes */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
          <h3 className="font-bold text-sm text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Salon Çalışma Modu</span>
          </h3>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <button
              type="button"
              onClick={() => setSettingsForm({ ...settingsForm, gymMode: 'multi_trainer' })}
              className={`p-4 rounded-2xl border text-left transition ${
                settingsForm.gymMode === 'multi_trainer'
                  ? 'bg-emerald-950/40 border-emerald-500 text-white shadow-md'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
            >
              <h4 className="font-extrabold text-sm mb-1">🏋️‍♂️ Spor Salonu Modu</h4>
              <p className="text-[11px] opacity-80">
                Çoklu eğitmen, 4 farklı şube ve büyük ölçekli üyelik yönetimi.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSettingsForm({ ...settingsForm, gymMode: 'single_pt' })}
              className={`p-4 rounded-2xl border text-left transition ${
                settingsForm.gymMode === 'single_pt'
                  ? 'bg-emerald-950/40 border-emerald-500 text-white shadow-md'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
            >
              <h4 className="font-extrabold text-sm mb-1">🧘‍♀️ Tek Eğitmen Stüdyo Modu</h4>
              <p className="text-[11px] opacity-80">
                Örn: BK Judo Academy PT & Tatami Stüdyo Modu (Butik stüdyo kullanımı).
              </p>
            </button>
          </div>
        </div>

        {/* Global AI API Key & Model Settings */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <Bot className="w-4 h-4 text-amber-400" />
              <span>Yapay Zeka API Anahtarı</span>
            </h3>

            <a
              href="https://console.groq.com/keys"
              target="_blank"
              rel="noreferrer"
              className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1 font-semibold"
            >
              <span>API Anahtarı Al</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-semibold mb-1 text-slate-300">
                API Anahtarı (gsk_...)
              </label>
              <div className="relative">
                <Key className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showGlobalAiKeys ? 'text' : 'password'}
                  placeholder="gsk_... (Boş bırakılırsa sunucu ortam anahtarı kullanılır)"
                  value={settingsForm.groqApiKey || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, groqApiKey: e.target.value })}
                  className="w-full pl-9 pr-10 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-amber-100 font-mono text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowGlobalAiKeys(!showGlobalAiKeys)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition"
                  title={showGlobalAiKeys ? 'Gizle' : 'Göster'}
                >
                  {showGlobalAiKeys ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1 text-slate-300">
                Model Seçimi
              </label>
              <select
                value={settingsForm.groqModel || 'llama-3.3-70b-versatile'}
                onChange={(e) => setSettingsForm({ ...settingsForm, groqModel: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-slate-100 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
              >
                <option value="llama-3.3-70b-versatile">Llama 3.3 70B Versatile (Önerilen)</option>
                <option value="llama-3.1-8b-instant">Llama 3.1 8B Instant (Ultra Hızlı)</option>
                <option value="mixtral-8x7b-32768">Mixtral 8x7B (MoE Mimarisi)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Media & Folder Storage Quick Manager */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-emerald-400" />
              <span>Görsel & Medya Depolama Klasörleri</span>
            </h3>

            <button
              type="button"
              onClick={() => setActiveTab('media')}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition flex items-center gap-1.5 shadow"
            >
              <span>Medya Deposu Yönetimine Git</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-800 space-y-1">
              <p className="font-bold text-white flex items-center gap-1.5">
                <span>📸 Üye Fotoğrafları Klasörü</span>
              </p>
              <p className="text-[11px] text-slate-400 font-mono">/uploads/member-photos/</p>
              <p className="text-[11px] text-slate-400">
                Üyelere ait biyometrik vesikalık fotoğraflar ve kimlik görselleri.
              </p>
            </div>

            <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-800 space-y-1">
              <p className="font-bold text-white flex items-center gap-1.5">
                <span>🖼️ Site Görselleri & Logo Klasörü</span>
              </p>
              <p className="text-[11px] text-slate-400 font-mono">/uploads/site-assets/</p>
              <p className="text-[11px] text-slate-400">
                Arayüz kapak fotoğrafları, şube salon tanıtım görselleri ve kulüp logoları.
              </p>
            </div>
          </div>
        </div>

        {/* Ziyaretçi Sayfası Tüm İçerik, Metin, Görsel & Medya Yönetimi */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-6 text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <Video className="w-4 h-4 text-amber-400" />
              <span>Ziyaretçi Sayfası Metin, Görsel & Medya İçerik Yönetimi</span>
            </h3>
            <span className="px-2.5 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-full text-[10px] font-extrabold">
              🌐 Arayüz Editörü
            </span>
          </div>

          {/* 0. BÖLÜM GÖSTER / GİZLE (YAYIN YÖNETİMİ) */}
          <div className="space-y-4 bg-slate-800/60 p-4.5 rounded-2xl border border-slate-700/80 shadow-inner">
            <div className="flex items-center justify-between border-b border-slate-700/70 pb-3">
              <div>
                <h4 className="font-extrabold text-sm text-white flex items-center gap-2">
                  <Eye className="w-4 h-4 text-emerald-400" />
                  <span>Ziyaretçi Sayfası Bölüm Göster / Gizle (Yayın Yönetimi)</span>
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Aşağıdaki butonları kullanarak ziyaretçilere görünmesini istemediğiniz bölümleri anında yayından kaldırabilir veya tekrar yayına alabilirsiniz.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
              {[
                {
                  key: 'showHeroStats',
                  title: 'Özet İstatistik Sayaçları',
                  desc: 'Hero altındaki 4 sayısal gösterge kartı',
                  icon: Tag,
                },
                {
                  key: 'showBranches',
                  title: 'Şubelerimiz & Lokasyonlar',
                  desc: 'Şube adres ve iletişim kartları bölümü',
                  icon: Building2,
                },
                {
                  key: 'showSchedule',
                  title: 'Haftalık Ders Programı',
                  desc: 'Canlı antrenman ve saat takvimi bölümü',
                  icon: Dumbbell,
                },
                {
                  key: 'showInstructors',
                  title: 'Sensei & Antrenör Kadrosu',
                  desc: 'Antrenör kartları ve fotoğrafları bölümü',
                  icon: Award,
                },
                {
                  key: 'showInquiryForm',
                  title: 'Tanışma Dersi Kayıt Formu',
                  desc: 'Ön kayıt ve talep formu bölümü',
                  icon: Mail,
                },
                {
                  key: 'showFaq',
                  title: 'Sıkça Sorulan Sorular (SSS)',
                  desc: 'Açılır-kapanır soru & cevap listesi',
                  icon: AlertTriangle,
                },
              ].map((sec) => {
                const isVisible = settingsForm.visitorContent?.[sec.key as keyof typeof settingsForm.visitorContent] !== false;
                const SecIcon = sec.icon;

                return (
                  <div
                    key={sec.key}
                    className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between space-y-3 ${
                      isVisible
                        ? 'bg-slate-900/90 border-emerald-500/50 shadow-md shadow-emerald-500/5'
                        : 'bg-slate-950/70 border-slate-800 opacity-75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div
                          className={`p-2 rounded-lg ${
                            isVisible ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-500'
                          }`}
                        >
                          <SecIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-extrabold text-xs text-white">{sec.title}</p>
                          <p className="text-[10px] text-slate-400 leading-tight mt-0.5">{sec.desc}</p>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => updateVisitorField(sec.key, !isVisible)}
                      className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                        isVisible
                          ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40'
                          : 'bg-slate-800 hover:bg-slate-750 text-slate-400 border border-slate-700'
                      }`}
                    >
                      {isVisible ? (
                        <>
                          <Eye className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Yayında (Açık)</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                          <span>Yayından Kaldırıldı (Gizli)</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 1. HERO ARKA PLAN MEDYA MODU & BROWSE FILE UPLOAD */}
          <div className="space-y-4 bg-slate-800/40 p-4 rounded-xl border border-slate-800">
            <label className="block font-bold text-slate-200">
              1. Hero Arka Plan Medya Modu & Görsel/Video Yükleme:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSettingsForm({ ...settingsForm, heroMediaMode: 'video' })}
                className={`p-3.5 rounded-xl border font-bold flex items-center justify-between transition ${
                  (settingsForm.heroMediaMode || 'video') === 'video'
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-750'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Video className="w-4 h-4" />
                  <span>🎬 Background Videosu (YouTube / Link)</span>
                </div>
                {(settingsForm.heroMediaMode || 'video') === 'video' && (
                  <CheckCircle2 className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setSettingsForm({ ...settingsForm, heroMediaMode: 'image' })}
                className={`p-3.5 rounded-xl border font-bold flex items-center justify-between transition ${
                  settingsForm.heroMediaMode === 'image'
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-750'
                }`}
              >
                <div className="flex items-center gap-2">
                  <HardDrive className="w-4 h-4" />
                  <span>🖼️ Tam Ekran Background Görseli</span>
                </div>
                {settingsForm.heroMediaMode === 'image' && (
                  <CheckCircle2 className="w-4 h-4" />
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block font-semibold mb-1 text-slate-300">
                  Tanıtım Videosu Embed URL (YouTube)
                </label>
                <input
                  type="text"
                  placeholder="https://www.youtube.com/embed/..."
                  value={settingsForm.promoVideoUrl || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, promoVideoUrl: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 placeholder-slate-500 focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">
                  Hero Arka Plan Görseli (URL veya Bilgisayardan Yükle)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="https://images.unsplash.com/..."
                    value={settingsForm.heroImageUrl || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, heroImageUrl: e.target.value, heroMediaMode: 'image' })}
                    className="flex-1 bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 placeholder-slate-500 focus:border-amber-500"
                  />
                  <label className="px-3.5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-xl text-xs transition cursor-pointer shrink-0 shadow flex items-center gap-1.5">
                    <HardDrive className="w-4 h-4" />
                    <span>Gözat...</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleImageFileUpload(e, (base64) =>
                          setSettingsForm((prev) => ({ ...prev, heroImageUrl: base64, heroMediaMode: 'image' }))
                        )
                      }
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Visual Thumbnail Preview if image mode */}
            {settingsForm.heroImageUrl && (
              <div className="pt-2 flex items-center gap-3 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                <img
                  src={settingsForm.heroImageUrl}
                  alt="Hero Preview"
                  className="w-20 h-12 object-cover rounded-lg border border-slate-700"
                />
                <div className="text-[11px] text-slate-300">
                  <p className="font-bold text-amber-400">Yüklü Hero Arka Plan Önizlemesi</p>
                  <p className="text-slate-400 truncate max-w-md">{settingsForm.heroImageUrl.substring(0, 60)}...</p>
                </div>
              </div>
            )}
          </div>

          {/* 2. HERO METİNLERİ & ÇAĞRI BUTONLARI */}
          <div className="space-y-4 bg-slate-800/40 p-4 rounded-xl border border-slate-800">
            <label className="block font-bold text-slate-200">
              2. Hero Karşılama Alanı Metinleri & Buton Başlıkları:
            </label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="md:col-span-2">
                <label className="block font-semibold mb-1 text-slate-300">Üst Rozet Metni (Top Badge)</label>
                <input
                  type="text"
                  value={settingsForm.visitorContent?.heroBadgeText || ''}
                  onChange={(e) => updateVisitorField('heroBadgeText', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">Ana Başlık (İlk Satır)</label>
                <input
                  type="text"
                  value={settingsForm.visitorContent?.heroTitle || ''}
                  onChange={(e) => updateVisitorField('heroTitle', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">Vurgulu Renkli İkinci Satır Başlık</label>
                <input
                  type="text"
                  value={settingsForm.visitorContent?.heroHighlightTitle || ''}
                  onChange={(e) => updateVisitorField('heroHighlightTitle', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 text-amber-400 font-bold"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block font-semibold mb-1 text-slate-300">Açıklama Metni (Hero Description)</label>
                <textarea
                  rows={2}
                  value={settingsForm.visitorContent?.heroDescription || ''}
                  onChange={(e) => updateVisitorField('heroDescription', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">Birincil Buton Metni (Sarı Buton)</label>
                <input
                  type="text"
                  value={settingsForm.visitorContent?.heroPrimaryCtaText || ''}
                  onChange={(e) => updateVisitorField('heroPrimaryCtaText', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">İkincil Buton Metni (Koyu Buton)</label>
                <input
                  type="text"
                  value={settingsForm.visitorContent?.heroSecondaryCtaText || ''}
                  onChange={(e) => updateVisitorField('heroSecondaryCtaText', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                />
              </div>
            </div>
          </div>

          {/* 3. ÖZET İSTATİSTİK KARTLARI */}
          <div className="space-y-4 bg-slate-800/40 p-4 rounded-xl border border-slate-800">
            <label className="block font-bold text-slate-200">
              3. Özet İstatistik Sayaçları (Hero Altı):
            </label>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-slate-800 p-2.5 rounded-xl border border-slate-700 space-y-1.5">
                <label className="block font-bold text-amber-400">1. Sayaç Değer / Etiket</label>
                <input
                  type="text"
                  placeholder="Örn: 4"
                  value={settingsForm.visitorContent?.stat1Value || ''}
                  onChange={(e) => updateVisitorField('stat1Value', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-slate-100 font-bold"
                />
                <input
                  type="text"
                  placeholder="Seçkin Şube"
                  value={settingsForm.visitorContent?.stat1Label || ''}
                  onChange={(e) => updateVisitorField('stat1Label', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-slate-300 text-[11px]"
                />
              </div>

              <div className="bg-slate-800 p-2.5 rounded-xl border border-slate-700 space-y-1.5">
                <label className="block font-bold text-amber-400">2. Sayaç Değer / Etiket</label>
                <input
                  type="text"
                  placeholder="Örn: 500+"
                  value={settingsForm.visitorContent?.stat2Value || ''}
                  onChange={(e) => updateVisitorField('stat2Value', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-slate-100 font-bold"
                />
                <input
                  type="text"
                  placeholder="Aktif Lisanslı Sporcu"
                  value={settingsForm.visitorContent?.stat2Label || ''}
                  onChange={(e) => updateVisitorField('stat2Label', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-slate-300 text-[11px]"
                />
              </div>

              <div className="bg-slate-800 p-2.5 rounded-xl border border-slate-700 space-y-1.5">
                <label className="block font-bold text-amber-400">3. Sayaç Değer / Etiket</label>
                <input
                  type="text"
                  placeholder="Örn: 12+"
                  value={settingsForm.visitorContent?.stat3Value || ''}
                  onChange={(e) => updateVisitorField('stat3Value', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-slate-100 font-bold"
                />
                <input
                  type="text"
                  placeholder="Siyah Kuşak Sensei"
                  value={settingsForm.visitorContent?.stat3Label || ''}
                  onChange={(e) => updateVisitorField('stat3Label', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-slate-300 text-[11px]"
                />
              </div>

              <div className="bg-slate-800 p-2.5 rounded-xl border border-slate-700 space-y-1.5">
                <label className="block font-bold text-amber-400">4. Sayaç Değer / Etiket</label>
                <input
                  type="text"
                  placeholder="Örn: %98"
                  value={settingsForm.visitorContent?.stat4Value || ''}
                  onChange={(e) => updateVisitorField('stat4Value', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-slate-100 font-bold"
                />
                <input
                  type="text"
                  placeholder="Veli & Sporcu Memnuniyeti"
                  value={settingsForm.visitorContent?.stat4Label || ''}
                  onChange={(e) => updateVisitorField('stat4Label', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-slate-300 text-[11px]"
                />
              </div>
            </div>
          </div>

          {/* 4. HAKKIMIZDA BÖLÜMÜ DETAYLI YÖNETİMİ */}
          <div className="space-y-6 bg-gradient-to-br from-amber-500/10 via-slate-800/60 to-slate-900/80 p-5 sm:p-6 rounded-2xl border-2 border-amber-500/40 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-500/20 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/30">
                  <Info className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-extrabold text-white text-base flex items-center gap-2">
                    <span>4. "Hakkımızda" Bölümü Detaylı Yönetimi</span>
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Ziyaretçi menüsündeki "Hakkımızda" butonuna tıklandığında açılan pencerenin içeriğini, Misyon/Vizyon ve "Neden Biz" bölümlerinin görünürlüğünü buradan yönetin.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsPreviewAboutModalOpen(true)}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs transition flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 shrink-0 cursor-pointer active:scale-95"
              >
                <Eye className="w-4 h-4" />
                <span>Canlı Önizle</span>
              </button>
            </div>

            {/* GÖRÜNÜRLÜK & GÖSTER/GİZLE YÖNETİM PANELİ (MİSYON-VİZYON VE NEDEN BİZ) */}
            <div className="p-4 bg-slate-900/90 rounded-2xl border border-amber-500/30 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <h5 className="text-xs font-black text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                    
                    <span>Hakkımızda Modalı Bölüm Görünürlük Ayarları (Göster / Gizle)</span>
                  </h5>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Modalda Misyon/Vizyon ve "Neden BK Judo Academy" kutucuklarını tek tek veya birlikte gizleyebilirsiniz.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      updateAboutModalField('showMissionVision', true);
                      updateAboutModalField('showWhyUs', true);
                    }}
                    className="px-2.5 py-1 text-[11px] font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded-lg transition"
                  >
                    Her İkisini Göster
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateAboutModalField('showMissionVision', false);
                      updateAboutModalField('showWhyUs', false);
                    }}
                    className="px-2.5 py-1 text-[11px] font-bold bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 rounded-lg transition"
                  >
                    Her İkisini Gizle
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* 1. Misyon & Vizyon Göster/Gizle Butonu */}
                <div className={`p-3.5 rounded-xl border transition flex items-center justify-between gap-3 ${
                  settingsForm.visitorContent?.aboutModal?.showMissionVision !== false
                    ? 'bg-slate-800/80 border-emerald-500/40'
                    : 'bg-slate-900/60 border-slate-700/60 opacity-80'
                }`}>
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-white">Misyon & Vizyon Kartları</span>
                      {settingsForm.visitorContent?.aboutModal?.showMissionVision !== false ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                          Açık (Gösteriliyor)
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500/20 text-rose-400 border border-rose-500/40">
                          Gizli (Kapatıldı)
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Misyonumuz (Seiryoku Zenyo) ve Vizyonumuz (Jita Kyoei) kartlarını modalda gösterir.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const current = settingsForm.visitorContent?.aboutModal?.showMissionVision !== false;
                      updateAboutModalField('showMissionVision', !current);
                    }}
                    className="p-1 text-slate-300 hover:text-white transition shrink-0 cursor-pointer"
                    title="Misyon & Vizyon Görünürlüğünü Değiştir"
                  >
                    {settingsForm.visitorContent?.aboutModal?.showMissionVision !== false ? (
                      <ToggleRight className="w-8 h-8 text-emerald-400" />
                    ) : (
                      <ToggleLeft className="w-8 h-8 text-slate-500" />
                    )}
                  </button>
                </div>

                {/* 2. Neden BK Judo Academy / Değerler Göster/Gizle Butonu */}
                <div className={`p-3.5 rounded-xl border transition flex items-center justify-between gap-3 ${
                  settingsForm.visitorContent?.aboutModal?.showWhyUs !== false
                    ? 'bg-slate-800/80 border-emerald-500/40'
                    : 'bg-slate-900/60 border-slate-700/60 opacity-80'
                }`}>
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-white">"Neden BK Judo Academy?" Kartları</span>
                      {settingsForm.visitorContent?.aboutModal?.showWhyUs !== false ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                          Açık (Gösteriliyor)
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500/20 text-rose-400 border border-rose-500/40">
                          Gizli (Kapatıldı)
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Neden BK Judo Academy başlığı ve altındaki 4 adet öne çıkan özellik kutusunu gösterir.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const current = settingsForm.visitorContent?.aboutModal?.showWhyUs !== false;
                      updateAboutModalField('showWhyUs', !current);
                    }}
                    className="p-1 text-slate-300 hover:text-white transition shrink-0 cursor-pointer"
                    title="Neden Biz Bölümü Görünürlüğünü Değiştir"
                  >
                    {settingsForm.visitorContent?.aboutModal?.showWhyUs !== false ? (
                      <ToggleRight className="w-8 h-8 text-emerald-400" />
                    ) : (
                      <ToggleLeft className="w-8 h-8 text-slate-500" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Üst Rozet */}
              <div>
                <label className="block font-semibold mb-1 text-slate-300 text-xs">
                  Üst Rozet / Etiket Metni
                </label>
                <input
                  type="text"
                  placeholder="Örn: Olimpik Ruh • Disiplin • Karakter Gelişimi"
                  value={settingsForm.visitorContent?.aboutModal?.badge || ''}
                  onChange={(e) => updateAboutModalField('badge', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 text-xs"
                />
              </div>

              {/* Ana Başlık */}
              <div>
                <label className="block font-semibold mb-1 text-slate-300 text-xs">
                  Ana Başlık *
                </label>
                <input
                  type="text"
                  placeholder="Örn: BK Judo Academy Hakkında"
                  value={settingsForm.visitorContent?.aboutModal?.title ?? settingsForm.visitorContent?.aboutTitle ?? ''}
                  onChange={(e) => updateAboutModalField('title', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-bold text-amber-400 text-xs"
                />
              </div>

              {/* Alt Başlık */}
              <div className="md:col-span-2">
                <label className="block font-semibold mb-1 text-slate-300 text-xs">
                  Alt Başlık / Slogan
                </label>
                <input
                  type="text"
                  placeholder="Örn: Şampiyonların Yolunda, Güçlü Karakter ve Beden Eğitimi"
                  value={settingsForm.visitorContent?.aboutModal?.subtitle || ''}
                  onChange={(e) => updateAboutModalField('subtitle', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 text-xs"
                />
              </div>

              {/* Tanıtım Görseli */}
              <div className="md:col-span-2 space-y-2">
                <label className="block font-semibold text-slate-300 text-xs">
                  Tanıtım / Kulüp Görseli (URL veya Bilgisayardan Yükle)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="https://images.unsplash.com/... veya Base64"
                    value={settingsForm.visitorContent?.aboutModal?.imageUrl ?? settingsForm.visitorContent?.aboutImageUrl ?? ''}
                    onChange={(e) => updateAboutModalField('imageUrl', e.target.value)}
                    className="flex-1 bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 text-xs placeholder-slate-500 focus:border-amber-500"
                  />
                  <label className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-xl text-xs transition cursor-pointer shrink-0 shadow flex items-center gap-1.5">
                    <Upload className="w-4 h-4" />
                    <span>Görsel Yükle</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleImageFileUpload(e, (base64) =>
                          updateAboutModalField('imageUrl', base64)
                        )
                      }
                    />
                  </label>
                </div>

                {/* Visual Preview */}
                {(settingsForm.visitorContent?.aboutModal?.imageUrl || settingsForm.visitorContent?.aboutImageUrl) && (
                  <div className="flex items-center gap-3 bg-slate-900/80 p-2.5 rounded-xl border border-slate-800">
                    <img
                      src={settingsForm.visitorContent?.aboutModal?.imageUrl || settingsForm.visitorContent?.aboutImageUrl}
                      alt="Hakkımızda Görsel Önizleme"
                      className="w-24 h-16 object-cover rounded-lg border border-slate-700 shrink-0 shadow-md"
                    />
                    <div className="text-[11px] text-slate-300 min-w-0">
                      <p className="font-bold text-amber-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Seçili Görsel</span>
                      </p>
                      <p className="text-slate-400 truncate text-[10px] mt-0.5">
                        {settingsForm.visitorContent?.aboutModal?.imageUrl || settingsForm.visitorContent?.aboutImageUrl}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Detaylı İçerik / Hakkımızda Metni */}
              <div className="md:col-span-2 space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block font-semibold text-slate-300 text-xs">
                    Detaylı Hakkımızda Açıklaması & Tarihçemiz (Çok Paragraflı)
                  </label>
                  <span className="text-[10px] text-slate-400">
                    Paragraflar arasına bir boş satır bırakabilirsiniz
                  </span>
                </div>
                <textarea
                  rows={6}
                  placeholder="BK Judo Academy, 2012 yılında Türkiye ve uluslararası arenada başarılar kazanmış milli antrenörlerimiz tarafından kurulmuştur..."
                  value={settingsForm.visitorContent?.aboutModal?.content ?? settingsForm.visitorContent?.aboutContent ?? ''}
                  onChange={(e) => updateAboutModalField('content', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-slate-100 text-xs leading-relaxed focus:border-amber-500 focus:outline-none"
                />
              </div>

              {/* Misyon */}
              <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block font-bold text-amber-400 text-xs">
                    Misyonumuz Alanı
                  </label>
                  {settingsForm.visitorContent?.aboutModal?.showMissionVision === false && (
                    <span className="text-[10px] text-rose-400 font-bold bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/30">
                      Şu an Gizli
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="Başlık (Örn: Misyonumuz (Seiryoku Zenyo))"
                  value={settingsForm.visitorContent?.aboutModal?.missionTitle || ''}
                  onChange={(e) => updateAboutModalField('missionTitle', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-100 font-semibold text-xs"
                />
                <textarea
                  rows={3}
                  placeholder="Misyon açıklaması..."
                  value={settingsForm.visitorContent?.aboutModal?.missionText || ''}
                  onChange={(e) => updateAboutModalField('missionText', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-300 text-xs"
                />
              </div>

              {/* Vizyon */}
              <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block font-bold text-emerald-400 text-xs">
                    Vizyonumuz Alanı
                  </label>
                  {settingsForm.visitorContent?.aboutModal?.showMissionVision === false && (
                    <span className="text-[10px] text-rose-400 font-bold bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/30">
                      Şu an Gizli
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="Başlık (Örn: Vizyonumuz (Jita Kyoei))"
                  value={settingsForm.visitorContent?.aboutModal?.visionTitle || ''}
                  onChange={(e) => updateAboutModalField('visionTitle', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-100 font-semibold text-xs"
                />
                <textarea
                  rows={3}
                  placeholder="Vizyon açıklaması..."
                  value={settingsForm.visitorContent?.aboutModal?.visionText || ''}
                  onChange={(e) => updateAboutModalField('visionText', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-300 text-xs"
                />
              </div>
            </div>

            {/* Öne Çıkan Değerler & Maddeler (Neden BK Judo Academy / Highlights Yönetimi) */}
            {(() => {
              const currentHighlights =
                settingsForm.visitorContent?.aboutModal?.highlights && settingsForm.visitorContent.aboutModal.highlights.length > 0
                  ? settingsForm.visitorContent.aboutModal.highlights
                  : DEFAULT_ABOUT_HIGHLIGHTS;

              return (
                <div className="space-y-4 pt-3 border-t border-slate-800">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <label className="block font-bold text-slate-200 text-xs">
                          "Neden BK Judo Academy?" Kartları & Değerlerimiz ({currentHighlights.length} Madde):
                        </label>
                        {settingsForm.visitorContent?.aboutModal?.showWhyUs === false && (
                          <span className="text-[10px] text-rose-400 font-bold bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/30">
                            Şu an Gizli
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Modalın altındaki 2 sütunlu kutucuklar burada düzenlenir. Her kutucuğun başlık ve açıklamasını dilediğiniz gibi güncelleyebilirsiniz.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          updateAboutModalField('highlights', DEFAULT_ABOUT_HIGHLIGHTS);
                          showToast('✅ Varsayılan 4 madde yüklendi.', 'success');
                        }}
                        className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white font-bold rounded-xl text-xs transition border border-slate-700 cursor-pointer"
                        title="Standart 4 maddeyi yeniden yükler"
                      >
                        Varsayılanları Yükle
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const newItem = {
                            id: `hl-${Date.now()}`,
                            title: 'Yeni İlke / Özellik',
                            description: 'Açıklama metnini buraya yazınız...',
                          };
                          updateAboutModalField('highlights', [...currentHighlights, newItem]);
                        }}
                        className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition flex items-center gap-1.5 shadow cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Yeni Madde Ekle</span>
                      </button>
                    </div>
                  </div>

                  {/* Neden BK Judo Academy Bölüm Başlığı Düzenleme Alanı */}
                  <div className="p-3.5 bg-slate-800/90 rounded-xl border border-slate-700 space-y-1">
                    <label className="block font-semibold text-amber-400 text-xs">
                      Bölüm Ana Başlığı
                    </label>
                    <input
                      type="text"
                      placeholder="Örn: Neden BK Judo Academy?"
                      value={settingsForm.visitorContent?.aboutModal?.whyUsTitle ?? 'Neden BK Judo Academy?'}
                      onChange={(e) => updateAboutModalField('whyUsTitle', e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-100 font-bold text-xs focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  {/* Madde Listesi Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {currentHighlights.map((hlItem, idx) => (
                      <div key={hlItem.id || idx} className="bg-slate-800/90 p-4 rounded-xl border border-slate-700 space-y-3 relative shadow-md">
                        <div className="flex items-center justify-between gap-2 border-b border-slate-700/70 pb-2">
                          <span className="font-extrabold text-amber-400 text-xs flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Kutu #{idx + 1} İçeriği</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const updated = currentHighlights.filter((_, i) => i !== idx);
                              updateAboutModalField('highlights', updated);
                            }}
                            className="p-1 text-rose-400 hover:bg-rose-500/20 rounded-lg transition cursor-pointer"
                            title="Bu Maddeyi Sil"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">
                            Kutu Başlığı
                          </label>
                          <input
                            type="text"
                            placeholder="Madde Başlığı (Örn: Olimpik & Milli Takım Tecrübesi)..."
                            value={hlItem.title}
                            onChange={(e) => {
                              const updated = [...currentHighlights];
                              updated[idx] = { ...updated[idx], title: e.target.value };
                              updateAboutModalField('highlights', updated);
                            }}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold text-xs focus:border-amber-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">
                            Kutu Açıklama Metni
                          </label>
                          <textarea
                            rows={2}
                            placeholder="Madde Açıklaması..."
                            value={hlItem.description}
                            onChange={(e) => {
                              const updated = [...currentHighlights];
                              updated[idx] = { ...updated[idx], description: e.target.value };
                              updateAboutModalField('highlights', updated);
                            }}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-300 text-xs focus:border-amber-500 focus:outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* 5. SAYFA BÖLÜM BAŞLIKLARI */}
          <div className="space-y-4 bg-slate-800/40 p-4 rounded-xl border border-slate-800">
            <label className="block font-bold text-slate-200">
              5. Sayfa Bölüm Başlıkları & Alt Açıklamalar:
            </label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1 text-slate-300">Şubelerimiz Bölüm Başlığı</label>
                <input
                  type="text"
                  value={settingsForm.visitorContent?.branchesSectionTitle || ''}
                  onChange={(e) => updateVisitorField('branchesSectionTitle', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-slate-300">Şubelerimiz Alt Açıklaması</label>
                <input
                  type="text"
                  value={settingsForm.visitorContent?.branchesSectionSub || ''}
                  onChange={(e) => updateVisitorField('branchesSectionSub', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">Ders Programı Bölüm Başlığı</label>
                <input
                  type="text"
                  value={settingsForm.visitorContent?.scheduleSectionTitle || ''}
                  onChange={(e) => updateVisitorField('scheduleSectionTitle', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-slate-300">Ders Programı Alt Açıklaması</label>
                <input
                  type="text"
                  value={settingsForm.visitorContent?.scheduleSectionSub || ''}
                  onChange={(e) => updateVisitorField('scheduleSectionSub', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">Sensei Kadromuz Bölüm Başlığı</label>
                <input
                  type="text"
                  value={settingsForm.visitorContent?.instructorsSectionTitle || ''}
                  onChange={(e) => updateVisitorField('instructorsSectionTitle', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-slate-300">Sensei Kadromuz Alt Açıklaması</label>
                <input
                  type="text"
                  value={settingsForm.visitorContent?.instructorsSectionSub || ''}
                  onChange={(e) => updateVisitorField('instructorsSectionSub', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">İletişim Formu Rozet & Başlığı</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Rozet Metni"
                    value={settingsForm.visitorContent?.inquiryBadge || ''}
                    onChange={(e) => updateVisitorField('inquiryBadge', e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                  />
                  <input
                    type="text"
                    placeholder="Form Başlığı"
                    value={settingsForm.visitorContent?.inquiryTitle || ''}
                    onChange={(e) => updateVisitorField('inquiryTitle', e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1 text-slate-300">İletişim Formu Alt Açıklaması</label>
                <input
                  type="text"
                  value={settingsForm.visitorContent?.inquirySub || ''}
                  onChange={(e) => updateVisitorField('inquirySub', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                />
              </div>
            </div>
          </div>

          {/* 5. SIKÇA SORULAN SORULAR (SSS) YÖNETİMİ */}
          <div className="space-y-4 bg-slate-800/40 p-4 rounded-xl border border-slate-800">
            <div className="flex items-center justify-between">
              <label className="block font-bold text-slate-200">
                5. Sıkça Sorulan Sorular (SSS) Yönetimi:
              </label>
              <button
                type="button"
                onClick={() => {
                  const currentFaqs = settingsForm.visitorContent?.faqs || [];
                  const newFaq = {
                    id: `faq-${Date.now()}`,
                    q: 'Yeni Soru Örneği?',
                    a: 'Buraya detaylı açıklamayı ve cevabı giriniz.',
                  };
                  updateVisitorField('faqs', [...currentFaqs, newFaq]);
                }}
                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition flex items-center gap-1.5 shadow"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Yeni Soru Ekle</span>
              </button>
            </div>

            <div className="space-y-3">
              {(settingsForm.visitorContent?.faqs || []).map((faqItem, idx) => (
                <div key={faqItem.id || idx} className="bg-slate-800 p-3.5 rounded-xl border border-slate-700 space-y-2 relative">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-amber-400 text-[11px]">Soru #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const currentFaqs = settingsForm.visitorContent?.faqs || [];
                        updateVisitorField('faqs', currentFaqs.filter((_, i) => i !== idx));
                      }}
                      className="p-1 text-rose-400 hover:bg-rose-500/20 rounded-lg transition"
                      title="Soruyu Sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div>
                    <input
                      type="text"
                      placeholder="Soru metni..."
                      value={faqItem.q}
                      onChange={(e) => {
                        const currentFaqs = [...(settingsForm.visitorContent?.faqs || [])];
                        currentFaqs[idx] = { ...currentFaqs[idx], q: e.target.value };
                        updateVisitorField('faqs', currentFaqs);
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-100 font-semibold text-xs"
                    />
                  </div>
                  <div>
                    <textarea
                      rows={2}
                      placeholder="Cevap metni..."
                      value={faqItem.a}
                      onChange={(e) => {
                        const currentFaqs = [...(settingsForm.visitorContent?.faqs || [])];
                        currentFaqs[idx] = { ...currentFaqs[idx], a: e.target.value };
                        updateVisitorField('faqs', currentFaqs);
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-300 text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 6. İLETİŞİM & SOSYAL MEDYA BİLGİLERİ */}
          <div className="space-y-3 pt-2">
            <h4 className="font-extrabold text-white text-sm border-b border-slate-800 pb-2 flex items-center gap-2">
              <Phone className="w-4 h-4 text-emerald-400" />
              <span>İletişim & Sosyal Medya Bağlantıları (Sağ Üst Butonlar)</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1 text-slate-300 text-xs flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Merkez İletişim Telefonu</span>
                </label>
                <input
                  type="text"
                  placeholder="+90 212 280 0101"
                  value={settingsForm.phone || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 placeholder-slate-500 focus:border-amber-500 text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300 text-xs flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                  <span>WhatsApp İletişim Hattı Numarası</span>
                </label>
                <input
                  type="text"
                  placeholder="+90 532 000 0000"
                  value={settingsForm.whatsappPhone || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, whatsappPhone: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 placeholder-slate-500 focus:border-amber-500 text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300 text-xs flex items-center gap-1.5">
                  <Instagram className="w-3.5 h-3.5 text-rose-400" />
                  <span>Instagram Hesabı / Linki</span>
                </label>
                <input
                  type="text"
                  placeholder="https://instagram.com/bkjudoacademy"
                  value={settingsForm.instagramUrl || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, instagramUrl: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 placeholder-slate-500 focus:border-amber-500 text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300 text-xs flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-sky-400" />
                  <span>Merkez E-posta Adresi</span>
                </label>
                <input
                  type="email"
                  placeholder="info@bkjudoacademy.com"
                  value={settingsForm.email || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 placeholder-slate-500 focus:border-amber-500 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end">
            <button
              type="submit"
              className="px-8 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold rounded-xl text-xs transition shadow-lg shadow-emerald-500/20 flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>Tüm Ziyaretçi Sayfası İçeriklerini & Ayarları Kaydet</span>
            </button>
          </div>
        </div>
      </form>

      {/* Add / Edit Branch Modal */}
      {isBranchModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md p-3 sm:p-4 flex items-start sm:items-center justify-center">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-lg w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
            <button
              type="button"
              onClick={() => {
                setIsBranchModalOpen(false);
                setEditingBranch(null);
              }}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800 transition z-10"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">
                  {editingBranch ? 'Şube Bilgilerini Düzenle' : 'Yeni Spor Salonu Şubesi Tanımla'}
                </h3>
                <p className="text-xs text-slate-400">
                  {editingBranch
                    ? `${editingBranch.name} için genel ve yetki ayarlarını güncelleyin.`
                    : 'Sisteme yeni bir şube ekleyerek çoklu şube konsoluna dahil edin.'}
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveBranch} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Şube Adı *</label>
                  <input
                    type="text"
                    required
                    placeholder="ör. Kadıköy Premium Club"
                    value={branchForm.name}
                    onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Şube Kodu / Kısaltma</label>
                  <input
                    type="text"
                    placeholder="ör. KDK01"
                    value={branchForm.code}
                    onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-mono uppercase focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Şehir *</label>
                  <input
                    type="text"
                    required
                    placeholder="ör. İstanbul"
                    value={branchForm.city}
                    onChange={(e) => setBranchForm({ ...branchForm, city: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Telefon Numarası</label>
                  <input
                    type="text"
                    placeholder="ör. 0216 333 44 55"
                    value={branchForm.phone}
                    onChange={(e) => setBranchForm({ ...branchForm, phone: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">Şube Açık Adresi</label>
                <textarea
                  rows={2}
                  placeholder="ör. Bağdat Cad. No:142 Kadıköy / İstanbul"
                  value={branchForm.address}
                  onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              {/* Image Upload / URL Input */}
              <div>
                <label className="block font-semibold mb-1 text-slate-300">Şube Fotoğrafı (URL veya Görsel Yükle)</label>
                <div className="flex gap-2 items-center">
                  <input
                    type="text"
                    placeholder="https://... veya bilgisayarınızdan seçin"
                    value={branchForm.imageUrl}
                    onChange={(e) => setBranchForm({ ...branchForm, imageUrl: e.target.value })}
                    className="flex-1 bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  <label className="px-3.5 py-2.5 bg-slate-700 hover:bg-slate-600 active:scale-95 text-slate-200 text-xs font-bold rounded-xl cursor-pointer transition flex items-center gap-1.5 shrink-0 border border-slate-600">
                    <Upload className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Gözat...</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleImageFileUpload(e, (url) => setBranchForm((prev) => ({ ...prev, imageUrl: url })))
                      }
                    />
                  </label>
                </div>
                {branchForm.imageUrl && (
                  <div className="mt-2.5 relative w-full h-28 rounded-xl overflow-hidden border border-slate-700 bg-slate-950">
                    <img src={branchForm.imageUrl} alt="Şube önizleme" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setBranchForm({ ...branchForm, imageUrl: '' })}
                      className="absolute top-2 right-2 p-1.5 bg-slate-900/80 hover:bg-rose-600 text-slate-200 hover:text-white rounded-lg transition"
                      title="Görseli kaldır"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Durum Etiketi (Rozet)</label>
                  <input
                    type="text"
                    placeholder="ör. Aktif Dojo"
                    value={branchForm.statusBadge}
                    onChange={(e) => setBranchForm({ ...branchForm, statusBadge: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Şube Özel Açıklaması / Minder Notu</label>
                  <input
                    type="text"
                    placeholder="ör. Büyük minder alanı, IJF onaylı."
                    value={branchForm.notes}
                    onChange={(e) => setBranchForm({ ...branchForm, notes: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Şube Yöneticisi Adı Soyadı *</label>
                  <input
                    type="text"
                    required
                    placeholder="ör. Ahmet Yılmaz"
                    value={branchForm.managerName}
                    onChange={(e) => setBranchForm({ ...branchForm, managerName: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Yönetici Giriş Şifresi *</label>
                  <input
                    type="password"
                    required
                    placeholder="Güvenli şifre belirleyin..."
                    value={branchForm.managerPassword}
                    onChange={(e) => setBranchForm({ ...branchForm, managerPassword: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Branch Specific AI Engine Section */}
              <div className="pt-3 border-t border-slate-800 bg-slate-950/40 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="font-extrabold text-white text-xs flex items-center gap-1.5">
                    <Bot className="w-4 h-4 text-amber-400" />
                    <span>Şubeye Özel Groq AI Anahtarı & Modeli</span>
                  </label>

                  <span className="text-[10px] text-slate-400 font-medium">
                    (Boş ise sistem genel ayarı geçerlidir)
                  </span>
                </div>

                <div className="space-y-3 bg-amber-950/20 p-3.5 rounded-xl border border-amber-500/20">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-amber-300">Şube Groq API Anahtarı</span>
                    <a
                      href="https://console.groq.com/keys"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] text-amber-400 hover:underline flex items-center gap-1"
                    >
                      <span>Groq Konsolu</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>

                  <div className="relative">
                    <Key className="w-3.5 h-3.5 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showGroqApiKey ? 'text' : 'password'}
                      placeholder="gsk_... (Boşsa sistem Groq anahtarı kullanılır)"
                      value={branchForm.groqApiKey}
                      onChange={(e) => setBranchForm({ ...branchForm, groqApiKey: e.target.value })}
                      className="w-full pl-8 pr-9 py-2 bg-slate-900 border border-amber-500/30 rounded-lg text-amber-100 font-mono text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowGroqApiKey(!showGroqApiKey)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                    >
                      {showGroqApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <p className="text-[10px] text-slate-400">
                    💡 Bu şubedeki akıllı antrenman planlama ve WhatsApp mesaj oluşturma istekleri bu anahtar üzerinden işlenir.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsBranchModalOpen(false);
                    setEditingBranch(null);
                  }}
                  className="px-4 py-2.5 bg-slate-800 text-slate-300 rounded-xl font-semibold hover:bg-slate-700 transition"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold rounded-xl shadow-lg shadow-emerald-500/20 transition flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{editingBranch ? 'Şube Güncelle' : 'Şubeyi Kaydet ve Aç'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Branch Confirmation Modal */}
      {deleteConfirmBranch && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 text-slate-100 shadow-2xl relative space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-rose-500/20 text-rose-400 rounded-xl border border-rose-500/30">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-white">Şubeyi Silmek İstediğinize Emin Mısınız?</h3>
                <p className="text-xs text-rose-300 font-semibold">{deleteConfirmBranch.name}</p>
              </div>
            </div>

            <div className="p-3 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-slate-300 space-y-2">
              <p>
                Bu şube silindiğinde şube listesinden kaldırılacaktır.
              </p>
              {data.members.filter((m) => m.branchId === deleteConfirmBranch.id).length > 0 && (
                <p className="text-amber-400 font-bold">
                  ⚠️ Bu şubede {data.members.filter((m) => m.branchId === deleteConfirmBranch.id).length} kayıtlı üye bulunuyor.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmBranch(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold text-xs transition"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => handleDeleteBranch(deleteConfirmBranch.id)}
                className="px-5 py-2 bg-rose-500 hover:bg-rose-400 text-white font-extrabold rounded-xl shadow-lg shadow-rose-500/20 text-xs transition flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Evet, Şubeyi Sil</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* About Us Live Preview Modal */}
      <AboutUsModal
        isOpen={isPreviewAboutModalOpen}
        onClose={() => setIsPreviewAboutModalOpen(false)}
        aboutData={settingsForm.visitorContent?.aboutModal}
        fallbackTitle={settingsForm.visitorContent?.aboutTitle}
        fallbackContent={settingsForm.visitorContent?.aboutContent}
        fallbackImageUrl={settingsForm.visitorContent?.aboutImageUrl}
        phone={settingsForm.phone}
        whatsappPhone={settingsForm.whatsappPhone}
        onInquiryClick={() => {
          setIsPreviewAboutModalOpen(false);
          showToast('🥋 Tanışma dersi formu önizleme tetiklendi.');
        }}
      />
    </div>
  );
};
