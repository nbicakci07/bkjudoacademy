import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  MessageSquare,
  Sparkles,
  Send,
  Users,
  Search,
  X,
  Zap,
  Calendar,
  AlertTriangle,
  Award,
  CreditCard,
  Activity,
  Clock,
  Plus,
  Edit3,
  Trash2,
  List,
  Check,
  CheckCircle2,
  Copy,
  Filter,
  Bell,
  RefreshCw,
  Building2,
  ChevronRight,
  Share2,
  Layers,
  Play,
  CheckSquare,
  Square,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';

export interface CustomTemplate {
  id: string;
  title: string;
  category: string;
  badge: string;
  badgeColor: string;
  rawText: string; // contains {UYE_ADI} and {BITIS_TARIHI}
}

export interface UpcomingPaymentItem {
  id: string;
  memberId: string;
  memberName: string;
  memberPhone: string;
  branchId: string;
  branchName: string;
  paymentId?: string;
  installmentNo?: number;
  totalInstallments?: number;
  amount: number;
  dueDate: string;
  type: 'installment' | 'membership_renewal';
  daysLeft: number; // <0: overdue, 0: today, >0: upcoming
  status: 'overdue' | 'today' | 'upcoming';
  installmentLabel: string;
}

export interface ConsolidatedMemberReminder {
  memberId: string;
  memberName: string;
  memberPhone: string;
  branchId: string;
  branchName: string;
  totalAmount: number;
  items: UpcomingPaymentItem[];
  highestUrgencyStatus: 'overdue' | 'today' | 'upcoming';
  minDaysLeft: number;
  hasOverdue: boolean;
  hasToday: boolean;
  hasUpcoming: boolean;
  hasRenewal: boolean;
  hasInstallment: boolean;
}

const DEFAULT_TEMPLATES: CustomTemplate[] = [
  {
    id: 'membership_expiry',
    title: '🚨 Üyelik Bitiş & Yenileme Hatırlatması',
    category: 'expiration',
    badge: 'Süre Bitişi',
    badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
    rawText:
      'Sayın {UYE_ADI}, kulüp üyeliğiniz {BITIS_TARIHI} tarihinde sona ermektedir. Antrenmanlarınıza kesintisiz devam etmek ve özel yenileme avantajlarından yararlanmak için lütfen şubenizle iletişime geçiniz. Sağlıklı günler dileriz! 🏋️‍♂️',
  },
  {
    id: 'membership_expiring_soon',
    title: '⚠️ Yaklaşan Üyelik Bitiş Uyarısı & İndirim',
    category: 'expiration',
    badge: 'Yaklaşan Bitiş',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    rawText:
      'Sayın {UYE_ADI}, üyelik bitiş tarihiniz ({BITIS_TARIHI}) yaklaşmaktadır. Bitiş öncesi erken yenilemeye özel avantajlı fiyatlarımızdan yararlanmak için hemen şubenize uğrayabilirsiniz. 💪',
  },
  {
    id: 'payment_overdue',
    title: '💳 Aidat & Ödeme Taksit Hatırlatması',
    category: 'payment',
    badge: 'Gecikmiş Ödeme',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    rawText:
      'Sayın {UYE_ADI}, {BITIS_TARIHI} vadelendirmeli üyelik taksit/aidat ödemeniz bulunmaktadır. Ödemenizi salondaki resepsiyonumuzdan veya EFT/Havale yoluyla kolayca tamamlayabilirsiniz. Teşekkür ederiz!',
  },
  {
    id: 'class_reminder',
    title: '📅 Ders & Randevu Hatırlatması',
    category: 'class',
    badge: 'Ders Saati',
    badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
    rawText:
      'Sayın {UYE_ADI}, {BITIS_TARIHI} tarihinde özel antrenman / grup dersi randevunuz bulunmaktadır. Lütfen katılım durumunuzu teyit ediniz. Keyifli antrenmanlar dileriz! 🧘‍♀️',
  },
  {
    id: 'congratulations',
    title: '🏆 Devamlılık & Başarı Tebriği',
    category: 'congratulations',
    badge: 'Motivasyon',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    rawText:
      'Sayın {UYE_ADI}, spordaki kararlılığınız ve düzenli devamlılığınız için sizi tebrik ederiz! 🎉 {BITIS_TARIHI} tarihine kadar geçerli üyeliğinizle hedeflerinize emin adımlarla ilerliyorsunuz. Şampiyon gibi devam! 🔥',
  },
  {
    id: 'measurement_update',
    title: '📊 Vücut Analizi & Program Güncelleme',
    category: 'health',
    badge: 'Ölçüm & PT',
    badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    rawText:
      'Sayın {UYE_ADI}, {BITIS_TARIHI} tarihi itibarıyla rutin vücut analizi ve performans ölçüm zamanınız gelmiştir. Eğitmeniniz eşliğinde yeni antrenman programınızı hazırlamak üzere şubenize bekliyoruz. 💪',
  },
];

export const WhatsappTab: React.FC = () => {
  const { data, showToast, activeBranchId, userSession, sessionToken } = useApp();

  // Active Sub-Tab: 'upcoming_payments' (Otomatik Ödeme Hatırlatıcıları) vs 'individual' (Bireysel / Şablonlu Mesaj)
  const [activeSubTab, setActiveSubTab] = useState<'upcoming_payments' | 'individual'>('upcoming_payments');

  // --- SUB-TAB 1: INDIVIDUAL / CUSTOM TEMPLATE STATES ---
  const [memberSearchTerm, setMemberSearchTerm] = useState<string>('');
  const [selectedMemberId, setSelectedMemberId] = useState<string>(data.members[0]?.id || '');

  const [templates, setTemplates] = useState<CustomTemplate[]>(() => {
    if (typeof window === 'undefined') return DEFAULT_TEMPLATES;
    try {
      const saved = localStorage.getItem('bk_judo_wa_templates') || localStorage.getItem('lokmanhekim_wa_templates');
      if (saved) return JSON.parse(saved);
    } catch {
      return DEFAULT_TEMPLATES;
    }
    return DEFAULT_TEMPLATES;
  });

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(templates[0]?.id || 'membership_expiry');
  const [targetTone, setTargetTone] = useState<string>('Motive Edici');

  // Modal states for CRUD operations
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingTemplate, setEditingTemplate] = useState<CustomTemplate | null>(null);
  const [modalTitle, setModalTitle] = useState<string>('');
  const [modalBadge, setModalBadge] = useState<string>('Genel');
  const [modalRawText, setModalRawText] = useState<string>('');
  const [isCatalogOpen, setIsCatalogOpen] = useState<boolean>(false);

  const [customMessage, setCustomMessage] = useState<string>('');
  const [isTransforming, setIsTransforming] = useState<boolean>(false);
  const [transformedMessage, setTransformedMessage] = useState<string>('');

  // Save templates to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('bk_judo_wa_templates', JSON.stringify(templates));
      } catch {
        // ignore
      }
    }
  }, [templates]);

  // --- SUB-TAB 2: AUTOMATIC UPCOMING PAYMENT REMINDERS STATES ---
  const [paymentSearchQuery, setPaymentSearchQuery] = useState<string>('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<'all' | 'overdue' | 'today' | 'upcoming'>('all');
  const [categoryTopicFilter, setCategoryTopicFilter] = useState<'all' | 'overdue' | 'today' | 'installment' | 'renewal'>('all');
  const [paymentDaysThreshold, setPaymentDaysThreshold] = useState<number>(30); // days lookahead
  const [globalReminderTone, setGlobalReminderTone] = useState<'gentle' | 'formal' | 'urgent' | 'motivational'>('gentle');

  // Edited draft text per member ID: { [memberId: string]: string }
  const [cardDrafts, setCardDrafts] = useState<{ [key: string]: string }>({});

  // Sent Reminders Log: { [memberId: string]: string (timestamp) }
  const [sentReminders, setSentReminders] = useState<{ [key: string]: string }>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const saved = localStorage.getItem('bk_sent_payment_reminders');
      if (saved) return JSON.parse(saved);
    } catch {
      return {};
    }
    return {};
  });

  // Selected members for bulk actions
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [isAiLoadingMap, setIsAiLoadingMap] = useState<{ [key: string]: boolean }>({});

  // Batch Queue modal state
  const [isBatchQueueModalOpen, setIsBatchQueueModalOpen] = useState<boolean>(false);
  const [batchQueueMembers, setBatchQueueMembers] = useState<ConsolidatedMemberReminder[]>([]);
  const [batchQueueIndex, setBatchQueueIndex] = useState<number>(0);

  // Effective branch filter
  const effectiveBranchId =
    userSession.role === 'super_admin'
      ? activeBranchId
      : userSession.branchId || 'all';

  // Save sent reminders to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('bk_sent_payment_reminders', JSON.stringify(sentReminders));
      } catch {
        // ignore
      }
    }
  }, [sentReminders]);

  // Helper date formatter
  const formatDateStr = (dateStr?: string) => {
    if (!dateStr) return 'yakın bir tarihte';
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        return `${parts[2]}.${parts[1]}.${parts[0]}`;
      }
    } catch {
      // fallback
    }
    return dateStr;
  };

  // --- AUTOMATIC UPCOMING PAYMENTS CALCULATION ---
  const getUpcomingPaymentsList = () => {
    const items: UpcomingPaymentItem[] = [];
    const todayObj = new Date();
    todayObj.setHours(0, 0, 0, 0);

    const gymName = data.settings.gymName || 'BK Judo Academy';

    // 1. Process Installment / Payment records
    data.payments.forEach((p) => {
      // Branch filtering
      if (effectiveBranchId !== 'all' && p.branchId !== effectiveBranchId) return;

      const member = data.members.find((m) => m.id === p.memberId);
      const branch = data.branches.find((b) => b.id === p.branchId);

      const memberPhone = member ? member.phone : '';
      const branchName = branch ? branch.name : gymName;

      if (p.history && p.history.length > 0) {
        p.history.forEach((h) => {
          if (h.status === 'pending' || h.status === 'overdue') {
            const dueDateObj = new Date(h.dueDate);
            dueDateObj.setHours(0, 0, 0, 0);

            const diffTime = dueDateObj.getTime() - todayObj.getTime();
            const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            if (daysLeft <= paymentDaysThreshold) {
              const status: 'overdue' | 'today' | 'upcoming' =
                daysLeft < 0 ? 'overdue' : daysLeft === 0 ? 'today' : 'upcoming';

              items.push({
                id: `pay-${p.id}-${h.id}`,
                memberId: p.memberId,
                memberName: p.memberName,
                memberPhone,
                branchId: p.branchId,
                branchName,
                paymentId: p.id,
                installmentNo: h.installmentNo,
                totalInstallments: p.totalInstallments,
                amount: h.amount,
                dueDate: h.dueDate,
                type: 'installment',
                daysLeft,
                status,
                installmentLabel:
                  p.totalInstallments > 1
                    ? `${h.installmentNo}. Taksit (${p.totalInstallments} Taksitten)`
                    : 'Aylık Üyelik Aidatı',
              });
            }
          }
        });
      } else if (p.status === 'pending' || p.status === 'overdue') {
        const dueDateObj = new Date(p.dueDate);
        dueDateObj.setHours(0, 0, 0, 0);

        const diffTime = dueDateObj.getTime() - todayObj.getTime();
        const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (daysLeft <= paymentDaysThreshold) {
          const status: 'overdue' | 'today' | 'upcoming' =
            daysLeft < 0 ? 'overdue' : daysLeft === 0 ? 'today' : 'upcoming';

          items.push({
            id: `pay-${p.id}`,
            memberId: p.memberId,
            memberName: p.memberName,
            memberPhone,
            branchId: p.branchId,
            branchName,
            paymentId: p.id,
            amount: p.totalAmount,
            dueDate: p.dueDate,
            type: 'installment',
            daysLeft,
            status,
            installmentLabel: 'Üyelik Ödemesi',
          });
        }
      }
    });

    // 2. Process Memberships ending soon
    data.members.forEach((m) => {
      if (effectiveBranchId !== 'all' && m.branchId !== effectiveBranchId) return;
      if (m.membershipStatus === 'frozen') return;

      if (m.membershipEndDate) {
        const endDateObj = new Date(m.membershipEndDate);
        endDateObj.setHours(0, 0, 0, 0);

        const diffTime = endDateObj.getTime() - todayObj.getTime();
        const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (daysLeft <= paymentDaysThreshold && daysLeft >= -30) {
          // Check if already captured via installment
          const alreadyInInstallments = items.some((i) => i.memberId === m.id && i.dueDate === m.membershipEndDate);
          if (!alreadyInInstallments) {
            const branch = data.branches.find((b) => b.id === m.branchId);
            const status: 'overdue' | 'today' | 'upcoming' =
              daysLeft < 0 ? 'overdue' : daysLeft === 0 ? 'today' : 'upcoming';

            items.push({
              id: `member-renew-${m.id}`,
              memberId: m.id,
              memberName: m.fullName,
              memberPhone: m.phone,
              branchId: m.branchId,
              branchName: branch ? branch.name : gymName,
              amount: m.membershipFee || 1500,
              dueDate: m.membershipEndDate,
              type: 'membership_renewal',
              daysLeft,
              status,
              installmentLabel: 'Üyelik Yenileme & Aidat',
            });
          }
        }
      }
    });

    // Sort by urgency (overdue first, then today, then upcoming)
    return items.sort((a, b) => a.daysLeft - b.daysLeft);
  };
  const upcomingPaymentsList = getUpcomingPaymentsList();

  // Group upcoming payments by member (Consolidated Member View)
  const getConsolidatedReminders = () => {
    const map = new Map<string, ConsolidatedMemberReminder>();

    upcomingPaymentsList.forEach((item) => {
      if (!map.has(item.memberId)) {
        map.set(item.memberId, {
          memberId: item.memberId,
          memberName: item.memberName,
          memberPhone: item.memberPhone,
          branchId: item.branchId,
          branchName: item.branchName,
          totalAmount: 0,
          items: [],
          highestUrgencyStatus: item.status,
          minDaysLeft: item.daysLeft,
          hasOverdue: false,
          hasToday: false,
          hasUpcoming: false,
          hasRenewal: false,
          hasInstallment: false,
        });
      }

      const group = map.get(item.memberId)!;
      group.items.push(item);
      group.totalAmount += item.amount;

      if (item.daysLeft < group.minDaysLeft) {
        group.minDaysLeft = item.daysLeft;
      }

      if (item.status === 'overdue') {
        group.hasOverdue = true;
        group.highestUrgencyStatus = 'overdue';
      } else if (item.status === 'today' && group.highestUrgencyStatus !== 'overdue') {
        group.hasToday = true;
        group.highestUrgencyStatus = 'today';
      } else {
        group.hasUpcoming = true;
      }

      if (item.type === 'membership_renewal') {
        group.hasRenewal = true;
      } else {
        group.hasInstallment = true;
      }
    });

    return Array.from(map.values()).sort((a, b) => a.minDaysLeft - b.minDaysLeft);
  };
  const consolidatedReminders = getConsolidatedReminders();

  // Filtered consolidated member reminders
  const getFilteredConsolidatedReminders = () => {
    return consolidatedReminders.filter((rem) => {
      // Category / Topic filter
      if (categoryTopicFilter === 'overdue' && !rem.hasOverdue) return false;
      if (categoryTopicFilter === 'today' && !rem.hasToday) return false;
      if (categoryTopicFilter === 'installment' && !rem.hasInstallment) return false;
      if (categoryTopicFilter === 'renewal' && !rem.hasRenewal) return false;

      // Status filter
      if (paymentStatusFilter === 'overdue' && !rem.hasOverdue) return false;
      if (paymentStatusFilter === 'today' && !rem.hasToday) return false;
      if (paymentStatusFilter === 'upcoming' && rem.highestUrgencyStatus !== 'upcoming') return false;

      // Search query
      if (paymentSearchQuery.trim()) {
        const q = paymentSearchQuery.trim().toLowerCase();
        const matchesName = rem.memberName.toLowerCase().includes(q);
        const matchesPhone = rem.memberPhone.toLowerCase().includes(q);
        const matchesBranch = rem.branchName.toLowerCase().includes(q);
        return matchesName || matchesPhone || matchesBranch;
      }

      return true;
    });
  };
  const filteredConsolidatedReminders = getFilteredConsolidatedReminders();

  // Topic category statistics
  const getCategoryStats = () => {
    const overdueList = consolidatedReminders.filter((r) => r.hasOverdue);
    const todayList = consolidatedReminders.filter((r) => r.hasToday);
    const installmentList = consolidatedReminders.filter((r) => r.hasInstallment);
    const renewalList = consolidatedReminders.filter((r) => r.hasRenewal);

    return {
      overdueCount: overdueList.length,
      overdueAmount: overdueList.reduce((sum, r) => sum + r.totalAmount, 0),
      todayCount: todayList.length,
      todayAmount: todayList.reduce((sum, r) => sum + r.totalAmount, 0),
      installmentCount: installmentList.length,
      installmentAmount: installmentList.reduce((sum, r) => sum + r.totalAmount, 0),
      renewalCount: renewalList.length,
      renewalAmount: renewalList.reduce((sum, r) => sum + r.totalAmount, 0),
      totalMemberCount: consolidatedReminders.length,
      totalAmount: consolidatedReminders.reduce((sum, r) => sum + r.totalAmount, 0),
    };
  };
  const categoryStats = getCategoryStats();

  // Consolidated draft generator helper
  const generateConsolidatedDraftText = (
    rem: ConsolidatedMemberReminder,
    tone: 'gentle' | 'formal' | 'urgent' | 'motivational'
  ): string => {
    const gymName = data.settings.gymName || 'BK Judo Academy';
    const memberName = rem.memberName;
    const totalStr = `${rem.totalAmount.toLocaleString('tr-TR')} ₺`;

    const itemSummaries = rem.items
      .map((i) => {
        const dateStr = formatDateStr(i.dueDate);
        const amtStr = `${i.amount.toLocaleString('tr-TR')} ₺`;
        return `${dateStr} vadeli ${amtStr} (${i.installmentLabel})`;
      })
      .join(', ');

    if (rem.hasOverdue || tone === 'urgent') {
      return `Sayın ${memberName}, ${gymName} kulübünüze ait ödeme kayıtlarınızın (${itemSummaries}) son ödeme günü geçmiştir. Üyelik haklarınızın kesintiye uğramaması için toplam ${totalStr} tutarındaki ödemenizi resepsiyondan veya Havale/EFT ile tamamlamanızı rica ederiz. Teşekkür ederiz!`;
    }

    if (tone === 'formal') {
      return `Sayın ${memberName}, ${gymName} kayıtlarımızda toplam ${totalStr} tutarındaki ödeme detaylarınız (${itemSummaries}) görünmektedir. Ödemenizi kulüp resepsiyonumuzdan veya Banka Transferi / EFT yoluyla gerçekleştirebilirsiniz. Bilginize sunarız. Saygılarımızla.`;
    }

    if (tone === 'motivational') {
      return `Selam ${memberName}! 💪 ${gymName} ailesi olarak spordaki kararlılığını tebrik ederiz. Spora kesintisiz devam edebilmen için kulübümüzdeki ${totalStr} tutarındaki ödeme zamanının (${itemSummaries}) geldiğini hatırlatmak istedik. Şampiyon gibi devam! 🔥⚡️`;
    }

    // Default gentle
    if (rem.items.length === 1) {
      const single = rem.items[0];
      return `Sayın ${memberName}, ${gymName} kulübünüze ait ${formatDateStr(single.dueDate)} vadeli ${single.amount.toLocaleString('tr-TR')} ₺ tutarındaki ${single.installmentLabel} ödeme günü yaklaşmaktadır. Ödemenizi salondaki resepsiyonumuzdan veya EFT/Havale yoluyla kolayca tamamlayabilirsiniz. Keyifli antrenmanlar dileriz! 🏋️‍♂️`;
    }

    return `Sayın ${memberName}, ${gymName} kulübünüze ait toplam ${totalStr} tutarındaki ödeme kayıtlarınız (${itemSummaries}) yaklaşmaktadır. Ödemelerinizi resepsiyonumuzdan veya EFT/Havale yoluyla kolayca tamamlayabilirsiniz. Keyifli antrenmanlar dileriz! 🏋️‍♂️`;
  };

  const getMemberDraftText = (rem: ConsolidatedMemberReminder): string => {
    if (cardDrafts[rem.memberId] !== undefined) {
      return cardDrafts[rem.memberId];
    }
    return generateConsolidatedDraftText(rem, globalReminderTone);
  };

  // Handle Send Single WhatsApp Reminder for a Member
  const handleSendConsolidatedReminder = (rem: ConsolidatedMemberReminder) => {
    if (!rem.memberPhone) {
      showToast(`${rem.memberName} üyesinin telefon numarası kayıtlı değil.`, 'error');
      return;
    }

    const textToSend = getMemberDraftText(rem);
    const cleanPhone = rem.memberPhone.replace(/[^0-9]/g, '');
    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(textToSend)}`;

    window.open(waUrl, '_blank');

    const nowTimeStr = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    setSentReminders((prev) => ({
      ...prev,
      [rem.memberId]: nowTimeStr,
    }));

    showToast(`🚀 ${rem.memberName} için WhatsApp ödeme hatırlatması gönderildi (${nowTimeStr}).`);
  };

  // Handle Gemini AI Re-tone for a member card
  const handleTransformMemberWithAi = async (rem: ConsolidatedMemberReminder, targetToneName: string) => {
    setIsAiLoadingMap((prev) => ({ ...prev, [rem.memberId]: true }));
    try {
      showToast(`🤖 ${rem.memberName} için mesaj akıllı asistan ile dönüştürülüyor...`, 'info');

      // Always derive a fresh, clean base draft text for this member to prevent duplicate/compounded text
      const toneKey =
        targetToneName === 'Resmi'
          ? 'formal'
          : targetToneName === 'Arkadaşça'
          ? 'gentle'
          : 'motivational';

      const cleanBaseMessage = generateConsolidatedDraftText(rem, toneKey);

      // Immediately replace draft in textarea with clean single-message template
      setCardDrafts((prev) => ({
        ...prev,
        [rem.memberId]: cleanBaseMessage,
      }));

      const targetBranch = data.branches.find((b) => b.id === (rem.branchId || activeBranchId));
      const token =
        sessionToken ||
        (typeof window !== 'undefined'
          ? sessionStorage.getItem('bk_judo_session_token') || localStorage.getItem('bk_judo_session_token')
          : null);
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/ai/transform-tone', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          baseMessage: cleanBaseMessage,
          tone: targetToneName,
          memberName: rem.memberName,
          branchId: rem.branchId || activeBranchId,
          groqApiKey: targetBranch?.groqApiKey || data.settings.groqApiKey,
          groqModel: targetBranch?.groqModel || data.settings.groqModel,
        }),
      });

      const json = await res.json();
      if (json.success && json.text) {
        setCardDrafts((prev) => ({
          ...prev,
          [rem.memberId]: json.text,
        }));
        showToast(`✨ ${rem.memberName} için mesaj "${targetToneName}" tonuna güncellendi!`);
      } else {
        showToast(`✨ ${rem.memberName} için mesaj "${targetToneName}" şablon tonuna güncellendi!`);
      }
    } catch (err: any) {
      showToast('Bağlantı hatası: ' + err.message, 'error');
    } finally {
      setIsAiLoadingMap((prev) => ({ ...prev, [rem.memberId]: false }));
    }
  };

  const handleApplyGlobalToneToAll = (newTone: 'gentle' | 'formal' | 'urgent' | 'motivational') => {
    setGlobalReminderTone(newTone);
    setCardDrafts({});
    showToast(`Tüm üye taslakları "${newTone.toUpperCase()}" şablon tonuna güncellendi.`);
  };

  // Bulk / Selection Helpers
  const toggleSelectMember = (memberId: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  };

  const toggleSelectAllMembers = () => {
    if (selectedMemberIds.length === filteredConsolidatedReminders.length) {
      setSelectedMemberIds([]);
    } else {
      setSelectedMemberIds(filteredConsolidatedReminders.map((r) => r.memberId));
    }
  };

  const handleStartBatchQueue = (customList?: ConsolidatedMemberReminder[]) => {
    const listToUse =
      customList ||
      (selectedMemberIds.length > 0
        ? filteredConsolidatedReminders.filter((r) => selectedMemberIds.includes(r.memberId))
        : filteredConsolidatedReminders);

    if (listToUse.length === 0) {
      showToast('Gönderim yapılacak üye seçilmedi veya liste boş.', 'error');
      return;
    }

    setBatchQueueMembers(listToUse);
    setBatchQueueIndex(0);
    setIsBatchQueueModalOpen(true);
  };

  const handleSendCurrentBatchItem = () => {
    if (!batchQueueMembers[batchQueueIndex]) return;
    const currentMember = batchQueueMembers[batchQueueIndex];

    handleSendConsolidatedReminder(currentMember);

    if (batchQueueIndex < batchQueueMembers.length - 1) {
      setBatchQueueIndex((prev) => prev + 1);
    } else {
      showToast('🎉 Tüm üyeler için WhatsApp gönderim adımları tamamlandı!');
    }
  };

  const handleCopyAllBatchMessages = () => {
    const listToCopy =
      selectedMemberIds.length > 0
        ? filteredConsolidatedReminders.filter((r) => selectedMemberIds.includes(r.memberId))
        : filteredConsolidatedReminders;

    if (listToCopy.length === 0) {
      showToast('Kopyalanacak üye kaydı bulunamadı.', 'error');
      return;
    }

    const compiledText = listToCopy
      .map((rem, idx) => {
        const text = getMemberDraftText(rem);
        return `--- [${idx + 1}] ${rem.memberName} (${rem.memberPhone}) ---\n${text}`;
      })
      .join('\n\n');

    navigator.clipboard.writeText(compiledText);
    showToast(`📋 Toplam ${listToCopy.length} üyenin WhatsApp mesaj taslakları panoya kopyalandı!`);
  };

  // --- SUB-TAB 1 INDIVIDUAL HANDLERS ---
  const filteredMembers = data.members.filter((m) => {
    if (effectiveBranchId !== 'all' && m.branchId !== effectiveBranchId) return false;
    if (userSession.role === 'instructor' && m.instructorId !== userSession.instructorId) return false;
    const q = memberSearchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      m.fullName.toLowerCase().includes(q) ||
      m.phone.toLowerCase().includes(q) ||
      m.branchType.toLowerCase().includes(q)
    );
  });

  const member = filteredMembers.find((m) => m.id === selectedMemberId) || filteredMembers[0];
  const memberName = member ? member.fullName : 'Üyemiz';
  const memberEndDateFormatted = member ? formatDateStr(member.membershipEndDate) : '01.09.2026';

  const renderTemplateText = (rawText: string) => {
    return rawText
      .replace(/{UYE_ADI}/g, memberName)
      .replace(/{BITIS_TARIHI}/g, memberEndDateFormatted);
  };

  const currentTemplate = templates.find((t) => t.id === selectedTemplateId) || templates[0];

  useEffect(() => {
    if (currentTemplate) {
      setCustomMessage(renderTemplateText(currentTemplate.rawText));
    } else {
      setCustomMessage('');
    }
    setTransformedMessage('');
  }, [selectedMemberId, selectedTemplateId, templates]);

  const handleTransformTone = async () => {
    if (!member) {
      showToast('Lütfen mesaj gönderilecek üyeyi seçin.', 'error');
      return;
    }

    setIsTransforming(true);
    setTransformedMessage('');

    try {
      showToast(`🤖 Akıllı Asistan mesajı "${targetTone}" tonuna dönüştürüyor...`, 'info');

      const token =
        sessionToken ||
        (typeof window !== 'undefined'
          ? sessionStorage.getItem('bk_judo_session_token') || localStorage.getItem('bk_judo_session_token')
          : null);
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/gemini/transform-tone', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          baseMessage: customMessage,
          tone: targetTone,
          memberName: member.fullName,
          branchId: member.branchId || activeBranchId,
        }),
      });

      const json = await res.json();
      if (json.success && json.text) {
        setTransformedMessage(json.text);
        showToast('✨ Mesaj tonu başarıyla dönüştürüldü!');
      } else {
        showToast('Dönüştürme hatası: ' + json.error, 'error');
      }
    } catch (err: any) {
      showToast('Bağlantı hatası: ' + err.message, 'error');
    } finally {
      setIsTransforming(false);
    }
  };

  const handleQuickSend = (textToSendOverride?: string) => {
    if (!member || !member.phone) {
      showToast('Seçili üyenin telefon numarası bulunamadı.', 'error');
      return;
    }

    const textToSend = textToSendOverride || transformedMessage || customMessage;
    const cleanPhone = member.phone.replace(/[^0-9]/g, '');
    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(textToSend)}`;
    window.open(waUrl, '_blank');
    showToast(`🚀 ${member.fullName} üyesine WhatsApp yönlendirmesi açıldı.`);
  };

  const handleOpenAddModal = () => {
    setEditingTemplate(null);
    setModalTitle('');
    setModalBadge('Genel');
    setModalRawText('Sayın {UYE_ADI}, ... {BITIS_TARIHI}');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (tmpl: CustomTemplate) => {
    setEditingTemplate(tmpl);
    setModalTitle(tmpl.title);
    setModalBadge(tmpl.badge);
    setModalRawText(tmpl.rawText);
    setIsModalOpen(true);
  };

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalTitle.trim() || !modalRawText.trim()) {
      showToast('Lütfen başlık ve mesaj metnini doldurun.', 'error');
      return;
    }

    if (editingTemplate) {
      setTemplates((prev) =>
        prev.map((t) =>
          t.id === editingTemplate.id
            ? { ...t, title: modalTitle.trim(), badge: modalBadge.trim(), rawText: modalRawText.trim() }
            : t
        )
      );
      showToast('Şablon güncellendi.');
    } else {
      const newTmpl: CustomTemplate = {
        id: 'tmpl_' + Date.now(),
        title: modalTitle.trim(),
        category: 'custom',
        badge: modalBadge.trim() || 'Özel',
        badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
        rawText: modalRawText.trim(),
      };
      setTemplates((prev) => [...prev, newTmpl]);
      setSelectedTemplateId(newTmpl.id);
      showToast('Yeni mesaj şablonu eklendi.');
    }

    setIsModalOpen(false);
  };

  const handleDeleteTemplate = (idToDelete: string) => {
    if (templates.length <= 1) {
      showToast('En az bir şablon bulunmalıdır.', 'error');
      return;
    }
    const remaining = templates.filter((t) => t.id !== idToDelete);
    setTemplates(remaining);
    if (selectedTemplateId === idToDelete) {
      setSelectedTemplateId(remaining[0].id);
    }
    showToast('Şablon başarıyla silindi.');
  };

  // Stats calculation for payment reminders
  const totalUpcomingCount = upcomingPaymentsList.length;
  const overdueCount = upcomingPaymentsList.filter((i) => i.status === 'overdue').length;
  const todayCount = upcomingPaymentsList.filter((i) => i.status === 'today').length;
  const totalAmountToCollect = upcomingPaymentsList.reduce((sum, i) => sum + i.amount, 0);
  const totalSentCount = Object.keys(sentReminders).length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 border border-emerald-800/60 p-6 rounded-2xl shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-500 text-slate-950 rounded-2xl font-bold shadow-lg shadow-emerald-500/20">
              <MessageSquare className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <span>WhatsApp İletişim & Otomatik Hatırlatma Merkezi</span>
                
              </h2>
              <p className="text-xs text-emerald-300 mt-1">
                Yaklaşan ödeme taksitleri için otomatik WhatsApp mesaj taslakları oluşturun ve tek tıkla üyelerinize iletin.
              </p>
            </div>
          </div>

          {/* Sub-Tab Navigation Switcher */}
          <div className="flex items-center gap-2 bg-slate-950/80 p-1.5 rounded-xl border border-slate-800 shrink-0">
            <button
              onClick={() => setActiveSubTab('upcoming_payments')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
                activeSubTab === 'upcoming_payments'
                  ? 'bg-emerald-500 text-slate-950 shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span>Ödeme Günü Yaklaşanlar</span>
              {totalUpcomingCount > 0 && (
                <span className="bg-slate-950 text-emerald-300 border border-emerald-500/40 text-[10px] px-2 py-0.2 rounded-full font-extrabold">
                  {totalUpcomingCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveSubTab('individual')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
                activeSubTab === 'individual'
                  ? 'bg-emerald-500 text-slate-950 shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Bireysel / Şablonlu Mesaj</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SUB-TAB 1: AUTOMATIC UPCOMING PAYMENT REMINDER DRAFTS                     */}
      {/* ========================================================================= */}
      {activeSubTab === 'upcoming_payments' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* CATEGORY & TOPIC CARDS (Toplu Katmanlı Konu Seçimi) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {/* 1. All */}
            <button
              onClick={() => {
                setCategoryTopicFilter('all');
                setPaymentStatusFilter('all');
              }}
              className={`p-4 rounded-2xl border text-left transition relative overflow-hidden flex flex-col justify-between ${
                categoryTopicFilter === 'all'
                  ? 'bg-slate-800 border-emerald-500 shadow-lg shadow-emerald-500/10 ring-1 ring-emerald-500'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Tüm Bildirimler</span>
                </span>
                <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full border border-slate-700 font-mono">
                  {categoryStats.totalMemberCount} Üye
                </span>
              </div>
              <div className="mt-3">
                <p className="text-xl font-black text-white">{categoryStats.totalAmount.toLocaleString()} ₺</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Toplam bekleyen tahsilat</p>
              </div>
            </button>

            {/* 2. Overdue */}
            <button
              onClick={() => {
                setCategoryTopicFilter('overdue');
                setPaymentStatusFilter('overdue');
              }}
              className={`p-4 rounded-2xl border text-left transition relative overflow-hidden flex flex-col justify-between ${
                categoryTopicFilter === 'overdue'
                  ? 'bg-rose-950/40 border-rose-500 shadow-lg shadow-rose-500/10 ring-1 ring-rose-500'
                  : 'bg-slate-900 border-slate-800 hover:border-rose-900/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                  <span>Vadesi Gecikenler</span>
                </span>
                <span className="text-[10px] bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded-full border border-rose-500/30 font-bold">
                  {categoryStats.overdueCount} Üye
                </span>
              </div>
              <div className="mt-3">
                <p className="text-xl font-black text-rose-400">{categoryStats.overdueAmount.toLocaleString()} ₺</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Acil hatırlatılacaklar</p>
              </div>
            </button>

            {/* 3. Today */}
            <button
              onClick={() => {
                setCategoryTopicFilter('today');
                setPaymentStatusFilter('today');
              }}
              className={`p-4 rounded-2xl border text-left transition relative overflow-hidden flex flex-col justify-between ${
                categoryTopicFilter === 'today'
                  ? 'bg-amber-950/40 border-amber-500 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500'
                  : 'bg-slate-900 border-slate-800 hover:border-amber-900/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  <span>Bugün Vade Günü</span>
                </span>
                <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/30 font-bold">
                  {categoryStats.todayCount} Üye
                </span>
              </div>
              <div className="mt-3">
                <p className="text-xl font-black text-amber-400">{categoryStats.todayAmount.toLocaleString()} ₺</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Tam bugün dolanlar</p>
              </div>
            </button>

            {/* 4. Installments */}
            <button
              onClick={() => {
                setCategoryTopicFilter('installment');
                setPaymentStatusFilter('all');
              }}
              className={`p-4 rounded-2xl border text-left transition relative overflow-hidden flex flex-col justify-between ${
                categoryTopicFilter === 'installment'
                  ? 'bg-sky-950/40 border-sky-500 shadow-lg shadow-sky-500/10 ring-1 ring-sky-500'
                  : 'bg-slate-900 border-slate-800 hover:border-sky-900/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-sky-400" />
                  <span>Taksit / Borçlar</span>
                </span>
                <span className="text-[10px] bg-sky-500/20 text-sky-300 px-2 py-0.5 rounded-full border border-sky-500/30 font-bold">
                  {categoryStats.installmentCount} Üye
                </span>
              </div>
              <div className="mt-3">
                <p className="text-xl font-black text-sky-400">{categoryStats.installmentAmount.toLocaleString()} ₺</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Taksitli ödeme kayıtları</p>
              </div>
            </button>

            {/* 5. Renewals */}
            <button
              onClick={() => {
                setCategoryTopicFilter('renewal');
                setPaymentStatusFilter('all');
              }}
              className={`p-4 rounded-2xl border text-left transition relative overflow-hidden flex flex-col justify-between ${
                categoryTopicFilter === 'renewal'
                  ? 'bg-teal-950/40 border-teal-500 shadow-lg shadow-teal-500/10 ring-1 ring-teal-500'
                  : 'bg-slate-900 border-slate-800 hover:border-teal-900/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-teal-300 flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 text-teal-400" />
                  <span>Üyelik Bitiş & Yenileme</span>
                </span>
                <span className="text-[10px] bg-teal-500/20 text-teal-300 px-2 py-0.5 rounded-full border border-teal-500/30 font-bold">
                  {categoryStats.renewalCount} Üye
                </span>
              </div>
              <div className="mt-3">
                <p className="text-xl font-black text-teal-400">{categoryStats.renewalAmount.toLocaleString()} ₺</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Abonelik / aidat yenileme</p>
              </div>
            </button>
          </div>

          {/* FILTER & BULK CONTROLS BAR */}
          <div className="bg-slate-900 border border-slate-800 p-4 sm:p-5 rounded-2xl shadow-xl space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              {/* Search Field */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={paymentSearchQuery}
                  onChange={(e) => setPaymentSearchQuery(e.target.value)}
                  placeholder="Üye adı, telefon numarası veya şubeye göre ara..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder-slate-400 focus:ring-2 focus:ring-emerald-500"
                />
                {paymentSearchQuery && (
                  <button
                    onClick={() => setPaymentSearchQuery('')}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Status & Threshold Selectors */}
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={paymentStatusFilter}
                  onChange={(e) => setPaymentStatusFilter(e.target.value as any)}
                  className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="all">⚡️ Tüm Durumlar ({consolidatedReminders.length} Üye)</option>
                  <option value="overdue">🚨 Geciken Ödemeler ({categoryStats.overdueCount})</option>
                  <option value="today">⚡ Bugün Vade Günü ({categoryStats.todayCount})</option>
                  <option value="upcoming">⏳ Önümüzdeki Ödemeler</option>
                </select>

                <select
                  value={paymentDaysThreshold}
                  onChange={(e) => setPaymentDaysThreshold(Number(e.target.value))}
                  className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 focus:ring-2 focus:ring-emerald-500"
                >
                  <option value={7}>Önümüzdeki 7 Gün</option>
                  <option value={15}>Önümüzdeki 15 Gün</option>
                  <option value={30}>Önümüzdeki 30 Gün</option>
                  <option value={60}>Önümüzdeki 60 Gün</option>
                </select>
              </div>
            </div>

            {/* BULK ACTION TOOLBAR & GLOBAL TONE */}
            <div className="pt-3 border-t border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Select All & Bulk Trigger */}
              <div className="flex items-center gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={toggleSelectAllMembers}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 border border-slate-700 rounded-xl text-xs font-bold text-slate-200 flex items-center gap-2 transition"
                >
                  <CheckSquare className={`w-4 h-4 ${selectedMemberIds.length > 0 ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span>
                    {selectedMemberIds.length === filteredConsolidatedReminders.length && filteredConsolidatedReminders.length > 0
                      ? 'Seçimi Kaldır'
                      : 'Tümünü Seç'}
                  </span>
                  {selectedMemberIds.length > 0 && (
                    <span className="bg-emerald-500 text-slate-950 px-1.5 py-0.2 rounded-full text-[10px] font-extrabold">
                      {selectedMemberIds.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleStartBatchQueue()}
                  className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black rounded-xl transition shadow-lg shadow-emerald-500/20 flex items-center gap-1.5 active:scale-95"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>
                    {selectedMemberIds.length > 0
                      ? `Seçilen ${selectedMemberIds.length} Üyeye Toplu Mesaj Gönder`
                      : 'Listeyi Toplu Gönderim Sırasına Al'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyAllBatchMessages}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl border border-slate-700 transition flex items-center gap-1.5"
                  title="Seçilen / Liste Taslaklarını Panoya Kopyala"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Toplu Kopyala</span>
                </button>
              </div>

              {/* Tone Switcher */}
              <div className="flex items-center gap-1.5 flex-wrap text-xs">
                <span className="text-slate-400 font-medium text-[11px] mr-1">Taslak Tonu:</span>
                {(
                  [
                    { id: 'gentle', label: '🌸 Nazik' },
                    { id: 'formal', label: '👔 Kurumsal' },
                    { id: 'motivational', label: '🔥 Şampiyon' },
                    { id: 'urgent', label: '🚨 Acil' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => handleApplyGlobalToneToAll(t.id)}
                    className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold transition ${
                      globalReminderTone === t.id
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* DRAFTS CONSOLIDATED MEMBER CARDS LIST */}
          <div className="space-y-4">
            {filteredConsolidatedReminders.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto opacity-80" />
                <h3 className="text-base font-bold text-white">
                  Kriterlere Uygun Hatırlatma Kaydı Bulunamadı
                </h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Belirlenen filtrelerde ödeme taksiti veya üyeliği biten üye görünmüyor.
                  Filtreleri değiştirebilir veya arama terimini temizleyebilirsiniz.
                </p>
              </div>
            ) : (
              filteredConsolidatedReminders.map((rem) => {
                const isSelected = selectedMemberIds.includes(rem.memberId);
                const currentDraftText = getMemberDraftText(rem);
                const sentTime = sentReminders[rem.memberId];
                const isLoadingAi = isAiLoadingMap[rem.memberId];

                return (
                  <div
                    key={rem.memberId}
                    className={`bg-slate-900 border rounded-2xl p-5 shadow-xl transition space-y-4 ${
                      rem.hasOverdue
                        ? 'border-rose-500/40 bg-gradient-to-r from-slate-900 via-slate-900 to-rose-950/20'
                        : rem.hasToday
                        ? 'border-amber-500/40 bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/20'
                        : isSelected
                        ? 'border-emerald-500/60 bg-slate-850'
                        : 'border-slate-800'
                    }`}
                  >
                    {/* Header line */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => toggleSelectMember(rem.memberId)}
                          className="text-slate-400 hover:text-emerald-400 transition"
                        >
                          <CheckSquare className={`w-5 h-5 ${isSelected ? 'text-emerald-400 fill-emerald-500/20' : 'text-slate-600'}`} />
                        </button>

                        <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-emerald-400 font-bold text-base shrink-0">
                          {rem.memberName.charAt(0)}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-sm text-white">{rem.memberName}</h3>
                            <span className="text-[10px] bg-slate-800 text-slate-300 border border-slate-700 px-2 py-0.5 rounded-md font-mono">
                              {rem.memberPhone || 'Tel Yok'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                            <Building2 className="w-3 h-3 text-emerald-400" />
                            <span>{rem.branchName}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Amount Badge */}
                        <div className="bg-slate-800 border border-slate-700 px-3 py-1 rounded-xl text-right">
                          <span className="text-[10px] text-slate-400 block font-medium">
                            Toplam Borç ({rem.items.length} Kalem)
                          </span>
                          <span className="text-sm font-black text-emerald-400">
                            {rem.totalAmount.toLocaleString('tr-TR')} ₺
                          </span>
                        </div>

                        {/* Status Badges */}
                        <div className="shrink-0">
                          {rem.hasOverdue && (
                            <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 flex items-center gap-1 animate-pulse">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>🚨 Gecikmiş Ödeme Var!</span>
                            </span>
                          )}
                          {!rem.hasOverdue && rem.hasToday && (
                            <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1 animate-pulse">
                              <Zap className="w-3.5 h-3.5" />
                              <span>⚡ Bugün Vade Günü!</span>
                            </span>
                          )}
                          {!rem.hasOverdue && !rem.hasToday && (
                            <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              <span>⏳ {rem.minDaysLeft} Gün Kaldı</span>
                            </span>
                          )}
                        </div>

                        {sentTime && (
                          <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Gönderildi ({sentTime})</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Breakdown List of Items for this member */}
                    <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 space-y-2">
                      <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 font-bold block">
                        Ödeme & Aidat Detayları:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {rem.items.map((subItem) => (
                          <div
                            key={subItem.id}
                            className="bg-slate-800/90 border border-slate-700/80 px-2.5 py-1 rounded-lg text-xs flex items-center gap-2"
                          >
                            <span className="text-slate-300 font-medium">{subItem.installmentLabel}</span>
                            <span className="text-emerald-400 font-bold">{subItem.amount.toLocaleString()} ₺</span>
                            <span className="text-[10px] text-slate-400 font-mono">({formatDateStr(subItem.dueDate)})</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Editable Message Box */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                          <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Birleştirilmiş WhatsApp Mesaj Taslağı</span>
                        </label>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {currentDraftText.length} Karakter
                        </span>
                      </div>

                      <textarea
                        rows={3}
                        value={currentDraftText}
                        onChange={(e) =>
                          setCardDrafts((prev) => ({
                            ...prev,
                            [rem.memberId]: e.target.value,
                          }))
                        }
                        className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-3 text-xs text-slate-100 font-sans leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-inner"
                      />
                    </div>

                    {/* Action Bar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                      {/* AI Re-tone Quick Buttons */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] text-slate-400 font-medium">AI Tonla:</span>
                        <button
                          type="button"
                          disabled={isLoadingAi}
                          onClick={() => handleTransformMemberWithAi(rem, 'Resmi')}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold rounded-lg border border-slate-700 transition"
                        >
                          👔 Resmi
                        </button>
                        <button
                          type="button"
                          disabled={isLoadingAi}
                          onClick={() => handleTransformMemberWithAi(rem, 'Arkadaşça')}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold rounded-lg border border-slate-700 transition"
                        >
                          😊 Arkadaşça
                        </button>
                        <button
                          type="button"
                          disabled={isLoadingAi}
                          onClick={() => handleTransformMemberWithAi(rem, 'Motive Edici')}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-emerald-400 text-[10px] font-bold rounded-lg border border-emerald-500/30 transition"
                        >
                          🔥 Şampiyon
                        </button>
                      </div>

                      {/* Main Send Button */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(currentDraftText);
                            showToast('Mesaj metni panoya kopyalandı.');
                          }}
                          className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl border border-slate-700 transition flex items-center gap-1.5"
                          title="Metni Kopyala"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Kopyala</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSendConsolidatedReminder(rem)}
                          className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black rounded-xl transition shadow-lg shadow-emerald-500/20 flex items-center gap-2 active:scale-95"
                        >
                          <Send className="w-4 h-4" />
                          <span>⚡ WhatsApp'ta Aç ve Gönder ({rem.memberName})</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: INDIVIDUAL / CUSTOM TEMPLATE MESSAGING                          */}
      {/* ========================================================================= */}
      {activeSubTab === 'individual' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-4 rounded-2xl">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-emerald-400" />
                <span>Bireysel Üye Mesaj Şablonları</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Kayıtlı mesaj şablonlarını seçebilir, yeni özel duyuru metinleri tanımlayabilirsiniz.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsCatalogOpen(true)}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-emerald-500/40 text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow"
              >
                <List className="w-4 h-4" />
                <span>Şablon Kataloğu</span>
              </button>
              <button
                onClick={handleOpenAddModal}
                className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black rounded-xl transition flex items-center gap-1.5 shadow-lg shadow-emerald-500/20"
              >
                <Plus className="w-4 h-4" />
                <span>Yeni Şablon Ekle</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Controls */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-400" />
                    <span>1. Alıcı Üye Seçimi</span>
                  </h3>
                  <span className="text-[10px] bg-slate-800 px-2.5 py-0.5 rounded-full text-emerald-400 border border-slate-700 font-mono">
                    {filteredMembers.length} / {data.members.length} üye
                  </span>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={memberSearchTerm}
                    onChange={(e) => setMemberSearchTerm(e.target.value)}
                    placeholder="İsim, telefon veya branşa göre üye ara..."
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-8 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  {memberSearchTerm && (
                    <button
                      type="button"
                      onClick={() => setMemberSearchTerm('')}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white"
                      title="Aramayı Temizle"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <select
                  value={selectedMemberId}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 font-semibold focus:ring-2 focus:ring-emerald-500"
                >
                  {filteredMembers.length === 0 ? (
                    <option value="">Aramaya uygun üye bulunamadı</option>
                  ) : (
                    filteredMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.fullName} ({m.phone}) — Bitiş: {formatDateStr(m.membershipEndDate)} ({m.branchType})
                      </option>
                    ))
                  )}
                </select>

                {member && (
                  <div className="p-3.5 bg-emerald-950/40 border border-emerald-800/50 rounded-xl text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Seçili Alıcı:</span>
                      <strong className="text-white text-sm">{member.fullName}</strong>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Telefon:</span>
                      <span className="text-emerald-300 font-mono font-bold">{member.phone}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Üyelik Bitiş Tarihi:</span>
                      <span className="text-amber-300 font-bold">{formatDateStr(member.membershipEndDate)}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-white flex items-center gap-2">
                    <Zap className="w-4 h-4 text-emerald-400" />
                    <span>2. Mesaj Şablonu Seçimi</span>
                  </h3>
                  <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">
                    {templates.length} Şablon Kayıtlı
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold text-slate-300">
                    Aktif Şablon Değiştir
                  </label>
                  <select
                    value={selectedTemplateId}
                    onChange={(e) => setSelectedTemplateId(e.target.value)}
                    className="w-full bg-slate-800 border border-emerald-500/60 rounded-xl p-3 text-xs text-emerald-300 font-bold focus:ring-2 focus:ring-emerald-500 shadow-md"
                  >
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        [{t.badge}] {t.title}
                      </option>
                    ))}
                  </select>
                </div>

                {currentTemplate && (
                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(currentTemplate)}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold rounded-lg transition flex items-center gap-1.5"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                        <span>Düzenle</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteTemplate(currentTemplate.id)}
                        className="px-2.5 py-1.5 bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-800/60 text-xs font-bold rounded-lg transition flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Sil</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenAddModal}
                      className="px-2.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold rounded-lg transition flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Yeni Ekle</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Right Message Editor */}
            <div className="lg:col-span-7 space-y-5">
              <div className="bg-slate-900 border border-emerald-500/40 p-6 rounded-2xl shadow-2xl relative overflow-hidden space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-emerald-400" />
                    <div>
                      <h3 className="font-bold text-sm text-white">
                        {currentTemplate ? currentTemplate.title : 'Mesaj Metni'}
                      </h3>
                      <p className="text-[10px] text-slate-400">
                        Alıcı: <span className="text-emerald-300 font-bold">{member?.fullName}</span> • Bitiş:{' '}
                        <span className="text-amber-300 font-bold">{memberEndDateFormatted}</span>
                      </p>
                    </div>
                  </div>

                  {currentTemplate && (
                    <span
                      className={`text-[10px] px-2.5 py-1 rounded-full font-bold border ${
                        currentTemplate.badgeColor || 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {currentTemplate.badge}
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-200">
                      Hazırlanan Mesaj Kutusu (Anlık Düzenlenebilir)
                    </label>
                    <span className="text-[10px] text-slate-400">{customMessage.length} karakter</span>
                  </div>

                  <textarea
                    rows={6}
                    value={customMessage}
                    onChange={(e) => {
                      setCustomMessage(e.target.value);
                      setTransformedMessage('');
                    }}
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-3.5 text-xs text-slate-100 font-sans leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-inner"
                    placeholder="Mesaj metniniz burada görünecektir..."
                  />
                </div>

                <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      <span>Akıllı Mesaj Tonunu Değiştir</span>
                    </label>
                    <span className="text-[10px] text-slate-400">Tek tıkla ton güncelleme</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {['Resmi', 'Arkadaşça', 'Motive Edici'].map((tone) => (
                      <button
                        key={tone}
                        type="button"
                        onClick={() => setTargetTone(tone)}
                        className={`py-2 px-2 rounded-xl border text-center font-bold transition text-xs ${
                          targetTone === tone
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md'
                            : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
                        }`}
                      >
                        {tone === 'Motive Edici' ? '🔥 Motive Edici' : tone === 'Resmi' ? '👔 Resmi' : '😊 Arkadaşça'}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleTransformTone}
                    disabled={isTransforming}
                    className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-emerald-500/40 font-bold rounded-xl transition text-xs flex items-center justify-center gap-2 shadow"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{isTransforming ? 'AI Dönüştürüyor...' : `Mesajı "${targetTone}" Tonuna Dönüştür`}</span>
                  </button>

                  {transformedMessage && (
                    <div className="p-3 bg-emerald-950/60 border border-emerald-500/60 rounded-xl text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                          ✨ Akıllı Asistan Dönüştürülmüş Son Hali ({targetTone}):
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setCustomMessage(transformedMessage);
                            setTransformedMessage('');
                            showToast('Dönüştürülen mesaj ana kutuya aktarıldı.');
                          }}
                          className="text-[10px] bg-emerald-500 text-slate-950 font-black px-2 py-0.5 rounded hover:bg-emerald-400 transition"
                        >
                          Kutuya Uygula
                        </button>
                      </div>
                      <p className="text-slate-100 whitespace-pre-wrap leading-relaxed">{transformedMessage}</p>
                    </div>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => handleQuickSend()}
                    className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-base transition shadow-2xl shadow-emerald-500/30 flex items-center justify-center gap-2.5 active:scale-[0.99]"
                  >
                    <Send className="w-5 h-5" />
                    <span>⚡ WhatsApp'ta Aç ve Gönder ({member?.fullName || 'Üye'})</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: ADD / EDIT TEMPLATE MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm overflow-y-auto flex items-start sm:items-center justify-center p-3 sm:p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-2xl p-4 sm:p-6 shadow-2xl space-y-4 my-auto max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-emerald-400" />
                <span>{editingTemplate ? 'Şablonu Düzenle' : 'Yeni Şablon Ekle'}</span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTemplate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Şablon Başlığı *</label>
                <input
                  type="text"
                  required
                  value={modalTitle}
                  onChange={(e) => setModalTitle(e.target.value)}
                  placeholder="Örn: 🚨 Üyelik Yenileme Kampanyası"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Rozet / Etiket Adı</label>
                <input
                  type="text"
                  value={modalBadge}
                  onChange={(e) => setModalBadge(e.target.value)}
                  placeholder="Örn: İndirim / Süre Bitişi / Ödeme"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-300">Şablon Metni *</label>
                  <span className="text-[10px] text-emerald-400">
                    Etiketler: <code className="bg-slate-800 px-1 py-0.5 rounded">{'{UYE_ADI}'}</code>,{' '}
                    <code className="bg-slate-800 px-1 py-0.5 rounded">{'{BITIS_TARIHI}'}</code>
                  </span>
                </div>

                <textarea
                  rows={5}
                  required
                  value={modalRawText}
                  onChange={(e) => setModalRawText(e.target.value)}
                  placeholder="Sayın {UYE_ADI}, kulüp üyeliğiniz {BITIS_TARIHI} tarihinde..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-xs text-white font-sans focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black rounded-xl transition shadow-lg shadow-emerald-500/20"
                >
                  {editingTemplate ? 'Güncelle' : 'Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ALL TEMPLATES CATALOG OVERVIEW */}
      {isCatalogOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm overflow-y-auto flex items-start sm:items-center justify-center p-3 sm:p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-3xl rounded-2xl p-4 sm:p-6 shadow-2xl space-y-4 my-auto max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <List className="w-5 h-5 text-emerald-400" />
                <span>Kayıtlı Tüm Mesaj Şablonları Kataloğu</span>
              </h3>
              <button
                onClick={() => setIsCatalogOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-3 pr-1 flex-1">
              {templates.map((tmpl) => {
                const isSelected = selectedTemplateId === tmpl.id;
                return (
                  <div
                    key={tmpl.id}
                    className={`p-4 rounded-xl border transition ${
                      isSelected ? 'bg-slate-800/90 border-emerald-500' : 'bg-slate-800/40 border-slate-700/60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-xs font-bold text-white flex items-center gap-2">
                        <span>{tmpl.title}</span>
                        {isSelected && <span className="text-[10px] text-emerald-400 font-bold">(Aktif Seçili)</span>}
                      </h4>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-bold border ${
                          tmpl.badgeColor || 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {tmpl.badge}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 bg-slate-950/60 p-2.5 rounded-lg leading-relaxed mb-3 font-mono text-[11px]">
                      {tmpl.rawText}
                    </p>

                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setSelectedTemplateId(tmpl.id);
                            setIsCatalogOpen(false);
                            showToast(`"${tmpl.title}" şablonu seçildi.`);
                          }}
                          className="px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-lg text-xs transition"
                        >
                          Seç ve Kullan
                        </button>
                      </div>

                      <button
                        onClick={() => handleDeleteTemplate(tmpl.id)}
                        className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-950/50 rounded-lg transition"
                        title="Sil"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
              <button
                onClick={() => setIsCatalogOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: BATCH QUEUE SEQUENTIAL SENDER MODAL */}
      {isBatchQueueModalOpen && batchQueueMembers.length > 0 && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md overflow-y-auto flex items-start sm:items-center justify-center p-3 sm:p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-xl rounded-2xl p-4 sm:p-6 shadow-2xl space-y-5 my-auto max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-base text-white flex items-center gap-2">
                  <Play className="w-5 h-5 text-emerald-400 fill-emerald-500/20" />
                  <span>Toplu WhatsApp Gönderim Sırası</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Üyelere sırayla mesaj gönderin. Her adımda WhatsApp direkt açılır.
                </p>
              </div>
              <button
                onClick={() => setIsBatchQueueModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-300">
                  Adım {batchQueueIndex + 1} / {batchQueueMembers.length}
                </span>
                <span className="text-emerald-400 font-mono">
                  %{Math.round(((batchQueueIndex + 1) / batchQueueMembers.length) * 100)}
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
                  style={{ width: `${((batchQueueIndex + 1) / batchQueueMembers.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Current Member Card Preview */}
            {(() => {
              const currentMember = batchQueueMembers[batchQueueIndex];
              if (!currentMember) return null;

              const draftText = getMemberDraftText(currentMember);

              return (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                    <div>
                      <h4 className="text-sm font-bold text-white flex items-center gap-2">
                        <span>{currentMember.memberName}</span>
                        <span className="text-[10px] bg-slate-800 text-emerald-400 px-2 py-0.5 rounded font-mono border border-slate-700">
                          {currentMember.memberPhone}
                        </span>
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">{currentMember.branchName}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block">Toplam Tutar</span>
                      <span className="text-sm font-black text-emerald-400">
                        {currentMember.totalAmount.toLocaleString()} ₺
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] text-slate-400 font-medium block mb-1">
                      Gönderilecek Mesaj Metni:
                    </label>
                    <textarea
                      rows={4}
                      value={draftText}
                      onChange={(e) =>
                        setCardDrafts((prev) => ({
                          ...prev,
                          [currentMember.memberId]: e.target.value,
                        }))
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs text-slate-100 font-sans leading-relaxed focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              );
            })()}

            {/* Footer Buttons */}
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsBatchQueueModalOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition"
              >
                Kapat
              </button>

              <div className="flex items-center gap-2">
                {batchQueueIndex < batchQueueMembers.length - 1 && (
                  <button
                    type="button"
                    onClick={() => setBatchQueueIndex((prev) => prev + 1)}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl border border-slate-700 transition"
                  >
                    Atla / Sonraki Üye
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSendCurrentBatchItem}
                  className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black rounded-xl transition shadow-lg shadow-emerald-500/20 flex items-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {batchQueueIndex < batchQueueMembers.length - 1
                      ? '⚡ Şimdi Gönder ve Sonrakine Geç'
                      : '⚡ Şimdi Gönder ve Bitir'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
