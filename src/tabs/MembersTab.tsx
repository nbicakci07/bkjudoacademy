import React, { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { Member, BranchType, Payment, PaymentHistoryItem, Expense } from '../types';
import { CardCommissionSelector } from '../components/CardCommissionSelector';
import {
  Users,
  Search,
  UserPlus,
  QrCode,
  FileSpreadsheet,
  FileText,
  Filter,
  Camera,
  Edit2,
  Trash2,
  Phone,
  Mail,
  HeartPulse,
  AlertCircle,
  X,
  CheckCircle2,
  Download,
  Printer,
  ChevronRight,
  ChevronLeft,
  ShieldAlert,
  ArrowRightLeft,
  Building2,
  Upload,
  FolderOpen,
  Calendar,
  AlertTriangle,
  MessageSquare,
  Clock,
  CreditCard,
  Plus,
  History,
  Check,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {
  exportMembersToExcel,
  exportMembersToPdf,
  generateQrCodeDataUrl,
} from '../utils/exports';
import {
  getPaymentPaidAmount,
  getPaymentRemainingAmount,
  getPaymentOverdueAmount,
  applyPaymentToMemberDebts,
  applyPartialPaymentToInstallment,
  calculateCommissionAndNetRevenue,
} from '../utils/financials';
import { uploadAndCompressImage } from '../utils/imageCompressor';

export const MembersTab: React.FC = () => {
  const { data, activeBranchId, updateData, showToast, addNotification, userSession } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBranchFilter, setSelectedBranchFilter] = useState('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('all');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState('all');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 18;

  // Reset to page 1 on filter change
  const handleSearchChange = (val: string) => {
    setSearchTerm(val);
    setCurrentPage(1);
  };
  const handleBranchFilterChange = (val: string) => {
    setSelectedBranchFilter(val);
    setCurrentPage(1);
  };
  const handleStatusFilterChange = (val: string) => {
    setSelectedStatusFilter(val);
    setCurrentPage(1);
  };
  const handleTypeFilterChange = (val: string) => {
    setSelectedTypeFilter(val);
    setCurrentPage(1);
  };

  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [memberToDelete, setMemberToDelete] = useState<Member | null>(null);

  // Digital Pass QR Modal
  const [selectedDigitalPassMember, setSelectedDigitalPassMember] = useState<Member | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  // Transfer Member Modal State
  const [transferMember, setTransferMember] = useState<Member | null>(null);
  const [targetBranchId, setTargetBranchId] = useState<string>('b2');
  const [targetInstructorId, setTargetInstructorId] = useState<string>('ins-1');
  const [transferReason, setTransferReason] = useState<string>('İkamet / Çalışma lokasyonu değişikliği');
  const [preservePaymentHistory, setPreservePaymentHistory] = useState<boolean>(true);

  // Registration Credit Card Commission Selector State
  const [regCommissionType, setRegCommissionType] = useState<'percent' | 'fixed'>('percent');
  const [regCommissionValue, setRegCommissionValue] = useState<number | string>(2.5);

  // Registration Instructor Commission State
  const [regInstructorCommissionType, setRegInstructorCommissionType] = useState<'percent' | 'fixed'>('percent');
  const [regInstructorCommissionValue, setRegInstructorCommissionValue] = useState<number | string>(15);

  // Member Payment & Debt History Modal State
  const [historyMember, setHistoryMember] = useState<Member | null>(null);
  const [isAddingDebtInModal, setIsAddingDebtInModal] = useState<boolean>(false);
  const [modalDebtForm, setModalDebtForm] = useState<{
    totalAmount: number | string;
    totalInstallments: number;
    paymentMethod: 'Kredi Kartı' | 'Nakit' | 'Havale/EFT';
    dueDate: string;
    status: 'pending' | 'paid' | 'overdue';
    notes: string;
    deductFromExistingDebt: boolean;
    cardCommissionType: 'percent' | 'fixed';
    cardCommissionValue: number | string;
  }>({
    totalAmount: '',
    totalInstallments: 1,
    paymentMethod: 'Kredi Kartı',
    dueDate: new Date().toISOString().substring(0, 10),
    status: 'pending',
    notes: '',
    deductFromExistingDebt: true,
    cardCommissionType: 'percent',
    cardCommissionValue: 2.5,
  });

  // Partial Payment Modal State (for partial installment payments)
  const [partialPayModal, setPartialPayModal] = useState<{
    isOpen: boolean;
    paymentId: string;
    installmentId: string;
    memberName: string;
    installmentNo: number;
    totalInstallmentAmount: number;
    payAmount: number | '';
    paymentMethod: 'Kredi Kartı' | 'Nakit' | 'Havale/EFT';
    paidDate: string;
    taxOrCardFee: number | '';
    cardCommissionType: 'percent' | 'fixed';
    cardCommissionValue: number | string;
    notes: string;
  }>({
    isOpen: false,
    paymentId: '',
    installmentId: '',
    memberName: '',
    installmentNo: 1,
    totalInstallmentAmount: 0,
    payAmount: '',
    paymentMethod: 'Kredi Kartı',
    paidDate: new Date().toISOString().substring(0, 10),
    taxOrCardFee: '',
    cardCommissionType: 'percent',
    cardCommissionValue: 2.5,
    notes: '',
  });

  const handleOpenPartialPayModal = (p: Payment, h: PaymentHistoryItem) => {
    setPartialPayModal({
      isOpen: true,
      paymentId: p.id,
      installmentId: h.id,
      memberName: p.memberName,
      installmentNo: h.installmentNo,
      totalInstallmentAmount: h.amount,
      payAmount: h.amount,
      paymentMethod: (p.paymentMethod as any) || 'Kredi Kartı',
      paidDate: new Date().toISOString().substring(0, 10),
      taxOrCardFee: '',
      cardCommissionType: 'percent',
      cardCommissionValue: 2.5,
      notes: '',
    });
  };

  const handleSavePartialPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const payAmt = Number(partialPayModal.payAmount) || 0;
    if (payAmt <= 0) {
      showToast('Lütfen geçerli bir ödeme tutarı girin.', 'error');
      return;
    }

    const { paymentId, installmentId, paymentMethod, paidDate, taxOrCardFee, notes } = partialPayModal;
    const cardTax =
      paymentMethod === 'Kredi Kartı' && taxOrCardFee !== '' && taxOrCardFee !== undefined
        ? Number(taxOrCardFee)
        : 0;

    const targetPayment = data.payments.find((p) => p.id === paymentId);
    const targetBranchId = targetPayment?.branchId || (activeBranchId === 'all' ? (data.branches[0]?.id || 'b1') : activeBranchId);

    const posExpense: Expense | null =
      paymentMethod === 'Kredi Kartı' && cardTax > 0
        ? {
            id: `exp-card-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            branchId: targetBranchId,
            title: `💳 POS/Kart Komisyonu - ${partialPayModal.memberName} (Taksit Tahsilatı)`,
            category: 'Banka & POS Komisyonu',
            amount: cardTax,
            date: paidDate || new Date().toISOString().substring(0, 10),
            paymentMethod: 'Kredi Kartı',
            notes: `${partialPayModal.memberName} - ${payAmt.toLocaleString('tr-TR')} ₺ taksit tahsilatından kesilen banka/POS komisyonu`,
            createdBy: userSession.fullName || 'Sistem (POS Tahsilatı)',
          }
        : null;

    updateData((prev) => ({
      ...prev,
      payments: applyPartialPaymentToInstallment(
        prev.payments,
        paymentId,
        installmentId,
        payAmt,
        paidDate || new Date().toISOString().substring(0, 10),
        paymentMethod,
        cardTax,
        notes
      ),
      expenses: posExpense ? [posExpense, ...(prev.expenses || [])] : (prev.expenses || []),
    }));

    showToast(`💰 ${payAmt.toLocaleString('tr-TR')} ₺ tutarında tahsilat başarıyla kaydedildi.`);
    setPartialPayModal((prev) => ({ ...prev, isOpen: false }));
  };

  // Member Photo File Input Ref & Handler
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [isPhotoUploading, setIsPhotoUploading] = useState<boolean>(false);

  const handleBrowseMemberPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('⚠️ Lütfen geçerli bir resim dosyası seçin (JPG, PNG, WEBP).', 'error');
      return;
    }

    setIsPhotoUploading(true);
    try {
      showToast('⏳ Üye fotoğrafı optimize ediliyor...');
      const res = await uploadAndCompressImage(file, 'member-photos', {
        maxWidth: 800,
        maxHeight: 800,
        quality: 0.82,
        maxSizeBytes: 150 * 1024,
      });

      setFormData((prev) => ({ ...prev, photoUrl: res.url }));
      showToast(`📸 Fotoğraf optimize edildi (${res.sizeKb} KB) ve /uploads/member-photos/ klasörüne kaydedildi!`);
    } catch (err: any) {
      showToast(`❌ Fotoğraf yükleme hatası: ${err.message}`, 'error');
    } finally {
      setIsPhotoUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  // Form State
  const [formData, setFormData] = useState<Partial<Member>>({
    fullName: '',
    tcNo: '',
    phone: '',
    email: '',
    birthDate: '1995-01-01',
    membershipFee: '' as any,
    branchType: 'Fitness',
    membershipType: 'Grup',
    branchId: activeBranchId === 'all' ? (data.branches[0]?.id || 'b1') : activeBranchId,
    instructorId: 'ins-1',
    photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
    allergiesAndConditions: 'Yok',
    healthRestrictions: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    bloodGroup: '0 Rh+',
  });

  // Filtered members list
  const filteredMembers = data.members.filter((m) => {
    // Instructor Isolation: Instructors CANNOT see members added by or assigned to another instructor
    if (userSession.role === 'instructor') {
      if (m.instructorId !== userSession.instructorId) {
        return false;
      }
    }

    const effectiveBranchId =
      userSession.role === 'super_admin'
        ? activeBranchId
        : userSession.branchId || 'all';

    const matchesBranch =
      effectiveBranchId !== 'all'
        ? m.branchId === effectiveBranchId
        : selectedBranchFilter === 'all' || m.branchId === selectedBranchFilter;

    const matchesSearch =
      m.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.phone.includes(searchTerm) ||
      m.tcNo.includes(searchTerm);

    const matchesStatus =
      selectedStatusFilter === 'all' || m.membershipStatus === selectedStatusFilter;

    const matchesType =
      selectedTypeFilter === 'all' || m.branchType === selectedTypeFilter;

    return matchesBranch && matchesSearch && matchesStatus && matchesType;
  });

  // Helper to calculate auto end date from start date and duration in months
  const computeEndDate = (startDateStr?: string, months: number = 1): string => {
    if (!startDateStr) return '';
    const parts = startDateStr.split('-');
    if (parts.length !== 3) return '';
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);

    const d = new Date(year, month, day);
    const numMonths = Number(months || 1);
    const wholeMonths = Math.floor(numMonths);
    const fractionMonth = numMonths - wholeMonths;

    d.setMonth(d.getMonth() + wholeMonths);
    if (fractionMonth > 0) {
      d.setDate(d.getDate() + Math.round(fractionMonth * 30));
    }

    const resYear = d.getFullYear();
    const resMonth = String(d.getMonth() + 1).padStart(2, '0');
    const resDay = String(d.getDate()).padStart(2, '0');
    return `${resYear}-${resMonth}-${resDay}`;
  };

  // Helper to calculate days remaining
  const getDaysRemaining = (endDateStr?: string) => {
    if (!endDateStr) return 999;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const end = new Date(endDateStr);
    end.setHours(0, 0, 0, 0);
    const diffMs = end.getTime() - today.getTime();
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  };

  // Open Add Modal
  const handleOpenAdd = () => {
    setEditingMember(null);
    const defaultInsId =
      userSession.role === 'instructor' && userSession.instructorId
        ? userSession.instructorId
        : data.instructors[0]?.id || 'ins-1';
    const defaultIns = data.instructors.find((i) => i.id === defaultInsId);

    const todayStr = new Date().toISOString().substring(0, 10);
    const defaultMonths = 1;
    const calculatedEndDate = computeEndDate(todayStr, defaultMonths);

    setRegCommissionType('percent');
    setRegCommissionValue(2.5);
    setRegInstructorCommissionType(defaultIns?.commissionType || 'percent');
    setRegInstructorCommissionValue(defaultIns?.commissionRate ?? 15);
    const targetBranch =
      userSession.role === 'super_admin'
        ? activeBranchId === 'all'
          ? data.branches[0]?.id || 'b1'
          : activeBranchId
        : (userSession.branchId && userSession.branchId !== 'all' ? userSession.branchId : (data.branches[0]?.id || 'b1'));

    setFormData({
      fullName: '',
      tcNo: '',
      phone: '+90 5',
      email: '',
      birthDate: '1995-01-01',
      membershipStartDate: todayStr,
      membershipDurationMonths: defaultMonths,
      membershipEndDate: calculatedEndDate,
      membershipFee: '' as any,
      downPayment: '' as any,
      downPaymentMethod: 'Kredi Kartı',
      downPaymentTaxOrFee: '' as any,
      branchType: 'Fitness',
      membershipType: 'Grup',
      branchId: targetBranch,
      instructorId: defaultInsId,
      photoUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=300&auto=format&fit=crop&q=80',
      allergiesAndConditions: 'Yok',
      healthRestrictions: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      emergencyContactTcNo: '',
      emergencyContactBirthDate: '',
      emergencyContactRelationship: 'Anne / Baba',
      bloodGroup: 'A Rh+',
    });
    setIsFormModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (m: Member) => {
    setEditingMember(m);
    const startDate = m.membershipStartDate || m.joinDate || new Date().toISOString().substring(0, 10);
    const months = m.membershipDurationMonths || 1;
    const calculatedEndDate = m.membershipEndDate || computeEndDate(startDate, months);

    const ins = data.instructors.find((i) => i.id === m.instructorId);
    setRegCommissionType('percent');
    setRegCommissionValue(2.5);
    setRegInstructorCommissionType(m.instructorCommissionType || ins?.commissionType || 'percent');
    setRegInstructorCommissionValue(m.instructorCommissionRate ?? ins?.commissionRate ?? 15);

    setFormData({
      ...m,
      membershipStartDate: startDate,
      membershipDurationMonths: months,
      membershipEndDate: calculatedEndDate,
      downPayment: m.downPayment !== undefined ? m.downPayment : '' as any,
      downPaymentMethod: m.downPaymentMethod || 'Kredi Kartı',
      downPaymentTaxOrFee: m.downPaymentTaxOrFee !== undefined ? m.downPaymentTaxOrFee : '' as any,
    });
    setIsFormModalOpen(true);
  };

  // Save Member
  const handleSaveMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.phone) {
      showToast('Lütfen üye adı ve telefon alanını doldurun.', 'error');
      return;
    }

    const assignedInsId =
      userSession.role === 'instructor' && userSession.instructorId
        ? userSession.instructorId
        : formData.instructorId || 'ins-1';
    const assignedInstructor = data.instructors.find((i) => i.id === assignedInsId);

    const startDate = formData.membershipStartDate || formData.joinDate || new Date().toISOString().substring(0, 10);
    const durationMonths = Number(formData.membershipDurationMonths || 1);
    const computedEndDate = computeEndDate(startDate, durationMonths);

    const finalBranchId =
      userSession.role === 'super_admin'
        ? formData.branchId || (activeBranchId === 'all' ? (data.branches[0]?.id || 'b1') : activeBranchId)
        : (userSession.branchId && userSession.branchId !== 'all' ? userSession.branchId : (data.branches[0]?.id || 'b1'));

    const rawTotalFee = formData.membershipFee !== '' && formData.membershipFee !== undefined ? Number(formData.membershipFee) : 0;
    const downPay = formData.downPayment !== '' && formData.downPayment !== undefined ? Number(formData.downPayment) : 0;
    const totalFee = Math.max(rawTotalFee, downPay);
    const downPayMethod = (formData.downPaymentMethod as any) || 'Kredi Kartı';
    let downPayTaxOrFee = 0;
    if (downPayMethod === 'Kredi Kartı' && downPay > 0) {
      if (regCommissionType === 'percent') {
        const pct = Number(regCommissionValue) || 0;
        downPayTaxOrFee = Math.round(((downPay * pct) / 100) * 100) / 100;
      } else {
        downPayTaxOrFee = Number(regCommissionValue) || 0;
      }
    }

    // Instructor commission calculation (deducts card fee first, then calculates instructor commission)
    const numInstCommVal = Number(regInstructorCommissionValue) || 0;
    const {
      netBase: netBaseForTotal,
      instructorCommission: instructorCommAmt,
      netGymRevenue: netGymRevenueCalculated,
      commissionPercentage: commPct,
    } = calculateCommissionAndNetRevenue(
      totalFee,
      downPayTaxOrFee,
      undefined,
      regInstructorCommissionType,
      numInstCommVal
    );

    if (editingMember) {
      // Update
      updateData((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === editingMember.id
            ? ({
                ...m,
                ...formData,
                membershipFee: totalFee,
                downPayment: downPay,
                downPaymentMethod: downPayMethod,
                downPaymentTaxOrFee: downPayTaxOrFee,
                instructorCommissionType: regInstructorCommissionType,
                instructorCommissionRate: numInstCommVal,
                joinDate: startDate,
                membershipStartDate: startDate,
                membershipDurationMonths: durationMonths,
                membershipEndDate: computedEndDate,
                branchId: finalBranchId,
                instructorId: assignedInsId,
              } as Member)
            : m
        ),
        payments: prev.payments.map((p) => {
          const isThisMemberPayment =
            p.memberId === editingMember.id ||
            (p.memberName &&
              editingMember.fullName &&
              p.memberName.trim().toLowerCase() ===
                editingMember.fullName.trim().toLowerCase());

          if (isThisMemberPayment) {
            let updatedPayment: Payment = {
              ...p,
              memberId: editingMember.id,
              memberName: formData.fullName || p.memberName,
              branchId: finalBranchId,
            };

            if (p.status === 'pending') {
              const { netGymRevenue: pNetGymRev, commissionPercentage: pCommPct } =
                calculateCommissionAndNetRevenue(
                  p.totalAmount,
                  p.taxOrCardFee || 0,
                  undefined,
                  regInstructorCommissionType,
                  numInstCommVal
                );
              updatedPayment = {
                ...updatedPayment,
                instructorId: assignedInsId,
                instructorName: assignedInstructor?.fullName || p.instructorName,
                commissionPercentage: pCommPct,
                netGymRevenue: pNetGymRev,
              };
            }
            return updatedPayment;
          }
          return p;
        }),
      }));
      showToast(`✅ ${formData.fullName} üye bilgileri güncellendi.`);
    } else {
      // Create New Member
      const newMemberId = `mem-${Date.now()}`;
      const newMember: Member = {
        id: newMemberId,
        branchId: finalBranchId,
        fullName: formData.fullName || '',
        tcNo: formData.tcNo || '10000000000',
        phone: formData.phone || '',
        email: formData.email || '',
        birthDate: formData.birthDate || '1995-01-01',
        joinDate: startDate,
        membershipStartDate: startDate,
        membershipDurationMonths: durationMonths,
        membershipEndDate: computedEndDate,
        lastVisitDate: new Date().toISOString().substring(0, 10),
        membershipStatus: 'active',
        membershipFee: totalFee,
        downPayment: downPay,
        downPaymentMethod: downPayMethod,
        downPaymentTaxOrFee: downPayTaxOrFee,
        instructorCommissionType: regInstructorCommissionType,
        instructorCommissionRate: numInstCommVal,
        branchType: (formData.branchType as BranchType) || 'Fitness',
        membershipType: formData.membershipType || 'Grup',
        photoUrl:
          formData.photoUrl ||
          'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=300&auto=format&fit=crop&q=80',
        qrCodeId: `QR-LOK-${Math.floor(100 + Math.random() * 900)}`,
        instructorId: assignedInsId,
        allergiesAndConditions: formData.allergiesAndConditions || 'Yok',
        healthRestrictions: formData.healthRestrictions || '',
        emergencyContactName: formData.emergencyContactName || '',
        emergencyContactPhone: formData.emergencyContactPhone || '',
        emergencyContactTcNo: formData.emergencyContactTcNo || '',
        emergencyContactBirthDate: formData.emergencyContactBirthDate || '',
        emergencyContactRelationship: formData.emergencyContactRelationship || '',
        bloodGroup: formData.bloodGroup || '0 Rh+',
      };

      // Automatically generate financial record if membership fee > 0
      const generatedPayments: Payment[] = [];
      if (totalFee > 0) {
        const remainingDebt = Math.max(0, totalFee - downPay);
        const recordId = `pay-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const historyItems: PaymentHistoryItem[] = [];

        // Calculate net revenue deducting card tax/fee if credit card was used for down payment
        const netBaseForDownPay = Math.max(0, downPay - downPayTaxOrFee);

        if (downPay > 0 && remainingDebt > 0) {
          // 1. Taksit: Peşinat (Ödendi)
          historyItems.push({
            id: `hist-${Date.now()}-1`,
            installmentNo: 1,
            dueDate: startDate,
            paidDate: startDate,
            amount: downPay,
            status: 'paid',
            taxOrCardFee: downPayTaxOrFee,
            paymentMethod: downPayMethod,
          });
          // 2. Taksit: Kalan Bakiye (Bekliyor - 1 ay sonrası)
          const nextDueDate = new Date(startDate);
          nextDueDate.setMonth(nextDueDate.getMonth() + 1);
          historyItems.push({
            id: `hist-${Date.now()}-2`,
            installmentNo: 2,
            dueDate: nextDueDate.toISOString().substring(0, 10),
            amount: remainingDebt,
            status: 'pending',
            taxOrCardFee: 0,
          });

          const noteTaxText = downPayTaxOrFee > 0 ? ` (Kart Vergi/Kom.: -${downPayTaxOrFee.toLocaleString()} TL | Net: ${netBaseForDownPay.toLocaleString()} TL)` : '';
          const commNoteText = ` (Eğitmen Kom.: ${regInstructorCommissionType === 'percent' ? `%${commPct}` : `${numInstCommVal.toLocaleString()} TL`})`;

          generatedPayments.push({
            id: recordId,
            branchId: finalBranchId,
            memberId: newMemberId,
            memberName: newMember.fullName,
            totalAmount: totalFee,
            totalInstallments: 2,
            paidInstallments: 1,
            dueDate: startDate,
            paymentDate: startDate,
            paymentMethod: downPayMethod,
            taxOrCardFee: downPayTaxOrFee,
            status: 'pending',
            instructorId: assignedInsId,
            instructorName: assignedInstructor?.fullName,
            commissionPercentage: commPct,
            netGymRevenue: netGymRevenueCalculated,
            history: historyItems,
            notes: `Kayıt Ücreti: ${totalFee.toLocaleString()} TL | Alınan Peşinat: ${downPay.toLocaleString()} TL${noteTaxText} | Kalan: ${remainingDebt.toLocaleString()} TL${commNoteText}`,
            instructorCommissionStatus: 'pending',
          });
        } else if (downPay >= totalFee) {
          // Tamamı Peşin Ödendi
          historyItems.push({
            id: `hist-${Date.now()}-1`,
            installmentNo: 1,
            dueDate: startDate,
            paidDate: startDate,
            amount: totalFee,
            status: 'paid',
            taxOrCardFee: downPayTaxOrFee,
            paymentMethod: downPayMethod,
          });

          const noteTaxText = downPayTaxOrFee > 0 ? ` (Kart Vergi/Kom.: -${downPayTaxOrFee.toLocaleString()} TL | Net: ${Math.max(0, totalFee - downPayTaxOrFee).toLocaleString()} TL)` : '';
          const commNoteText = ` (Eğitmen Kom.: ${regInstructorCommissionType === 'percent' ? `%${commPct}` : `${numInstCommVal.toLocaleString()} TL`})`;

          generatedPayments.push({
            id: recordId,
            branchId: finalBranchId,
            memberId: newMemberId,
            memberName: newMember.fullName,
            totalAmount: totalFee,
            totalInstallments: 1,
            paidInstallments: 1,
            dueDate: startDate,
            paymentDate: startDate,
            paymentMethod: downPayMethod,
            taxOrCardFee: downPayTaxOrFee,
            status: 'paid',
            instructorId: assignedInsId,
            instructorName: assignedInstructor?.fullName,
            commissionPercentage: commPct,
            netGymRevenue: netGymRevenueCalculated,
            history: historyItems,
            notes: `Kayıt Ücreti: Tamamı Peşin Tahsil Edildi (${totalFee.toLocaleString()} TL)${noteTaxText}${commNoteText}`,
            instructorCommissionStatus: 'pending',
          });
        } else {
          // Peşinat Yok, Tamamı Borçlandırıldı
          historyItems.push({
            id: `hist-${Date.now()}-1`,
            installmentNo: 1,
            dueDate: startDate,
            amount: totalFee,
            status: 'pending',
          });

          const commNoteText = ` (Eğitmen Kom.: ${regInstructorCommissionType === 'percent' ? `%${commPct}` : `${numInstCommVal.toLocaleString()} TL`})`;

          generatedPayments.push({
            id: recordId,
            branchId: finalBranchId,
            memberId: newMemberId,
            memberName: newMember.fullName,
            totalAmount: totalFee,
            totalInstallments: 1,
            paidInstallments: 0,
            dueDate: startDate,
            paymentMethod: 'Kredi Kartı',
            taxOrCardFee: 0,
            status: 'pending',
            instructorId: assignedInsId,
            instructorName: assignedInstructor?.fullName,
            commissionPercentage: commPct,
            netGymRevenue: netGymRevenueCalculated,
            history: historyItems,
            notes: `Yeni Üye Kayıt Aidatı (${totalFee.toLocaleString()} TL)${commNoteText}`,
            instructorCommissionStatus: 'pending',
          });
        }
      }

      const cardCommissionExpense: Expense | null =
        downPayMethod === 'Kredi Kartı' && downPayTaxOrFee > 0
          ? {
              id: `exp-pos-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              branchId: finalBranchId,
              title: `💳 POS/Kart Komisyonu - ${newMember.fullName} (Kayıt Peşinatı)`,
              category: 'Banka & POS Komisyonu',
              amount: downPayTaxOrFee,
              date: startDate,
              paymentMethod: 'Kredi Kartı',
              notes: `${newMember.fullName} üyesinin ${downPay.toLocaleString('tr-TR')} ₺ kayıt peşinatı tahsilatından kesilen banka/POS komisyonu`,
              createdBy: userSession.fullName || 'Sistem (Kayıt Peşinatı)',
            }
          : null;

      updateData((prev) => ({
        ...prev,
        members: [newMember, ...prev.members],
        payments: [...generatedPayments, ...prev.payments],
        expenses: cardCommissionExpense
          ? [cardCommissionExpense, ...(prev.expenses || [])]
          : (prev.expenses || []),
      }));

      if (downPay > 0 && totalFee > downPay) {
        showToast(`🎉 ${newMember.fullName} kaydedildi! 💰 ${downPay.toLocaleString()} TL peşinat kasaya işlendi, ${Math.max(0, totalFee - downPay).toLocaleString()} TL kalan borç kaydı oluşturuldu.`);
      } else if (downPay >= totalFee && totalFee > 0) {
        showToast(`🎉 ${newMember.fullName} kaydedildi! 💰 ${totalFee.toLocaleString()} TL tutarındaki tam peşinat kasaya işlendi.`);
      } else {
        showToast(`🎉 ${newMember.fullName} sisteme yeni üye olarak eklendi!`);
      }
    }

    setIsFormModalOpen(false);
  };

  // Delete Member
  const handleDeleteMember = (id: string, name: string) => {
    updateData((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== id),
    }));
    showToast(`${name} kaydı silindi.`, 'info');
  };

  // Open Digital Pass Modal
  const handleOpenDigitalPass = async (m: Member) => {
    setSelectedDigitalPassMember(m);
    const url = await generateQrCodeDataUrl(`BK_JUDO_PASS:${m.qrCodeId}:${m.fullName}`);
    setQrDataUrl(url);
  };

  // Open Member Transfer Modal
  const handleOpenTransfer = (m: Member) => {
    setTransferMember(m);
    const otherBranch = data.branches.find((b) => b.id !== m.branchId)?.id || 'b2';
    setTargetBranchId(otherBranch);
    const defaultIns = data.instructors.find((i) => i.branchId === otherBranch || i.branchId === 'all')?.id || data.instructors[0]?.id || 'ins-1';
    setTargetInstructorId(defaultIns);
    setTransferReason('İkamet / Çalışma lokasyonu değişikliği');
    setPreservePaymentHistory(true);
  };

  // Execute Member Transfer between branches
  const handleExecuteTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferMember) return;

    const currentBranchName = data.branches.find((b) => b.id === transferMember.branchId)?.name || 'Eski Şube';
    const targetBranchObj = data.branches.find((b) => b.id === targetBranchId);
    const targetBranchName = targetBranchObj?.name || 'Yeni Şube';

    updateData((prev) => {
      // 1. Update member's branchId and instructorId
      const updatedMembers = prev.members.map((m) =>
        m.id === transferMember.id
          ? {
              ...m,
              branchId: targetBranchId,
              instructorId: targetInstructorId,
            }
          : m
      );

      // 2. Update payment records branchId for history consistency if enabled
      const updatedPayments = prev.payments.map((p) => {
        const isThisMemberPayment =
          p.memberId === transferMember.id ||
          (p.memberName &&
            transferMember.fullName &&
            p.memberName.trim().toLowerCase() ===
              transferMember.fullName.trim().toLowerCase());

        return isThisMemberPayment && preservePaymentHistory
          ? {
              ...p,
              memberId: transferMember.id,
              branchId: targetBranchId,
            }
          : p;
      });

      return {
        ...prev,
        members: updatedMembers,
        payments: updatedPayments,
      };
    });

    addNotification(
      '🔄 Üye Şube Transferi',
      `${transferMember.fullName} üyesi ${currentBranchName} şubesinden ${targetBranchName} şubesine transfer edildi. Nedeni: ${transferReason}`,
      'general',
      transferMember.id
    );

    showToast(`🎉 ${transferMember.fullName} üyesi ${targetBranchName} şubesine başarıyla transfer edildi!`);
    setTransferMember(null);
  };

  // Payment History Modal Handlers
  const handleCreateMemberDebtInModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!historyMember) return;

    const totalAmt = Number(modalDebtForm.totalAmount) || 0;
    const installmentsCount = Number(modalDebtForm.totalInstallments) || 1;
    const isPaidInitial = modalDebtForm.status === 'paid';
    const isOverdueInitial = modalDebtForm.status === 'overdue';

    let cardTax = 0;
    if (modalDebtForm.paymentMethod === 'Kredi Kartı' && isPaidInitial) {
      if (modalDebtForm.cardCommissionType === 'percent') {
        const pct = Number(modalDebtForm.cardCommissionValue) || 0;
        cardTax = totalAmt > 0 && pct > 0 ? Math.round(((totalAmt * pct) / 100) * 100) / 100 : 0;
      } else {
        cardTax = Number(modalDebtForm.cardCommissionValue) || 0;
      }
    }

    const posExpense: Expense | null =
      modalDebtForm.paymentMethod === 'Kredi Kartı' && isPaidInitial && cardTax > 0
        ? {
            id: `exp-card-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            branchId: historyMember.branchId,
            title: `💳 POS/Kart Komisyonu - ${historyMember.fullName} (Tahsilat)`,
            category: 'Banka & POS Komisyonu',
            amount: cardTax,
            date: modalDebtForm.dueDate || new Date().toISOString().substring(0, 10),
            paymentMethod: 'Kredi Kartı',
            notes: `${historyMember.fullName} - ${totalAmt.toLocaleString('tr-TR')} ₺ kredi kartı tahsilatından kesilen banka/POS komisyonu`,
            createdBy: userSession.fullName || 'Sistem (POS Tahsilatı)',
          }
        : null;

    // If marked as PAID and user wants to deduct from existing debts
    if (isPaidInitial && modalDebtForm.deductFromExistingDebt) {
      const memberOpenDebts = data.payments
        .filter((p) => p.memberId === historyMember.id && p.status !== 'paid')
        .reduce((sum, p) => sum + getPaymentRemainingAmount(p), 0);

      if (memberOpenDebts > 0) {
        const result = applyPaymentToMemberDebts(
          data.payments,
          historyMember.id,
          totalAmt,
          modalDebtForm.dueDate || new Date().toISOString().substring(0, 10),
          modalDebtForm.paymentMethod || 'Kredi Kartı',
          cardTax,
          modalDebtForm.notes || 'Üye borcundan tahsilat yapıldı.'
        );

        let finalPayments = result.updatedPayments;

        // If payment exceeds open debts, record the excess as a paid new package/service
        if (result.excessAmount > 0) {
          const exIns = data.instructors.find((i) => i.id === historyMember.instructorId);
          const exCommType = historyMember.instructorCommissionType || exIns?.commissionType || 'percent';
          const exCommVal = historyMember.instructorCommissionRate ?? exIns?.commissionRate ?? 15;
          const {
            netBase: exNetBase,
            instructorCommission: exInstCommAmt,
            netGymRevenue: exNetRev,
            commissionPercentage: exCommPct,
          } = calculateCommissionAndNetRevenue(
            result.excessAmount,
            result.excessCardFee || 0,
            undefined,
            exCommType,
            exCommVal
          );

          const excessPayment: Payment = {
            id: `pay-excess-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            branchId: historyMember.branchId,
            memberId: historyMember.id,
            memberName: historyMember.fullName,
            totalAmount: result.excessAmount,
            totalInstallments: 1,
            paidInstallments: 1,
            dueDate: modalDebtForm.dueDate || new Date().toISOString().substring(0, 10),
            paymentDate: new Date().toISOString().substring(0, 10),
            paymentMethod: modalDebtForm.paymentMethod || 'Kredi Kartı',
            status: 'paid',
            instructorId: historyMember.instructorId || 'ins-1',
            instructorName: exIns?.fullName,
            commissionPercentage: exCommPct,
            netGymRevenue: exNetRev,
            taxOrCardFee: result.excessCardFee || 0,
            history: [
              {
                id: `hist-excess-${Date.now()}`,
                installmentNo: 1,
                dueDate: modalDebtForm.dueDate || new Date().toISOString().substring(0, 10),
                amount: result.excessAmount,
                status: 'paid',
                paidDate: new Date().toISOString().substring(0, 10),
              },
            ],
            notes: `Borç fazlası peşin ödeme: ${modalDebtForm.notes || 'Hizmet bedeli'}`,
            instructorCommissionStatus: 'pending',
          };
          finalPayments = [excessPayment, ...finalPayments];
        }

        updateData((prev) => ({
          ...prev,
          payments: finalPayments,
          expenses: posExpense ? [posExpense, ...(prev.expenses || [])] : (prev.expenses || []),
        }));

        showToast(
          `💰 ${result.amountDeducted.toLocaleString('tr-TR')} ₺ tutar ${result.affectedCount} adet açık taksitten başarıyla düşüldü!` +
            (result.excessAmount > 0
              ? ` Kalan ${result.excessAmount.toLocaleString('tr-TR')} ₺ peşin ödeme olarak eklendi.`
              : '')
        );

        setIsAddingDebtInModal(false);
        setModalDebtForm({
          totalAmount: '',
          totalInstallments: 1,
          paymentMethod: 'Kredi Kartı',
          dueDate: new Date().toISOString().substring(0, 10),
          status: 'pending',
          notes: '',
          deductFromExistingDebt: true,
          cardCommissionType: 'percent',
          cardCommissionValue: 2.5,
        });
        return;
      }
    }

    const historyItems: PaymentHistoryItem[] = [];
    const installmentAmount = Math.round(totalAmt / installmentsCount);

    for (let i = 1; i <= installmentsCount; i++) {
      const dueDateObj = new Date(modalDebtForm.dueDate || new Date().toISOString().substring(0, 10));
      dueDateObj.setMonth(dueDateObj.getMonth() + (i - 1));
      const dueDateStr = dueDateObj.toISOString().substring(0, 10);

      const itemStatus = isPaidInitial ? 'paid' : isOverdueInitial ? 'overdue' : 'pending';

      historyItems.push({
        id: `hist-${Date.now()}-${i}-${Math.floor(Math.random() * 100)}`,
        installmentNo: i,
        dueDate: dueDateStr,
        amount: installmentAmount,
        status: itemStatus,
        paidDate: isPaidInitial ? new Date().toISOString().substring(0, 10) : undefined,
      });
    }

    const hIns = data.instructors.find((i) => i.id === historyMember.instructorId);
    const hCommType = historyMember.instructorCommissionType || hIns?.commissionType || 'percent';
    const hCommVal = historyMember.instructorCommissionRate ?? hIns?.commissionRate ?? 15;
    const {
      netGymRevenue: hNetGymRev,
      commissionPercentage: hCommPct,
    } = calculateCommissionAndNetRevenue(
      totalAmt,
      cardTax,
      undefined,
      hCommType,
      hCommVal
    );

    const recordTimestamp = Date.now();
    const newPayment: Payment = {
      id: `pay-${recordTimestamp}-${Math.floor(Math.random() * 1000)}`,
      branchId: historyMember.branchId,
      memberId: historyMember.id,
      memberName: historyMember.fullName,
      totalAmount: totalAmt,
      totalInstallments: installmentsCount,
      paidInstallments: isPaidInitial ? installmentsCount : 0,
      dueDate: modalDebtForm.dueDate || new Date().toISOString().substring(0, 10),
      paymentDate: new Date().toISOString().substring(0, 10),
      paymentMethod: modalDebtForm.paymentMethod || 'Kredi Kartı',
      status: modalDebtForm.status,
      instructorId: historyMember.instructorId || 'ins-1',
      instructorName: hIns?.fullName,
      commissionPercentage: hCommPct,
      netGymRevenue: hNetGymRev,
      taxOrCardFee: cardTax,
      history: historyItems,
      notes: modalDebtForm.notes || (modalDebtForm.status === 'pending' ? 'Üyeye yeni borç kaydı oluşturuldu.' : 'Tahsilat kaydı oluşturuldu.'),
      instructorCommissionStatus: 'pending',
    };

    updateData((prev) => ({
      ...prev,
      payments: [newPayment, ...prev.payments],
      expenses: posExpense ? [posExpense, ...(prev.expenses || [])] : (prev.expenses || []),
    }));

    if (modalDebtForm.status === 'pending') {
      showToast(`📌 ${historyMember.fullName} için ${totalAmt.toLocaleString()} TL yeni borç kaydı eklendi.`);
    } else {
      showToast(`💰 ${historyMember.fullName} için ${totalAmt.toLocaleString()} TL tahsilat kaydedildi.`);
    }

    setIsAddingDebtInModal(false);
    setModalDebtForm({
      totalAmount: '',
      totalInstallments: 1,
      paymentMethod: 'Kredi Kartı',
      dueDate: new Date().toISOString().substring(0, 10),
      status: 'pending',
      notes: '',
      deductFromExistingDebt: true,
      cardCommissionType: 'percent',
      cardCommissionValue: 2.5,
    });
  };

  const handlePayOffWholePayment = (paymentId: string) => {
    updateData((prev) => ({
      ...prev,
      payments: prev.payments.map((p) => {
        if (p.id !== paymentId) return p;
        const updatedHistory = p.history.map((h) => ({
          ...h,
          status: 'paid' as const,
          paidDate: h.paidDate || new Date().toISOString().substring(0, 10),
        }));
        return {
          ...p,
          history: updatedHistory,
          paidInstallments: p.totalInstallments,
          status: 'paid' as const,
        };
      }),
    }));
    showToast('✅ Borç/Ödeme kaydı tamamen tahsil edildi.');
  };

  const handleToggleInstallmentInModal = (paymentId: string, installmentId: string) => {
    updateData((prev) => {
      let removedCardFee = 0;
      let targetMemberName = '';
      let wasPaid = false;

      const updatedPayments = prev.payments.map((p) => {
        if (p.id !== paymentId) return p;
        targetMemberName = p.memberName;

        const newHistory = p.history.map((h) => {
          if (h.id !== installmentId) return h;
          const isPaid = h.status === 'paid';
          wasPaid = isPaid;
          if (isPaid) {
            removedCardFee = h.taxOrCardFee || 0;
          }
          return {
            ...h,
            status: isPaid ? 'pending' : 'paid',
            paidDate: isPaid ? undefined : new Date().toISOString().substring(0, 10),
            taxOrCardFee: isPaid ? 0 : h.taxOrCardFee,
          } as PaymentHistoryItem;
        });

        const paidCount = newHistory.filter((h) => h.status === 'paid').length;
        const allPaid = newHistory.length > 0 && paidCount === newHistory.length;
        const anyOverdue = newHistory.some((h) => h.status === 'overdue');
        const newStatus: 'paid' | 'pending' | 'overdue' =
          newHistory.length === 0 ? 'paid' : allPaid ? 'paid' : anyOverdue ? 'overdue' : 'pending';

        const totalHistoryCardFees = newHistory
          .filter((h) => h.status === 'paid')
          .reduce((sum, h) => sum + (h.taxOrCardFee || 0), 0);

        const newTotalAmount = newHistory.reduce((sum, h) => sum + h.amount, 0);

        const { netGymRevenue } = calculateCommissionAndNetRevenue(
          newTotalAmount,
          totalHistoryCardFees,
          p.commissionPercentage,
          undefined,
          undefined,
          p.netGymRevenue,
        );

        return {
          ...p,
          history: newHistory,
          paidInstallments: paidCount,
          status: newStatus,
          taxOrCardFee: totalHistoryCardFees,
          netGymRevenue,
        };
      });

      let updatedExpenses = prev.expenses;
      if (wasPaid && removedCardFee > 0) {
        const expIdx = updatedExpenses.findIndex(
          (e) =>
            e.category === 'Banka & POS Komisyonu' &&
            e.amount === removedCardFee &&
            (e.title.includes(targetMemberName) || (e.notes && e.notes.includes(targetMemberName))),
        );
        if (expIdx !== -1) {
          updatedExpenses = updatedExpenses.filter((_, idx) => idx !== expIdx);
        }
      }

      return {
        ...prev,
        payments: updatedPayments,
        expenses: updatedExpenses,
      };
    });
    showToast('Taksit durumu güncellendi.');
  };

  const handleDeletePaymentInModal = (paymentId: string) => {
    updateData((prev) => ({
      ...prev,
      payments: prev.payments.filter((p) => p.id !== paymentId),
    }));
    showToast('🗑️ Ödeme/borç kaydı silindi.', 'info');
  };

  return (
    <div className="space-y-6">
      {/* Header & Export Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 sm:p-5 rounded-2xl shadow-xl min-w-0">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="break-words">Üye Yönetimi ve Kayıt Listesi</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1 break-words">
            {filteredMembers.length} kayıtlı üye listeleniyor. Dijital QR üye kartları oluşturabilir ve üyelikleri yönetebilirsiniz.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => exportMembersToExcel(filteredMembers)}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700 rounded-xl text-xs font-semibold transition"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Excel İndir</span>
          </button>
          <button
            onClick={() => exportMembersToPdf(filteredMembers)}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-rose-400 border border-slate-700 rounded-xl text-xs font-semibold transition"
          >
            <FileText className="w-4 h-4" />
            <span>PDF İndir</span>
          </button>
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition shadow-lg shadow-emerald-500/20"
          >
            <UserPlus className="w-4 h-4" />
            <span>Yeni Üye Kaydı</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-900/90 border border-slate-800 p-4 rounded-2xl">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
          <input
            type="text"
            placeholder="İsim, telefon veya T.C. ara..."
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* Branch Filter */}
        {activeBranchId === 'all' && userSession.role !== 'branch_admin' && userSession.branchId === 'all' && (
          <select
            value={selectedBranchFilter}
            onChange={(e) => handleBranchFilterChange(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">🏢 Tüm Şubeler</option>
            {data.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}

        {/* Status Filter */}
        <select
          value={selectedStatusFilter}
          onChange={(e) => handleStatusFilterChange(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="all">⚡️ Tüm Durumlar</option>
          <option value="active">✅ Aktif Üyeler</option>
          <option value="frozen">❄️ Dondurulan Üyeler</option>
          <option value="expired">⚠️ Süresi Bitenler</option>
        </select>

        {/* Activity Type Filter */}
        <select
          value={selectedTypeFilter}
          onChange={(e) => handleTypeFilterChange(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="all">🥋 Tüm Branşlar</option>
          {(data.sportsCategories || ['Judo', 'Fitness', 'Pilates', 'CrossFit', 'PT (Özel Ders)', 'Grup Dersi', 'Yoga & Flex']).map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Members Grid / Cards */}
      {(() => {
        const totalPages = Math.ceil(filteredMembers.length / PAGE_SIZE) || 1;
        const safePage = Math.min(currentPage, totalPages);
        const paginatedMembers = filteredMembers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

        return (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredMembers.length === 0 ? (
                <div className="col-span-full text-center py-12 bg-slate-900 border border-slate-800 rounded-2xl text-slate-400 text-sm">
                  Arama kriterlerine uygun üye kaydı bulunamadı.
                </div>
              ) : (
                paginatedMembers.map((m) => {
                  const branch = data.branches.find((b) => b.id === m.branchId);
                  const instructor = data.instructors.find((i) => i.id === m.instructorId);

                  return (
                    <div
                      key={m.id}
                      className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-lg transition-all flex flex-col justify-between group"
                    >
                      <div>
                        {/* Top Header */}
                        <div className="flex items-start justify-between gap-3 mb-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={m.photoUrl}
                              alt={m.fullName}
                              loading="lazy"
                              decoding="async"
                              className="w-12 h-12 rounded-xl object-cover border border-slate-700 shrink-0 bg-slate-950"
                            />
                            <div>
                              <h3 className="font-bold text-sm text-white group-hover:text-emerald-400 transition">
                                {m.fullName}
                              </h3>
                              <p className="text-[11px] text-slate-400">{branch?.name || 'Şube'}</p>
                              <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                {m.branchType} ({m.membershipType})
                              </span>
                            </div>
                          </div>

                          <button
                            onClick={() => handleOpenDigitalPass(m)}
                            title="Dijital QR Geçiş Kartını Göster"
                            className="p-2 bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-slate-300 rounded-xl transition border border-slate-700"
                          >
                            <QrCode className="w-5 h-5" />
                          </button>
                        </div>

                        {/* Info Details */}
                        <div className="space-y-1.5 text-xs text-slate-300 bg-slate-800/50 p-3 rounded-xl border border-slate-800 mb-3">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">Telefon:</span>
                            <span className="font-mono">{m.phone}</span>
                          </div>
                          {m.birthDate && (
                            <div className="flex items-center justify-between">
                              <span className="text-slate-400">Doğum Tarihi:</span>
                              <span className="font-semibold text-slate-200">
                                {m.birthDate.split('-').reverse().join('.')}
                              </span>
                            </div>
                          )}
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">Eğitmen:</span>
                            <span className="font-semibold text-emerald-400">{instructor?.fullName || 'Atanmadı'}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">Başlangıç Tarihi:</span>
                            <span className="font-semibold text-cyan-300">
                              {(m.membershipStartDate || m.joinDate) ? (m.membershipStartDate || m.joinDate).split('-').reverse().join('.') : 'Bilinmiyor'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">Üyelik Süresi:</span>
                            <span className="font-semibold text-emerald-300">{m.membershipDurationMonths ? String(m.membershipDurationMonths).replace('.', ',') : 1} Ay</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">Bitiş Tarihi:</span>
                            <span className="font-bold text-amber-300">{m.membershipEndDate ? m.membershipEndDate.split('-').reverse().join('.') : 'Bilinmiyor'}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">Üyelik Ücreti:</span>
                            <span className="font-bold text-white">{(m.membershipFee || 0).toLocaleString('tr-TR')} ₺</span>
                          </div>
                          {m.downPayment !== undefined && Number(m.downPayment) > 0 && (
                            <div className="flex items-center justify-between text-[11px] text-emerald-400 bg-emerald-950/20 px-2 py-0.5 rounded border border-emerald-500/20">
                              <span>Alınan Peşinat:</span>
                              <span className="font-bold">+{Number(m.downPayment).toLocaleString('tr-TR')} ₺</span>
                            </div>
                          )}
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">Son Giriş:</span>
                            <span className="text-slate-300">{m.lastVisitDate || 'Yok'}</span>
                          </div>

                          {(m.emergencyContactName || m.emergencyContactPhone || m.emergencyContactTcNo || m.emergencyContactBirthDate) && (
                            <div className="pt-2 mt-1 border-t border-slate-700/60 space-y-1 text-[11px]">
                              <div className="flex items-center justify-between">
                                <span className="text-slate-400">Acil Durum Yakını:</span>
                                <span className="font-semibold text-emerald-300 truncate max-w-[150px]">
                                  {m.emergencyContactName || '-'} {m.emergencyContactRelationship ? `(${m.emergencyContactRelationship})` : ''}
                                </span>
                              </div>
                              {m.emergencyContactPhone && (
                                <div className="flex items-center justify-between text-[10px]">
                                  <span className="text-slate-400">Yakını Telefon:</span>
                                  <span className="font-mono text-slate-300">{m.emergencyContactPhone}</span>
                                </div>
                              )}
                              {m.emergencyContactTcNo && (
                                <div className="flex items-center justify-between text-[10px]">
                                  <span className="text-slate-400">Yakını T.C. No:</span>
                                  <span className="font-mono text-slate-300">{m.emergencyContactTcNo}</span>
                                </div>
                              )}
                              {m.emergencyContactBirthDate && (
                                <div className="flex items-center justify-between text-[10px]">
                                  <span className="text-slate-400">Yakını Doğum T.:</span>
                                  <span className="text-slate-300">{m.emergencyContactBirthDate.split('-').reverse().join('.')}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Üyelik Bitiş Tarihi Hatırlatıcısı & Uyarısı */}
                        {(() => {
                          const daysRem = getDaysRemaining(m.membershipEndDate);
                          const formattedDate = m.membershipEndDate ? m.membershipEndDate.split('-').reverse().join('.') : 'Bilinmiyor';

                          if (daysRem <= 0) {
                            return (
                              <div className="p-2.5 bg-rose-950/60 border border-rose-800/80 text-rose-200 text-xs rounded-xl flex items-center justify-between gap-2 mb-3 shadow-md">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 animate-pulse" />
                                  <span className="font-bold truncate">🚨 Üyelik Süresi Doldu!</span>
                                </div>
                                <button
                                  onClick={() => {
                                    const cleanPhone = m.phone.replace(/[^0-9]/g, '');
                                    const msg = `Sayın ${m.fullName}, kulüp üyeliğiniz ${formattedDate} tarihinde sona ermiştir. Yenileme avantajları ve antrenmanlarınıza devam etmek için lütfen kulübümüzle iletişime geçiniz.`;
                                    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
                                  }}
                                  className="px-2.5 py-1 bg-rose-500 hover:bg-rose-400 text-slate-950 font-black rounded-lg text-[10px] transition shrink-0 flex items-center gap-1 shadow"
                                  title="WhatsApp Hatırlatması Gönder"
                                >
                                  <MessageSquare className="w-3 h-3" />
                                  <span>Hatırlat</span>
                                </button>
                              </div>
                            );
                          } else if (daysRem <= 10) {
                            return (
                              <div className="p-2.5 bg-amber-950/50 border border-amber-800/70 text-amber-200 text-xs rounded-xl flex items-center justify-between gap-2 mb-3 shadow-md">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                                  <span className="font-bold truncate">⚠️ Bitişe {daysRem} Gün Kaldı</span>
                                </div>
                                <button
                                  onClick={() => {
                                    const cleanPhone = m.phone.replace(/[^0-9]/g, '');
                                    const msg = `Sayın ${m.fullName}, kulüp üyeliğiniz ${formattedDate} tarihinde sona erecektir (${daysRem} gün kaldı). Özel yenileme fırsatları için şubenizle iletişime geçebilirsiniz.`;
                                    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
                                  }}
                                  className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-lg text-[10px] transition shrink-0 flex items-center gap-1 shadow"
                                  title="WhatsApp Hatırlatması Gönder"
                                >
                                  <MessageSquare className="w-3 h-3" />
                                  <span>Hatırlat</span>
                                </button>
                              </div>
                            );
                          } else {
                            return (
                              <div className="p-2 bg-emerald-950/30 border border-emerald-800/40 text-emerald-300 text-[11px] rounded-xl flex items-center justify-between mb-3">
                                <span className="flex items-center gap-1.5">
                                  <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                                  <span>Bitiş: <strong>{formattedDate}</strong></span>
                                </span>
                                <span className="text-[10px] bg-emerald-500/10 px-2 py-0.5 rounded text-emerald-400 font-bold border border-emerald-500/20">
                                  {daysRem} gün var
                                </span>
                              </div>
                            );
                          }
                        })()}

                        {/* Health Warning if any */}
                        {m.healthRestrictions && (
                          <div className="p-2 bg-amber-950/40 border border-amber-800/50 text-amber-200 text-[11px] rounded-xl flex items-center gap-1.5 mb-3">
                            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                            <span className="truncate">Sakatlık: {m.healthRestrictions}</span>
                          </div>
                        )}
                      </div>

                      {/* Card Footer Actions */}
                      <div className="flex items-center justify-between pt-3 border-t border-slate-800 text-xs">
                        <span
                          className={`font-semibold text-[11px] ${
                            m.membershipStatus === 'active'
                              ? 'text-emerald-400'
                              : m.membershipStatus === 'frozen'
                              ? 'text-sky-400'
                              : 'text-rose-400'
                          }`}
                        >
                          ● {m.membershipStatus === 'active' ? 'Aktif Üye' : m.membershipStatus === 'frozen' ? 'Donduruldu' : 'Süresi Doldu'}
                        </span>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            onClick={() => {
                              setHistoryMember(m);
                              setIsAddingDebtInModal(false);
                            }}
                            className="p-1.5 text-emerald-400 hover:text-emerald-300 hover:bg-slate-800 rounded-lg transition flex items-center gap-1 font-semibold text-[11px] border border-emerald-500/30 bg-emerald-500/10 px-2"
                            title="Tüm Ödeme ve Borç Geçmişi"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>Borç & Ödemeler</span>
                          </button>
                          <button
                            onClick={() => handleOpenTransfer(m)}
                            className="p-1.5 text-sky-400 hover:text-sky-300 hover:bg-slate-800 rounded-lg transition"
                            title="Şubeler Arası Transfer Et"
                          >
                            <ArrowRightLeft className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(m)}
                            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition"
                            title="Düzenle"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setMemberToDelete(m)}
                            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition"
                            title="Sil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-md">
                <div className="text-xs text-slate-400">
                  Toplam <span className="font-bold text-white">{filteredMembers.length}</span> üyeden{' '}
                  <span className="font-bold text-emerald-400">
                    {(safePage - 1) * PAGE_SIZE + 1} - {Math.min(safePage * PAGE_SIZE, filteredMembers.length)}
                  </span>{' '}
                  arası gösteriliyor (Sayfa {safePage} / {totalPages})
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={safePage === 1}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 text-xs font-semibold rounded-xl transition border border-slate-700 flex items-center gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Önceki</span>
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
                    .map((p, idx, arr) => {
                      const prev = arr[idx - 1];
                      return (
                        <React.Fragment key={p}>
                          {prev && p - prev > 1 && <span className="text-slate-500 text-xs px-1">...</span>}
                          <button
                            type="button"
                            onClick={() => setCurrentPage(p)}
                            className={`min-w-[32px] h-8 text-xs font-bold rounded-xl transition ${
                              p === safePage
                                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                            }`}
                          >
                            {p}
                          </button>
                        </React.Fragment>
                      );
                    })}

                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage === totalPages}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 text-xs font-semibold rounded-xl transition border border-slate-700 flex items-center gap-1"
                  >
                    <span>Sonraki</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        );
      })()}

      {/* Add / Edit Member Modal */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md p-2 sm:p-4 flex items-start sm:items-center justify-center">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative my-2 sm:my-8 max-h-[92vh] flex flex-col">
            <button
              onClick={() => setIsFormModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800 z-10"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="shrink-0 pr-8 mb-4">
              <h3 className="text-xl font-bold mb-1 text-white">
                {editingMember ? 'Üye Bilgilerini Düzenle' : 'Yeni Üye Kayıt Formu'}
              </h3>
              <p className="text-xs text-slate-400">
                Kişisel bilgiler, sağlık durumu, acil durum yakını ve antrenör eşleşmesi.
              </p>
            </div>

            <form onSubmit={handleSaveMember} className="space-y-4 overflow-y-auto pr-1 flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Ad Soyad *</label>
                  <input
                    type="text"
                    required
                    value={formData.fullName || ''}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                    placeholder="Örn: Ahmet Kaya"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">T.C. Kimlik No</label>
                  <input
                    type="text"
                    value={formData.tcNo || ''}
                    onChange={(e) => setFormData({ ...formData, tcNo: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                    placeholder="11 haneli TC No"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300 flex items-center justify-between">
                    <span>Doğum Tarihi *</span>
                    {formData.birthDate && (
                      <span className="text-[10px] text-emerald-400 font-normal">
                        ({new Date().getFullYear() - new Date(formData.birthDate).getFullYear()} Yaş)
                      </span>
                    )}
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.birthDate || '1995-01-01'}
                    onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Telefon *</label>
                  <input
                    type="text"
                    required
                    value={formData.phone || ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                    placeholder="+90 532 ..."
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">E-posta</label>
                  <input
                    type="email"
                    value={formData.email || ''}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                    placeholder="ornek@gmail.com"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Kayıt Olunan Şube</label>
                  {userSession.role !== 'super_admin' ? (
                    <div className="w-full bg-slate-800/80 border border-emerald-500/40 rounded-xl p-2.5 text-emerald-300 font-bold text-xs flex items-center justify-between">
                      <span>📍 {data.branches.find((b) => b.id === userSession.branchId)?.name || 'Kayıtlı Şubeniz'}</span>
                      <span className="text-[10px] bg-emerald-500/20 px-2 py-0.5 rounded text-emerald-400 font-medium">Sabit Şube</span>
                    </div>
                  ) : (
                    <select
                      value={formData.branchId || (activeBranchId === 'all' ? (data.branches[0]?.id || 'b1') : activeBranchId)}
                      onChange={(e) => setFormData({ ...formData, branchId: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                    >
                      {data.branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Branş Aktivitesi</label>
                  <select
                    value={formData.branchType || 'Judo'}
                    onChange={(e) => setFormData({ ...formData, branchType: e.target.value as BranchType })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                  >
                    {(data.sportsCategories || ['Judo', 'Fitness', 'Pilates', 'CrossFit', 'PT (Özel Ders)', 'Grup Dersi', 'Yoga & Flex']).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Üyelik Türü & Paket</label>
                  <select
                    value={formData.membershipType || 'Grup'}
                    onChange={(e) => setFormData({ ...formData, membershipType: e.target.value as any })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Grup">Grup Üyeliği</option>
                    <option value="PT">Birebir PT</option>
                    <option value="Her İkisi">Her İkisi (VIP)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Üyelik Ücreti (TL)</label>
                  <input
                    type="number"
                    placeholder="Örn: 4500"
                    value={formData.membershipFee === undefined || formData.membershipFee === '' ? '' : formData.membershipFee}
                    onChange={(e) => setFormData({ ...formData, membershipFee: e.target.value === '' ? '' : Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Alınan Peşinat (TL) ve Ödeme Yöntemi */}
                <div className="space-y-2 col-span-1">
                  <div>
                    <label className="block font-semibold mb-1 text-emerald-400 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Alınan Peşinat (TL)</span>
                      </span>
                      {formData.membershipFee !== '' && formData.membershipFee !== undefined && Number(formData.membershipFee) > 0 && (
                        <span className="text-[10px] text-slate-400 font-normal">
                          Kalan: {Math.max(0, Number(formData.membershipFee) - Number(formData.downPayment || 0)).toLocaleString('tr-TR')} ₺
                        </span>
                      )}
                    </label>
                    <input
                      type="number"
                      placeholder="Örn: 1500 (Peşin tahsil edilen)"
                      value={formData.downPayment === undefined || formData.downPayment === '' ? '' : formData.downPayment}
                      onChange={(e) => {
                        const newDown = e.target.value === '' ? '' : Number(e.target.value);
                        const numDown = Number(newDown) || 0;
                        const numVal = Number(regCommissionValue) || 0;
                        const calcTL = regCommissionType === 'percent'
                          ? (numDown > 0 && numVal > 0 ? Math.round(((numDown * numVal) / 100) * 100) / 100 : 0)
                          : (numVal > 0 ? numVal : 0);
                        setFormData((prev) => ({
                          ...prev,
                          downPayment: newDown as any,
                          downPaymentTaxOrFee: (prev.downPaymentMethod || 'Kredi Kartı') === 'Kredi Kartı' ? calcTL : 0,
                        }));
                      }}
                      className="w-full bg-slate-800 border border-emerald-500/50 rounded-xl p-2.5 text-emerald-300 font-bold focus:ring-2 focus:ring-emerald-500 placeholder:text-slate-500 placeholder:font-normal"
                    />
                  </div>

                  {/* Peşinat varsa Ödeme Yöntemi Seçimi */}
                  {Number(formData.downPayment || 0) > 0 && (
                    <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-[11px] font-semibold text-slate-300">Peşinat Ödeme Yöntemi</label>
                        <select
                          value={formData.downPaymentMethod || 'Kredi Kartı'}
                          onChange={(e) => {
                            const newMethod = e.target.value as any;
                            const numDown = Number(formData.downPayment) || 0;
                            const numVal = Number(regCommissionValue) || 0;
                            const calcTL = newMethod === 'Kredi Kartı'
                              ? (regCommissionType === 'percent'
                                ? (numDown > 0 && numVal > 0 ? Math.round(((numDown * numVal) / 100) * 100) / 100 : 0)
                                : (numVal > 0 ? numVal : 0))
                              : 0;
                            setFormData((prev) => ({
                              ...prev,
                              downPaymentMethod: newMethod,
                              downPaymentTaxOrFee: calcTL,
                            }));
                          }}
                          className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100 font-semibold"
                        >
                          <option value="Kredi Kartı">💳 Kredi Kartı</option>
                          <option value="Nakit">💵 Nakit</option>
                          <option value="Havale/EFT">🏦 Havale / EFT</option>
                        </select>
                      </div>

                      {/* Kredi Kartı Seçildiyse Açılan Komisyon Seçici */}
                      {(formData.downPaymentMethod || 'Kredi Kartı') === 'Kredi Kartı' && (
                        <div className="pt-2 border-t border-slate-800/80">
                          <CardCommissionSelector
                            baseAmount={Number(formData.downPayment) || 0}
                            commissionType={regCommissionType}
                            commissionValue={regCommissionValue}
                            onChangeType={(type) => {
                              setRegCommissionType(type);
                              const bAmt = Number(formData.downPayment) || 0;
                              const numVal = Number(regCommissionValue) || 0;
                              const calcTL = type === 'percent'
                                ? (bAmt > 0 && numVal > 0 ? Math.round(((bAmt * numVal) / 100) * 100) / 100 : 0)
                                : (numVal > 0 ? numVal : 0);
                              setFormData({ ...formData, downPaymentTaxOrFee: calcTL });
                            }}
                            onChangeValue={(val) => {
                              setRegCommissionValue(val);
                              const bAmt = Number(formData.downPayment) || 0;
                              const numVal = val === '' ? 0 : Number(val);
                              const calcTL = regCommissionType === 'percent'
                                ? (bAmt > 0 && numVal > 0 ? Math.round(((bAmt * numVal) / 100) * 100) / 100 : 0)
                                : (numVal > 0 ? numVal : 0);
                              setFormData({ ...formData, downPaymentTaxOrFee: calcTL });
                            }}
                            title="💳 Peşinat Kart Komisyonu"
                            subtitle="Komisyon tutarı Finans -> Giderler (Banka & POS Komisyonu) bölümüne otomatik gider yazılır ve salon net kârından düşülür."
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {formData.membershipFee !== '' && formData.membershipFee !== undefined && Number(formData.membershipFee) > 0 && (
                    <p className="text-[10px] text-slate-400 mt-1">
                      {Number(formData.downPayment || 0) >= Number(formData.membershipFee) ? (
                        <span className="text-emerald-400 font-semibold">✓ Ücretin tamamı peşin tahsil edilecek.</span>
                      ) : Number(formData.downPayment || 0) > 0 ? (
                        <span className="text-amber-400 font-medium">
                          ⚡ {Number(formData.downPayment).toLocaleString('tr-TR')} ₺ peşinat tahsil edilecek, {Math.max(0, Number(formData.membershipFee) - Number(formData.downPayment)).toLocaleString('tr-TR')} ₺ borç kaydı açılacak.
                        </span>
                      ) : (
                        <span>💡 Peşinat girilmezse ücretin tamamı bekleyen borç olarak açılır.</span>
                      )}
                    </p>
                  )}
                </div>

                {/* Üyelik Başlangıç Tarihi */}
                <div>
                  <label className="block font-semibold mb-1 text-slate-300 text-cyan-300 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Üyelik Başlangıç Tarihi *</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.membershipStartDate || new Date().toISOString().substring(0, 10)}
                    onChange={(e) => {
                      const newStart = e.target.value;
                      const months = Number(formData.membershipDurationMonths || 1);
                      const newEnd = computeEndDate(newStart, months);
                      setFormData({
                        ...formData,
                        membershipStartDate: newStart,
                        membershipEndDate: newEnd,
                      });
                    }}
                    className="w-full bg-slate-800 border border-cyan-500/50 rounded-xl p-2.5 text-cyan-200 font-bold focus:ring-2 focus:ring-cyan-500"
                  />
                </div>

                {/* Üyelik Süresi (Ay) */}
                <div>
                  <label className="block font-semibold mb-1 text-slate-300 text-emerald-300 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Üyelik Süresi (Ay) *</span>
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={[1, 2, 2.5, 3, 5, 6, 9, 12, 18, 24].includes(Number(formData.membershipDurationMonths)) ? Number(formData.membershipDurationMonths) : 'custom'}
                      onChange={(e) => {
                        const val = e.target.value;
                        const months = val === 'custom' ? 1 : Number(val);
                        const start = formData.membershipStartDate || new Date().toISOString().substring(0, 10);
                        const newEnd = computeEndDate(start, months);
                        setFormData({
                          ...formData,
                          membershipDurationMonths: months,
                          membershipEndDate: newEnd,
                        });
                      }}
                      className="flex-1 bg-slate-800 border border-emerald-500/50 rounded-xl p-2.5 text-emerald-300 font-bold focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value={1}>1 Ay (30 Gün)</option>
                      <option value={2}>2 Ay (60 Gün)</option>
                      <option value={2.5}>2,5 Ay (75 Gün)</option>
                      <option value={3}>3 Ay (Çeyrek Dönem)</option>
                      <option value={5}>5 Ay (150 Gün)</option>
                      <option value={6}>6 Ay (Yarı Yıl)</option>
                      <option value={9}>9 Ay (Okul Sezonu)</option>
                      <option value={12}>12 Ay (1 Tam Yıl)</option>
                      <option value={18}>18 Ay (1.5 Yıl)</option>
                      <option value={24}>24 Ay (2 Yıl)</option>
                      <option value="custom">Özel Ay Gir...</option>
                    </select>
                    {(![1, 2, 2.5, 3, 5, 6, 9, 12, 18, 24].includes(Number(formData.membershipDurationMonths))) && (
                      <input
                        type="number"
                        min={0.5}
                        step="0.5"
                        max={120}
                        value={formData.membershipDurationMonths || 1}
                        onChange={(e) => {
                          const months = Math.max(0.5, Number(e.target.value) || 1);
                          const start = formData.membershipStartDate || new Date().toISOString().substring(0, 10);
                          const newEnd = computeEndDate(start, months);
                          setFormData({
                            ...formData,
                            membershipDurationMonths: months,
                            membershipEndDate: newEnd,
                          });
                        }}
                        className="w-20 bg-slate-800 border border-emerald-500/50 rounded-xl p-2.5 text-emerald-300 font-bold text-center"
                        placeholder="Ay"
                      />
                    )}
                  </div>
                </div>

                {/* Otomatik Bitiş Tarihi (Hesaplanan) */}
                <div>
                  <label className="block font-semibold mb-1 text-slate-300 text-amber-300 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
                    <span>Otomatik Bitiş Tarihi</span>
                  </label>
                  <input
                    type="date"
                    disabled
                    value={formData.membershipEndDate || computeEndDate(formData.membershipStartDate || new Date().toISOString().substring(0, 10), formData.membershipDurationMonths || 1)}
                    className="w-full bg-slate-900/90 border border-amber-500/40 rounded-xl p-2.5 text-amber-300 font-extrabold cursor-not-allowed opacity-90"
                  />
                  <p className="text-[10px] text-amber-400/80 mt-1">
                    ⚡ {formData.membershipDurationMonths ? String(formData.membershipDurationMonths).replace('.', ',') : 1} ay süresine göre otomatik hesaplandı.
                  </p>
                </div>

                {/* Sorumlu Eğitmen ve Eğitmen Komisyonu */}
                <div className="col-span-1 md:col-span-2 bg-slate-900/90 border border-amber-500/30 rounded-2xl p-3.5 space-y-3 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-300">
                        <UserCheck className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-xs text-amber-300 flex items-center gap-1.5">
                          Sorumlu Eğitmen & Komisyon Oranı
                        </h4>
                        <p className="text-[10px] text-slate-400">Üyelik ücretinden eğitmene ayrılacak hakediş komisyonunu belirleyin</p>
                      </div>
                    </div>

                    {/* Canlı Hesaplanan Önizleme */}
                    {(() => {
                      const totalAmt = Number(formData.membershipFee) || 0;
                      const dPay = Number(formData.downPayment) || 0;
                      const cardFee = (formData.downPaymentMethod || 'Kredi Kartı') === 'Kredi Kartı' && dPay > 0 ? (Number(formData.downPaymentTaxOrFee) || 0) : 0;
                      const commVal = Number(regInstructorCommissionValue) || 0;
                      const {
                        instructorCommission: estComm,
                        netGymRevenue: netClubRev,
                        commissionPercentage: effPct,
                      } = calculateCommissionAndNetRevenue(
                        totalAmt,
                        cardFee,
                        undefined,
                        regInstructorCommissionType,
                        commVal
                      );
                      if (totalAmt <= 0) return null;
                      return (
                        <div className="flex items-center gap-1.5 text-[11px]">
                          <span className="bg-amber-500/20 text-amber-300 px-2.5 py-1 rounded-lg font-bold border border-amber-500/40 flex items-center gap-1">
                            🎯 Eğitmen: <strong className="font-extrabold">{estComm.toLocaleString('tr-TR')} ₺</strong> ({`%${effPct}`})
                          </span>
                          <span className="bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-lg font-bold border border-emerald-500/40 hidden sm:inline-flex items-center gap-1">
                            🏢 Kulüp Net: <strong className="font-extrabold">{netClubRev.toLocaleString('tr-TR')} ₺</strong>
                          </span>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-0.5">
                    {/* Sorumlu Eğitmen */}
                    <div>
                      <label className="block font-semibold mb-1 text-slate-300 text-xs">
                        Sorumlu Eğitmen *
                      </label>
                      {userSession.role === 'instructor' ? (
                        <input
                          type="text"
                          disabled
                          value={`${userSession.name} (Siz)`}
                          className="w-full bg-slate-800/80 border border-emerald-500/40 rounded-xl p-2.5 text-emerald-300 font-bold text-xs"
                        />
                      ) : (
                        <select
                          value={formData.instructorId || 'ins-1'}
                          onChange={(e) => {
                            const insId = e.target.value;
                            const ins = data.instructors.find((i) => i.id === insId);
                            if (ins) {
                              setRegInstructorCommissionType(ins.commissionType || 'percent');
                              setRegInstructorCommissionValue(ins.commissionRate ?? 15);
                            }
                            setFormData((prev) => ({ ...prev, instructorId: insId }));
                          }}
                          className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-medium text-xs focus:ring-2 focus:ring-amber-500"
                        >
                          {data.instructors.map((ins) => (
                            <option key={ins.id} value={ins.id}>
                              {ins.fullName} ({ins.specialty}) {ins.commissionRate !== undefined ? `[Standart: %${ins.commissionRate}]` : ''}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    {/* Eğitmen Komisyonu Seçici */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block font-semibold text-slate-300 text-xs">
                          Eğitmen Komisyonu
                        </label>

                        {/* Toggle % Yüzde / ₺ Sabit */}
                        <div className="flex items-center gap-0.5 bg-slate-950 p-0.5 rounded-lg border border-slate-700">
                          <button
                            type="button"
                            onClick={() => {
                              if (regInstructorCommissionType === 'fixed') {
                                const total = Number(formData.membershipFee) || 0;
                                const pct = total > 0 ? Math.round(((Number(regInstructorCommissionValue) || 0) / total) * 100) : 15;
                                setRegInstructorCommissionValue(pct);
                              }
                              setRegInstructorCommissionType('percent');
                            }}
                            className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition ${
                              regInstructorCommissionType === 'percent'
                                ? 'bg-amber-500 text-slate-950 shadow'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            % Yüzde
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (regInstructorCommissionType === 'percent') {
                                const total = Number(formData.membershipFee) || 0;
                                const fixedAmt = Math.round(total * ((Number(regInstructorCommissionValue) || 0) / 100));
                                setRegInstructorCommissionValue(fixedAmt);
                              }
                              setRegInstructorCommissionType('fixed');
                            }}
                            className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition ${
                              regInstructorCommissionType === 'fixed'
                                ? 'bg-amber-500 text-slate-950 shadow'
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
                          value={regInstructorCommissionValue === undefined || regInstructorCommissionValue === '' ? '' : regInstructorCommissionValue}
                          onChange={(e) =>
                            setRegInstructorCommissionValue(e.target.value === '' ? '' : Number(e.target.value))
                          }
                          className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-bold pr-10 focus:ring-2 focus:ring-amber-500 text-xs"
                          placeholder={regInstructorCommissionType === 'percent' ? 'Örn: 15' : 'Örn: 750'}
                        />
                        <span className="absolute right-3 top-2.5 text-slate-400 font-bold text-xs pointer-events-none">
                          {regInstructorCommissionType === 'percent' ? '%' : '₺'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-[10.5px] text-slate-400 leading-relaxed">
                    💡 Üye kaydedildiğinde Finans bölümüne otomatik olarak borç ve tahsilat kayıtları açılır. Belirlediğiniz bu komisyon, Finans & Eğitmen Hakediş sayfasına anında yansır; sonradan finans sekmesinden düzeltme yapmanıza gerek kalmaz.
                  </p>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Kan Grubu</label>
                  <select
                    value={formData.bloodGroup || '0 Rh+'}
                    onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="0 Rh+">0 Rh+</option>
                    <option value="0 Rh-">0 Rh-</option>
                    <option value="A Rh+">A Rh+</option>
                    <option value="A Rh-">A Rh-</option>
                    <option value="B Rh+">B Rh+</option>
                    <option value="B Rh-">B Rh-</option>
                    <option value="AB Rh+">AB Rh+</option>
                    <option value="AB Rh-">AB Rh-</option>
                  </select>
                </div>
              </div>

              {/* Health & Emergency Details */}
              <div className="pt-3 border-t border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs flex items-center gap-1.5 text-emerald-400">
                    <UserCheck className="w-4 h-4 text-emerald-400" />
                    <span>Acil Durum Yakını / Veli Bilgileri</span>
                  </h4>
                  <span className="text-[10px] text-slate-400">İletişim ve acil durum protokolü</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs bg-slate-800/40 p-3.5 rounded-xl border border-slate-800">
                  <div>
                    <label className="block font-semibold mb-1 text-slate-300">Yakını Adı Soyadı</label>
                    <input
                      type="text"
                      value={formData.emergencyContactName || ''}
                      onChange={(e) => setFormData({ ...formData, emergencyContactName: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                      placeholder="Örn: Ayşe Kaya"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1 text-slate-300">Yakınlık Derecesi</label>
                    <select
                      value={formData.emergencyContactRelationship || 'Anne / Baba'}
                      onChange={(e) => setFormData({ ...formData, emergencyContactRelationship: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="Anne">Anne</option>
                      <option value="Baba">Baba</option>
                      <option value="Eş">Eş</option>
                      <option value="Kardeş">Kardeş</option>
                      <option value="Veli">Veli</option>
                      <option value="Akraba / Diğer">Akraba / Diğer</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1 text-slate-300">Yakını T.C. Kimlik No</label>
                    <input
                      type="text"
                      maxLength={11}
                      value={formData.emergencyContactTcNo || ''}
                      onChange={(e) => setFormData({ ...formData, emergencyContactTcNo: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500 font-mono"
                      placeholder="11 haneli T.C. No"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1 text-slate-300 flex items-center justify-between">
                      <span>Yakını Doğum Tarihi</span>
                      {formData.emergencyContactBirthDate && (
                        <span className="text-[10px] text-emerald-400 font-normal">
                          ({new Date().getFullYear() - new Date(formData.emergencyContactBirthDate).getFullYear()} Yaş)
                        </span>
                      )}
                    </label>
                    <input
                      type="date"
                      value={formData.emergencyContactBirthDate || ''}
                      onChange={(e) => setFormData({ ...formData, emergencyContactBirthDate: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-semibold mb-1 text-slate-300">Yakını Telefon Numarası</label>
                    <input
                      type="text"
                      value={formData.emergencyContactPhone || ''}
                      onChange={(e) => setFormData({ ...formData, emergencyContactPhone: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                      placeholder="+90 532 ..."
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-semibold mb-1 text-slate-300">
                      Sakatlık / Kronik Sınırlamalar
                    </label>
                    <input
                      type="text"
                      value={formData.healthRestrictions || ''}
                      onChange={(e) => setFormData({ ...formData, healthRestrictions: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                      placeholder="Örn: L4-L5 Bel fıtığı, Boyun düzleşmesi"
                    />
                  </div>
                </div>
              </div>

              {/* Profil Fotoğrafı - Gözat & Yükle */}
              <div className="space-y-2">
                <label className="block font-semibold text-slate-300 text-xs">
                  Profil Fotoğrafı Klasörü (<span className="text-emerald-400 font-bold">/uploads/member-photos/</span>)
                </label>
                
                <div className="flex flex-col sm:flex-row items-center gap-3 bg-slate-800/80 p-3 rounded-xl border border-slate-700">
                  <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-slate-900 border border-slate-700 shrink-0">
                    <img
                      src={formData.photoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80'}
                      alt="Profil Önizleme"
                      className="w-full h-full object-cover"
                      onError={(evt) => {
                        (evt.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80';
                      }}
                    />
                  </div>

                  <div className="flex-1 w-full">
                    <input
                      type="text"
                      value={formData.photoUrl || ''}
                      onChange={(e) => setFormData({ ...formData, photoUrl: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-slate-100 font-mono"
                      placeholder="/uploads/member-photos/... veya URL"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    disabled={isPhotoUploading}
                    className="w-full sm:w-auto px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 shrink-0 shadow-md shadow-emerald-500/10"
                  >
                    <Upload className={`w-3.5 h-3.5 ${isPhotoUploading ? 'animate-bounce' : ''}`} />
                    <span>{isPhotoUploading ? 'Yükleniyor...' : 'Gözat & Yükle'}</span>
                  </button>

                  <input
                    type="file"
                    ref={photoInputRef}
                    onChange={handleBrowseMemberPhoto}
                    accept="image/*"
                    className="hidden"
                  />
                </div>
              </div>

              {/* KVKK & Açık Rıza Bilgilendirmesi */}
              <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1 text-xs text-slate-300">
                <div className="flex items-center gap-1.5 font-bold text-amber-400">
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  <span>KVKK & Açık Rıza Beyanı</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">
                  İşbu üyelik formunda beyan edilen ad-soyad, iletişim, kan grubu, sağlık kısıtlamaları ve acil durum verileri 6698 sayılı KVKK gereğince güvenli ortamda şifrelenerek saklanmaktadır.
                </p>
              </div>

              <div className="shrink-0 flex items-center justify-end gap-2 pt-3 border-t border-slate-800 bg-slate-900 sticky bottom-0 z-10">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs shadow-lg shadow-emerald-500/20"
                >
                  {editingMember ? 'Güncelle' : 'Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Digital Member Pass QR Modal */}
      {selectedDigitalPassMember && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md p-3 sm:p-4 flex items-start sm:items-center justify-center">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-sm w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in-95">
            <button
              onClick={() => setSelectedDigitalPassMember(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center mb-4">
              <span className="text-[10px] uppercase font-black px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                DIGITAL MEMBER PASS
              </span>
              <h3 className="font-bold text-lg text-white mt-2">BK Judo Academy</h3>
              <p className="text-xs text-slate-400">Salona Girişte Okutulabilir QR Kimlik</p>
            </div>

            {/* Pass Card Component */}
            <div className="bg-gradient-to-b from-slate-800 to-slate-900 border border-slate-700 rounded-2xl p-5 shadow-inner text-center space-y-4 relative overflow-hidden">
              <div className="w-20 h-20 mx-auto rounded-2xl overflow-hidden border-2 border-emerald-400 shadow-lg">
                <img
                  src={selectedDigitalPassMember.photoUrl}
                  alt={selectedDigitalPassMember.fullName}
                  className="w-full h-full object-cover"
                />
              </div>

              <div>
                <h4 className="font-extrabold text-lg text-white">
                  {selectedDigitalPassMember.fullName}
                </h4>
                <p className="text-xs font-semibold text-emerald-400">
                  {selectedDigitalPassMember.branchType} • {selectedDigitalPassMember.membershipType}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  ID: {selectedDigitalPassMember.qrCodeId}
                </p>
              </div>

              {/* QR Code Canvas */}
              <div className="bg-white p-3 rounded-2xl max-w-[180px] mx-auto shadow-md">
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="QR Code" className="w-full h-auto mx-auto" />
                ) : (
                  <div className="w-32 h-32 bg-slate-200 animate-pulse rounded-xl"></div>
                )}
              </div>

              <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
                <span>Kayıt: {selectedDigitalPassMember.joinDate}</span>
                <span className="text-emerald-400 font-bold">● Aktif Üyelik</span>
              </div>
            </div>

            <div className="mt-5 flex gap-2">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <Printer className="w-4 h-4" />
                <span>Yazdır</span>
              </button>
              <button
                onClick={() => {
                  const a = document.createElement('a');
                  a.href = qrDataUrl;
                  a.download = `QR_${selectedDigitalPassMember.fullName}.png`;
                  a.click();
                }}
                className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20 transition"
              >
                <Download className="w-4 h-4" />
                <span>QR İndir</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Member Transfer Modal */}
      {transferMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 text-slate-100 shadow-2xl relative my-8 animate-in fade-in zoom-in-95">
            <button
              onClick={() => setTransferMember(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-sky-500/10 text-sky-400 rounded-2xl border border-sky-500/20">
                <ArrowRightLeft className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Şubeler Arası Üye Transferi</h3>
                <p className="text-xs text-slate-400">Üye kaydını ve finansal geçmişini şubeler arasında güvenle taşıyın.</p>
              </div>
            </div>

            {/* Member summary card */}
            <div className="bg-slate-800/70 border border-slate-700/80 p-3.5 rounded-xl flex items-center gap-3 mb-5">
              <img
                src={transferMember.photoUrl}
                alt={transferMember.fullName}
                className="w-12 h-12 rounded-xl object-cover border border-slate-600"
              />
              <div>
                <h4 className="font-bold text-sm text-white">{transferMember.fullName}</h4>
                <p className="text-xs text-slate-400">
                  Mevcut Şube:{' '}
                  <span className="font-semibold text-emerald-400">
                    {data.branches.find((b) => b.id === transferMember.branchId)?.name}
                  </span>
                </p>
                <p className="text-[11px] text-slate-400">
                  Branş: {transferMember.branchType} ({transferMember.membershipType})
                </p>
              </div>
            </div>

            <form onSubmit={handleExecuteTransfer} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1 text-slate-300">Target / Hedef Şube Seçimi *</label>
                <select
                  value={targetBranchId}
                  onChange={(e) => {
                    const newB = e.target.value;
                    setTargetBranchId(newB);
                    const defaultIns = data.instructors.find((i) => i.branchId === newB || i.branchId === 'all')?.id || 'ins-1';
                    setTargetInstructorId(defaultIns);
                  }}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-bold focus:ring-2 focus:ring-sky-500"
                >
                  {data.branches
                    .filter((b) => b.id !== transferMember.branchId)
                    .map((b) => (
                      <option key={b.id} value={b.id}>
                        📍 {b.name} ({b.city})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">Yeni Şube Sorumlu Eğitmeni</label>
                <select
                  value={targetInstructorId}
                  onChange={(e) => setTargetInstructorId(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-sky-500"
                >
                  {data.instructors
                    .filter((i) => i.branchId === targetBranchId || i.branchId === 'all')
                    .map((ins) => (
                      <option key={ins.id} value={ins.id}>
                        {ins.fullName} ({ins.specialty})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">Transfer Nedeni / Açıklama *</label>
                <input
                  type="text"
                  required
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-sky-500"
                  placeholder="Örn: Ev adresi değişikliği veya şube talebi"
                />
              </div>

              <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/60 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-slate-200 block">Finansal Geçmişi Yeni Şubeye Bağla</span>
                  <span className="text-[11px] text-slate-400">Üyenin geçmiş ve gelecekteki taksit ciro kayıtları yeni şubeye aktarılır.</span>
                </div>
                <input
                  type="checkbox"
                  checked={preservePaymentHistory}
                  onChange={(e) => setPreservePaymentHistory(e.target.checked)}
                  className="w-4 h-4 accent-sky-500 cursor-pointer rounded"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setTransferMember(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold rounded-xl shadow-lg shadow-sky-500/20"
                >
                  Transferi Onayla
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Member Payment & Debt History Modal */}
      {historyMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full p-6 text-slate-100 relative my-8 shadow-2xl space-y-6">
            <button
              type="button"
              onClick={() => {
                setHistoryMember(null);
                setIsAddingDebtInModal(false);
              }}
              className="absolute right-4 top-4 text-slate-400 hover:text-white p-1 rounded-lg bg-slate-800/60"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center shrink-0">
                <CreditCard className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  {historyMember.fullName}
                  <span className="text-xs bg-slate-800 border border-slate-700 text-slate-300 font-semibold px-2 py-0.5 rounded-full">
                    {historyMember.branchType}
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  Tüm Borçlanma, Tahsilat ve Taksit Ödeme Geçmişi Kayıtları
                </p>
              </div>
            </div>

            {/* Financial Summary & Actions */}
            {(() => {
              const memberPayments = data.payments.filter((p) => p.memberId === historyMember.id);
              const totalCreatedDebt = memberPayments.reduce((sum, p) => sum + p.totalAmount, 0);
              
              let totalPaid = 0;
              memberPayments.forEach((p) => {
                if (p.history && p.history.length > 0) {
                  totalPaid += p.history
                    .filter((h) => h.status === 'paid')
                    .reduce((s, h) => s + h.amount, 0);
                } else if (p.status === 'paid') {
                  totalPaid += p.totalAmount;
                }
              });

              const remainingDebt = Math.max(0, totalCreatedDebt - totalPaid);

              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-slate-800/80 border border-slate-700/80 p-3.5 rounded-xl">
                      <span className="text-xs text-slate-400 block font-medium">Toplam Oluşturulan Borç</span>
                      <strong className="text-lg font-black text-white">{totalCreatedDebt.toLocaleString()} ₺</strong>
                      <span className="text-[10px] text-slate-400 block mt-0.5">{memberPayments.length} Kayıt Geçmişte Saklanıyor</span>
                    </div>

                    <div className="bg-emerald-950/30 border border-emerald-800/50 p-3.5 rounded-xl">
                      <span className="text-xs text-emerald-300 block font-medium">Toplam Tahsil Edilen</span>
                      <strong className="text-lg font-black text-emerald-400">+{totalPaid.toLocaleString()} ₺</strong>
                      <span className="text-[10px] text-emerald-300/80 block mt-0.5">Tamamlanan Ödemeler</span>
                    </div>

                    <div className={`p-3.5 rounded-xl border ${remainingDebt > 0 ? 'bg-amber-950/30 border-amber-800/60' : 'bg-slate-800/50 border-slate-700'}`}>
                      <span className="text-xs text-amber-300 block font-medium">Güncel Kalan Borç</span>
                      <strong className={`text-lg font-black ${remainingDebt > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
                        {remainingDebt > 0 ? `${remainingDebt.toLocaleString()} ₺` : 'Borcu Yok ✅'}
                      </strong>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        {remainingDebt > 0 ? 'Ödeme Bekleyen Taksitler Var' : 'Tüm Tahsilatlar Tamamlandı'}
                      </span>
                    </div>
                  </div>

                  {/* Quick Re-Debit / Add Payment Button */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 bg-slate-800/50 p-3 rounded-xl border border-slate-700">
                    <span className="text-xs text-slate-300 font-semibold">
                      Üyeyi tekrar borçlandırmak veya yeni ödeme kaydı eklemek için:
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAddingDebtInModal(!isAddingDebtInModal)}
                      className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition shadow"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{isAddingDebtInModal ? 'Formu Kapat' : 'Tekrar Borçlandır / Ödeme Ekle'}</span>
                    </button>
                  </div>

                  {/* Inline Debt Creation Form */}
                  {isAddingDebtInModal && (
                    <form onSubmit={handleCreateMemberDebtInModal} className="bg-slate-950/90 border border-emerald-500/40 p-4 rounded-xl space-y-3 text-xs animate-in fade-in duration-200">
                      <h4 className="font-bold text-emerald-400 flex items-center gap-1 text-sm">
                        <CreditCard className="w-4 h-4" />
                        <span>{historyMember.fullName} İçin Yeni Ödeme / Borç Kaydı</span>
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">Kayıt Türü & Durum</label>
                          <select
                            value={modalDebtForm.status}
                            onChange={(e) => setModalDebtForm({ ...modalDebtForm, status: e.target.value as any })}
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold"
                          >
                            <option value="pending">🔴 Borçlandır (Ödeme Bekliyor)</option>
                            <option value="paid">🟢 Peşin Tahsil Et (Ödendi)</option>
                            <option value="overdue">🚨 Gecikmiş Borç Kaydı</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">Toplam Tutar (TL)</label>
                          <input
                            type="number"
                            required
                            placeholder="Örn: 4500"
                            value={modalDebtForm.totalAmount === undefined || modalDebtForm.totalAmount === '' ? '' : modalDebtForm.totalAmount}
                            onChange={(e) => setModalDebtForm({ ...modalDebtForm, totalAmount: e.target.value === '' ? '' : Number(e.target.value) })}
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">Taksit Sayısı</label>
                          <select
                            value={modalDebtForm.totalInstallments}
                            onChange={(e) => setModalDebtForm({ ...modalDebtForm, totalInstallments: Number(e.target.value) })}
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100"
                          >
                            <option value={1}>Tek Çekim / Peşin (1 Taksit)</option>
                            <option value={2}>2 Taksit</option>
                            <option value={3}>3 Taksit</option>
                            <option value={6}>6 Taksit</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">Ödeme Yöntemi</label>
                          <select
                            value={modalDebtForm.paymentMethod}
                            onChange={(e) => setModalDebtForm({ ...modalDebtForm, paymentMethod: e.target.value as any })}
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100"
                          >
                            <option value="Kredi Kartı">Kredi Kartı</option>
                            <option value="Nakit">Nakit</option>
                            <option value="Havale/EFT">Havale/EFT</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">İlk Vade Tarihi</label>
                          <input
                            type="date"
                            value={modalDebtForm.dueDate}
                            onChange={(e) => setModalDebtForm({ ...modalDebtForm, dueDate: e.target.value })}
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">Açıklama / Not</label>
                          <input
                            type="text"
                            placeholder="Örn: Yenileme aidatı, Ek ders ücreti..."
                            value={modalDebtForm.notes}
                            onChange={(e) => setModalDebtForm({ ...modalDebtForm, notes: e.target.value })}
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100"
                          />
                        </div>
                      </div>

                      {/* Kredi Kartı Seçildiyse Açılan Komisyon Seçici */}
                      {modalDebtForm.status === 'paid' && modalDebtForm.paymentMethod === 'Kredi Kartı' && (
                        <CardCommissionSelector
                          baseAmount={Number(modalDebtForm.totalAmount) || 0}
                          commissionType={modalDebtForm.cardCommissionType}
                          commissionValue={modalDebtForm.cardCommissionValue}
                          onChangeType={(type) =>
                            setModalDebtForm({ ...modalDebtForm, cardCommissionType: type })
                          }
                          onChangeValue={(val) =>
                            setModalDebtForm({ ...modalDebtForm, cardCommissionValue: val })
                          }
                          title="💳 Tahsilat Kart Komisyonu"
                        />
                      )}

                      {/* Borçtan Düşme / Bağımsız Paket Seçimi */}
                      {modalDebtForm.status === 'paid' && (
                        <div className="p-3 bg-emerald-950/40 border border-emerald-500/30 rounded-xl space-y-1">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={modalDebtForm.deductFromExistingDebt}
                              onChange={(e) =>
                                setModalDebtForm({ ...modalDebtForm, deductFromExistingDebt: e.target.checked })
                              }
                              className="w-4 h-4 rounded border-slate-700 text-emerald-500 focus:ring-emerald-500"
                            />
                            <span className="font-bold text-emerald-300 text-xs">
                              Mevcut Açık Borçlardan Otomatik Düş (Önerilen)
                            </span>
                          </label>
                          <p className="text-[11px] text-slate-400 pl-6">
                            İşaretliyse, bu tutar sıfırdan yeni paket açmak yerine üyenin vadesi en yakın açık taksitlerinden düşülür.
                          </p>
                        </div>
                      )}

                      <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                        <button
                          type="button"
                          onClick={() => setIsAddingDebtInModal(false)}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-semibold"
                        >
                          İptal
                        </button>
                        <button
                          type="submit"
                          className="px-5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg shadow"
                        >
                          Kaydet ve Borçlandır
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Payments & Debt History Table */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
                      <span>Geçmiş Ödeme ve Borç Kayıtları ({memberPayments.length})</span>
                      <span className="text-[10px] text-slate-400 font-normal">Tüm Geçmiş Saklanır</span>
                    </h4>

                    {memberPayments.length === 0 ? (
                      <div className="text-center py-6 bg-slate-800/40 border border-slate-800 rounded-xl text-slate-400 text-xs">
                        Bu üyeye ait kayıtlı ödeme veya borç kaydı bulunamadı.
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                        {memberPayments.map((p) => {
                          const isAllPaid = p.status === 'paid' || p.paidInstallments === p.totalInstallments;

                          return (
                            <div key={p.id} className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-3 space-y-2 text-xs">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-700/60 pb-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-white text-sm">
                                    {p.totalAmount.toLocaleString()} ₺
                                  </span>
                                  <span className="text-[11px] text-slate-400">
                                    • {p.paymentMethod} • {p.paymentDate || 'Tarih Yok'}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2">
                                  {p.status === 'paid' && (
                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 inline-block whitespace-nowrap">
                                      Ödendi
                                    </span>
                                  )}
                                  {p.status === 'pending' && (
                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 inline-block whitespace-nowrap">
                                      Borçlu (Bekliyor)
                                    </span>
                                  )}
                                  {p.status === 'overdue' && (
                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30 inline-block whitespace-nowrap">
                                      Gecikmede
                                    </span>
                                  )}

                                  {!isAllPaid && (
                                    <button
                                      type="button"
                                      onClick={() => handlePayOffWholePayment(p.id)}
                                      className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-[10px] shadow transition"
                                    >
                                      💵 Tahsil Et (Ödendi)
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => handleDeletePaymentInModal(p.id)}
                                    className="p-1 text-slate-400 hover:text-rose-400 rounded transition"
                                    title="Kaydı Sil"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {p.notes && (
                                <p className="text-[11px] text-slate-400 italic">
                                  Not: {p.notes}
                                </p>
                              )}

                              {/* Installment Items */}
                              {p.history && p.history.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                  {p.history.map((h) => (
                                    <div
                                      key={h.id}
                                      className={`p-2 rounded-lg border flex items-center justify-between text-[11px] ${
                                        h.status === 'paid'
                                          ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-300'
                                          : 'bg-slate-900 border-slate-700 text-slate-300'
                                      }`}
                                    >
                                      <div>
                                        <span className="font-bold">{h.installmentNo}. Taksit: </span>
                                        <span>{h.amount.toLocaleString()} ₺</span>
                                        <span className="text-[10px] text-slate-400 block">Vade: {h.dueDate}</span>
                                      </div>

                                      <div>
                                        {h.status === 'paid' ? (
                                          <span className="text-[10px] text-emerald-400 font-bold">Ödendi ({h.paidDate})</span>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => handleOpenPartialPayModal(p, h)}
                                            className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded font-bold text-[10px] shadow transition flex items-center gap-1"
                                          >
                                            <CreditCard className="w-3 h-3" />
                                            <span>Ödeme Al (Kısmi/Tam)</span>
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
      {/* Kısmi / Ara Taksit Ödeme Modal Penceresi */}
      {partialPayModal.isOpen && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-slate-950/85 backdrop-blur-md p-3 sm:p-4 flex items-start sm:items-center justify-center">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative my-auto max-h-[92vh] flex flex-col animate-in fade-in zoom-in duration-150">
            <button
              type="button"
              onClick={() => setPartialPayModal((prev) => ({ ...prev, isOpen: false }))}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-100 rounded-xl hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="shrink-0 pr-8 mb-4 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white">Taksit Tahsilatı (Kısmi / Tam Ödeme)</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {partialPayModal.memberName} • {partialPayModal.installmentNo}. Taksit
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSavePartialPayment} className="space-y-4 text-xs overflow-y-auto pr-1 flex-1">
              <div className="bg-slate-800/80 border border-slate-700/80 p-3.5 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-slate-400 font-semibold block text-[11px]">Mevcut Taksit Tutarı</span>
                  <span className="text-base font-black text-white">
                    {partialPayModal.totalInstallmentAmount.toLocaleString('tr-TR')} ₺
                  </span>
                </div>
                <span className="px-2.5 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg font-bold text-[10px]">
                  Bekleyen Taksit
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-bold text-slate-200">Tahsil Edilecek Tutar (₺) *</label>
                  <span className="text-[10px] text-slate-400">İstenilen ara/kısmi miktarı girin</span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    required
                    min="1"
                    max={partialPayModal.totalInstallmentAmount}
                    value={partialPayModal.payAmount === '' ? '' : partialPayModal.payAmount}
                    onChange={(e) =>
                      setPartialPayModal({
                        ...partialPayModal,
                        payAmount: e.target.value === '' ? '' : Number(e.target.value),
                      })
                    }
                    className="w-full bg-slate-800 border border-emerald-500/50 rounded-xl p-3 text-emerald-300 font-black text-base focus:ring-2 focus:ring-emerald-500 pr-10"
                    placeholder="Örn: 5000"
                  />
                  <span className="absolute right-3.5 top-3.5 text-slate-400 font-bold text-sm pointer-events-none">
                    ₺
                  </span>
                </div>

                {/* Hızlı Butonlar */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <button
                    type="button"
                    onClick={() =>
                      setPartialPayModal({
                        ...partialPayModal,
                        payAmount: partialPayModal.totalInstallmentAmount,
                      })
                    }
                    className="px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded-lg text-[11px] font-bold transition"
                  >
                    Tamamı ({partialPayModal.totalInstallmentAmount.toLocaleString('tr-TR')} ₺)
                  </button>
                  {partialPayModal.totalInstallmentAmount > 2000 && (
                    <button
                      type="button"
                      onClick={() =>
                        setPartialPayModal({
                          ...partialPayModal,
                          payAmount: Math.round(partialPayModal.totalInstallmentAmount / 2),
                        })
                      }
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-[11px] font-semibold transition"
                    >
                      Yarısı ({Math.round(partialPayModal.totalInstallmentAmount / 2).toLocaleString('tr-TR')} ₺)
                    </button>
                  )}
                  {partialPayModal.totalInstallmentAmount > 5000 && (
                    <button
                      type="button"
                      onClick={() =>
                        setPartialPayModal({
                          ...partialPayModal,
                          payAmount: 5000,
                        })
                      }
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-[11px] font-semibold transition"
                    >
                      5.000 ₺
                    </button>
                  )}
                  {partialPayModal.totalInstallmentAmount > 10000 && (
                    <button
                      type="button"
                      onClick={() =>
                        setPartialPayModal({
                          ...partialPayModal,
                          payAmount: 10000,
                        })
                      }
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-[11px] font-semibold transition"
                    >
                      10.000 ₺
                    </button>
                  )}
                </div>
              </div>

              {Number(partialPayModal.payAmount) > 0 && (
                <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-xl space-y-1 text-xs">
                  <div className="flex items-center justify-between text-emerald-400 font-bold">
                    <span>Şimdi Tahsil Edilen:</span>
                    <span>+{Number(partialPayModal.payAmount).toLocaleString('tr-TR')} ₺</span>
                  </div>
                  <div className="flex items-center justify-between text-amber-400 font-bold">
                    <span>Taksitte Kalan Açık Borç:</span>
                    <span>
                      {Math.max(
                        0,
                        partialPayModal.totalInstallmentAmount - Number(partialPayModal.payAmount)
                      ).toLocaleString('tr-TR')}{' '}
                      ₺
                      {Number(partialPayModal.payAmount) >= partialPayModal.totalInstallmentAmount
                        ? ' (Taksit Kapanıyor 🎉)'
                        : ' (Kalan Taksit Olarak Kalır)'}
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Ödeme Yöntemi *</label>
                  <select
                    value={partialPayModal.paymentMethod}
                    onChange={(e) =>
                      setPartialPayModal({ ...partialPayModal, paymentMethod: e.target.value as any })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-bold"
                  >
                    <option value="Kredi Kartı">💳 Kredi Kartı</option>
                    <option value="Nakit">💵 Kasa / Nakit</option>
                    <option value="Havale/EFT">🏦 Banka Havale / EFT</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Tahsilat Tarihi *</label>
                  <input
                    type="date"
                    required
                    value={partialPayModal.paidDate}
                    onChange={(e) =>
                      setPartialPayModal({ ...partialPayModal, paidDate: e.target.value })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-semibold"
                  />
                </div>
              </div>

              {partialPayModal.paymentMethod === 'Kredi Kartı' && (
                <CardCommissionSelector
                  baseAmount={Number(partialPayModal.payAmount) || 0}
                  commissionType={partialPayModal.cardCommissionType}
                  commissionValue={partialPayModal.cardCommissionValue}
                  onChangeType={(type) => {
                    const bAmt = Number(partialPayModal.payAmount) || 0;
                    const numVal = Number(partialPayModal.cardCommissionValue) || 0;
                    const calcTL = type === 'percent'
                      ? (bAmt > 0 && numVal > 0 ? Math.round(((bAmt * numVal) / 100) * 100) / 100 : 0)
                      : (numVal > 0 ? numVal : 0);
                    setPartialPayModal({
                      ...partialPayModal,
                      cardCommissionType: type,
                      taxOrCardFee: calcTL,
                    });
                  }}
                  onChangeValue={(val) => {
                    const bAmt = Number(partialPayModal.payAmount) || 0;
                    const numVal = val === '' ? 0 : Number(val);
                    const calcTL = partialPayModal.cardCommissionType === 'percent'
                      ? (bAmt > 0 && numVal > 0 ? Math.round(((bAmt * numVal) / 100) * 100) / 100 : 0)
                      : (numVal > 0 ? numVal : 0);
                    setPartialPayModal({
                      ...partialPayModal,
                      cardCommissionValue: val,
                      taxOrCardFee: calcTL,
                    });
                  }}
                  title="💳 Taksit Kart Komisyonu"
                />
              )}

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Açıklama / Makbuz Notu</label>
                <input
                  type="text"
                  placeholder="Örn: Resepsiyondan 5.000 TL nakit ara tahsilat alındı."
                  value={partialPayModal.notes}
                  onChange={(e) =>
                    setPartialPayModal({ ...partialPayModal, notes: e.target.value })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setPartialPayModal((prev) => ({ ...prev, isOpen: false }))}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold transition"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl shadow-lg shadow-emerald-500/20 transition flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    Tahsilatı Kaydet ({(Number(partialPayModal.payAmount) || 0).toLocaleString('tr-TR')} ₺)
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Member Delete Confirmation Modal */}
      {memberToDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-sm p-4 flex items-center justify-center animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-md w-full p-6 text-slate-100 shadow-2xl relative my-auto">
            <button
              onClick={() => setMemberToDelete(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Üye Kaydını Sil</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Bu işlem seçilen üyenin kulüp kaydını ve sistemdeki ilişkili verilerini silecektir.
                </p>
              </div>
            </div>

            {/* Member Summary Box */}
            <div className="bg-slate-800/70 border border-slate-700/80 rounded-xl p-3.5 mb-5 flex items-center gap-3">
              <img
                src={memberToDelete.photoUrl}
                alt={memberToDelete.fullName}
                className="w-12 h-12 rounded-xl object-cover border border-slate-600 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <h4 className="font-bold text-white text-sm truncate">{memberToDelete.fullName}</h4>
                <p className="text-xs text-slate-400 font-mono mt-0.5">{memberToDelete.phone}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {memberToDelete.branchType}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {data.branches.find((b) => b.id === memberToDelete.branchId)?.name || 'Şube'}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-xs text-rose-300/90 bg-rose-950/40 border border-rose-900/60 p-3 rounded-xl mb-5 leading-relaxed">
              ⚠️ <strong>Dikkat:</strong> <span className="font-semibold">{memberToDelete.fullName}</span> isimli üyeyi silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
            </p>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setMemberToDelete(null)}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-semibold transition"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => {
                  const toDelete = memberToDelete;
                  setMemberToDelete(null);
                  handleDeleteMember(toDelete.id, toDelete.fullName);
                }}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs transition shadow-lg shadow-rose-600/30 flex items-center gap-1.5 active:scale-95"
              >
                <Trash2 className="w-4 h-4" />
                <span>Evet, Üyeyi Sil</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
