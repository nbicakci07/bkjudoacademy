import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import {
  Payment,
  PaymentHistoryItem,
  Expense,
  ExpenseCategory,
  Member,
} from "../types";
import {
  CreditCard,
  Plus,
  AlertTriangle,
  CheckCircle2,
  Clock,
  DollarSign,
  FileSpreadsheet,
  FileText,
  Search,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  X,
  PieChart,
  Edit2,
  Trash2,
  TrendingDown,
  TrendingUp,
  Building2,
  Tag,
  Receipt,
  Calendar,
  Filter,
  ArrowDownRight,
  ArrowUpRight,
  Percent,
  Wallet,
  History,
  User,
  Download,
  Printer,
  Check,
  Users,
} from "lucide-react";
import {
  exportFinancialReportToPdf,
  exportExpensesToPdf,
  exportMemberStatementToPdf,
} from "../utils/exports";
import {
  getPaymentPaidAmount,
  getPaymentRemainingAmount,
  getPaymentOverdueAmount,
  getPaymentNetGymRevenue,
  getPaymentCommissionAmount,
  applyPaymentToMemberDebts,
  applyPartialPaymentToInstallment,
  calculateCommissionAndNetRevenue,
} from "../utils/financials";
import { CardCommissionSelector } from "../components/CardCommissionSelector";

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "Kira & İşletme",
  "Maaş & Personel",
  "Elektrik, Su & Yakıt",
  "Ekipman & Bakım",
  "Yazılım & Bilişim",
  "Pazarlama & Reklam",
  "Temizlik & Hijyen",
  "Vergi & Harçlar",
  "Banka & POS Komisyonu",
  "Diğer Giderler",
];

export const formatInstructorName = (name?: string) => {
  if (!name) return "";
  return name.replace(/\s*\([^)]*\)/g, "").trim();
};

export const PaymentsTab: React.FC = () => {
  const {
    data,
    activeBranchId,
    updateData,
    showToast,
    setActiveTab,
    userSession,
  } = useApp();

  // Branch isolation logic:
  // If user is a super_admin, follow activeBranchId from the header navbar.
  // Otherwise, restrict to userSession.branchId.
  const effectiveBranchId =
    userSession.role === "super_admin"
      ? activeBranchId
      : userSession.branchId || "all";

  const [financeSubTab, setFinanceSubTab] = useState<
    "incomes" | "expenses" | "balance"
  >("incomes");

  // Payment Table View Sub-Mode: 'consolidated' (grouped by member) or 'individual' (every payment package)
  const [recordViewSubMode, setRecordViewSubMode] = useState<
    "consolidated" | "individual"
  >("consolidated");
  const [expandedMemberKey, setExpandedMemberKey] = useState<string | null>(
    null,
  );

  // Member Payment History Modal State
  const [historyModalMember, setHistoryModalMember] = useState<Member | null>(
    null,
  );
  const [historyStatusFilter, setHistoryStatusFilter] = useState<
    "all" | "paid" | "pending" | "overdue"
  >("all");
  const [isAddingDebtInModal, setIsAddingDebtInModal] =
    useState<boolean>(false);
  const [modalDebtForm, setModalDebtForm] = useState<{
    totalAmount: number | string;
    taxOrCardFee?: number | string;
    cardCommissionType?: "percent" | "fixed";
    cardCommissionValue?: number | string;
    totalInstallments: number;
    paymentMethod: "Nakit" | "Kredi Kartı" | "Havale/EFT";
    dueDate: string;
    status: "pending" | "paid" | "overdue";
    notes: string;
    instructorId: string;
    commissionType: "percent" | "fixed";
    commissionValue: number;
    deductFromExistingDebt: boolean;
  }>({
    totalAmount: "",
    taxOrCardFee: "",
    cardCommissionType: "percent",
    cardCommissionValue: 2.5,
    totalInstallments: 1,
    paymentMethod: "Kredi Kartı",
    dueDate: new Date().toISOString().substring(0, 10),
    status: "pending",
    notes: "",
    instructorId: "ins-1",
    commissionType: "percent",
    commissionValue: 15,
    deductFromExistingDebt: true,
  });

  // Partial / Custom Installment Payment Modal State
  const [partialPayModal, setPartialPayModal] = useState<{
    isOpen: boolean;
    paymentId: string;
    installmentId: string;
    installmentNo: number;
    memberName: string;
    totalInstallmentAmount: number;
    payAmount: number | string;
    paymentMethod: "Kredi Kartı" | "Nakit" | "Havale/EFT";
    taxOrCardFee: number | string;
    cardCommissionType?: "percent" | "fixed";
    cardCommissionValue?: number | string;
    paidDate: string;
    notes: string;
  }>({
    isOpen: false,
    paymentId: "",
    installmentId: "",
    installmentNo: 1,
    memberName: "",
    totalInstallmentAmount: 0,
    payAmount: "",
    paymentMethod: "Kredi Kartı",
    taxOrCardFee: "",
    cardCommissionType: "percent",
    cardCommissionValue: 2.5,
    paidDate: new Date().toISOString().substring(0, 10),
    notes: "",
  });

  // Income search & filter
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // 'all' | 'paid' | 'pending' | 'overdue'
  const [selectedBranchFilter, setSelectedBranchFilter] =
    useState<string>("all");
  const [startDateFilter, setStartDateFilter] = useState<string>("");
  const [endDateFilter, setEndDateFilter] = useState<string>("");
  const [expandedPaymentId, setExpandedPaymentId] = useState<string | null>(
    null,
  );
  const [quickHistorySelectMemberId, setQuickHistorySelectMemberId] =
    useState<string>("");

  // Effective branch for filtering (user role restriction or chosen branch filter)
  const branchFilterToUse =
    userSession.role === "super_admin"
      ? activeBranchId !== "all"
        ? activeBranchId
        : selectedBranchFilter
      : userSession.branchId || "all";

  // Scoped members & instructors according to branch and role permissions
  const scopedMembers = data.members.filter((m) => {
    if (userSession.role === "instructor") {
      return m.instructorId === userSession.instructorId;
    }
    if (branchFilterToUse !== "all") {
      return m.branchId === branchFilterToUse;
    }
    return true;
  });

  const scopedInstructors = data.instructors.filter((ins) => {
    if (branchFilterToUse !== "all") {
      return ins.branchId === "all" || ins.branchId === branchFilterToUse;
    }
    return true;
  });

  // Date Presets Helper
  const applyDatePreset = (
    preset: "all" | "this_month" | "last_month" | "last_30_days" | "this_year",
  ) => {
    const now = new Date();
    if (preset === "all") {
      setStartDateFilter("");
      setEndDateFilter("");
      return;
    }
    if (preset === "this_month") {
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, "0");
      const lastDay = new Date(year, now.getMonth() + 1, 0).getDate();
      setStartDateFilter(`${year}-${month}-01`);
      setEndDateFilter(`${year}-${month}-${String(lastDay).padStart(2, "0")}`);
      return;
    }
    if (preset === "last_month") {
      const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const year = prevMonthDate.getFullYear();
      const month = String(prevMonthDate.getMonth() + 1).padStart(2, "0");
      const lastDay = new Date(year, prevMonthDate.getMonth() + 1, 0).getDate();
      setStartDateFilter(`${year}-${month}-01`);
      setEndDateFilter(`${year}-${month}-${String(lastDay).padStart(2, "0")}`);
      return;
    }
    if (preset === "last_30_days") {
      const past30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      setStartDateFilter(past30.toISOString().substring(0, 10));
      setEndDateFilter(now.toISOString().substring(0, 10));
      return;
    }
    if (preset === "this_year") {
      const year = now.getFullYear();
      setStartDateFilter(`${year}-01-01`);
      setEndDateFilter(`${year}-12-31`);
      return;
    }
  };

  // Reset all filters
  const handleResetFilters = () => {
    setSearchTerm("");
    setSelectedMemberFilter("all");
    setStatusFilter("all");
    setSelectedBranchFilter("all");
    setStartDateFilter("");
    setEndDateFilter("");
  };

  // Expense search & filter
  const [expenseSearch, setExpenseSearch] = useState("");
  const [expenseCategoryFilter, setExpenseCategoryFilter] =
    useState<string>("all");

  // Expense modals
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [isEditExpenseModalOpen, setIsEditExpenseModalOpen] = useState(false);
  const [editExpenseData, setEditExpenseData] = useState<Partial<Expense>>({});

  const [newExpenseData, setNewExpenseData] = useState<{
    title: string;
    category: ExpenseCategory;
    amount: number;
    date: string;
    paymentMethod: "Kasa / Nakit" | "Kredi Kartı" | "Banka Transferi / EFT";
    receiptNo: string;
    notes: string;
    branchId: string;
  }>({
    title: "",
    category: "Kira & İşletme",
    amount: 1000,
    date: new Date().toISOString().substring(0, 10),
    paymentMethod: "Banka Transferi / EFT",
    receiptNo: "",
    notes: "",
    branchId:
      effectiveBranchId !== "all"
        ? effectiveBranchId
        : data.branches[0]?.id || "b1",
  });

  // Global Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText: string;
    type: "danger" | "primary";
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Onayla",
    type: "primary",
    onConfirm: () => {},
  });

  // Edit Payment State
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editCommType, setEditCommType] = useState<"percent" | "fixed">(
    "percent",
  );
  const [editCommVal, setEditCommVal] = useState<number>(15);
  const [editPayData, setEditPayData] = useState<Partial<Payment>>({});

  // Edit Single Installment State
  const [editingInstallment, setEditingInstallment] = useState<{
    paymentId: string;
    installment: PaymentHistoryItem;
  } | null>(null);
  const [isEditInstallmentModalOpen, setIsEditInstallmentModalOpen] =
    useState(false);
  const [editInstallmentData, setEditInstallmentData] = useState<{
    amount: number;
    dueDate: string;
    status: "paid" | "pending" | "overdue";
    paidDate?: string;
  }>({
    amount: 0,
    dueDate: "",
    status: "pending",
    paidDate: "",
  });

  // New Payment Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [commissionType, setCommissionType] = useState<"percent" | "fixed">(
    "percent",
  );
  const [commissionValue, setCommissionValue] = useState<number>(15);
  const [newPayStatus, setNewPayStatus] = useState<
    "pending" | "paid" | "overdue"
  >("pending");
  const [newPayDeductFromDebt, setNewPayDeductFromDebt] =
    useState<boolean>(true);
  const [selectedMemberFilter, setSelectedMemberFilter] =
    useState<string>("all");
  const [newPayCardCommissionType, setNewPayCardCommissionType] =
    useState<"percent" | "fixed">("percent");
  const [newPayCardCommissionValue, setNewPayCardCommissionValue] =
    useState<number | string>(2.5);
  const [newPayData, setNewPayData] = useState<Partial<Payment>>({
    memberId: "",
    totalAmount: "" as any,
    taxOrCardFee: "" as any,
    totalInstallments: 1,
    paymentMethod: "Kredi Kartı",
    dueDate: new Date().toISOString().substring(0, 10),
    instructorId: "ins-1",
    notes: "",
  });

  // Dynamic member resolution for payments (guarantees accurate branch mapping even if records were transferred or edited)
  const memberById = new Map<string, Member>();
  const memberByName = new Map<string, Member>();
  (data.members || []).forEach((m) => {
    if (m.id) memberById.set(m.id, m);
    if (m.fullName) memberByName.set(m.fullName.trim().toLowerCase(), m);
  });

  const getEffectivePaymentBranchId = (p: Payment): string => {
    const mem =
      (p.memberId ? memberById.get(p.memberId) : undefined) ||
      (p.memberName ? memberByName.get(p.memberName.trim().toLowerCase()) : undefined);
    return mem ? mem.branchId : p.branchId;
  };

  // Filter payments
  const filteredPayments = data.payments.filter((p) => {
    const effectiveBranch = getEffectivePaymentBranchId(p);
    const matchesBranch =
      branchFilterToUse === "all" || effectiveBranch === branchFilterToUse;
    const matchesSearch =
      p.memberName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.notes || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    const matchesMember =
      selectedMemberFilter === "all" || p.memberId === selectedMemberFilter;

    let matchesDate = true;
    if (startDateFilter || endDateFilter) {
      const datesToCheck = [
        p.dueDate,
        p.paymentDate,
        ...(p.history || []).map((h) => h.dueDate),
        ...((p.history || [])
          .map((h) => h.paidDate)
          .filter(Boolean) as string[]),
      ].filter(Boolean);

      matchesDate = datesToCheck.some((d) => {
        if (startDateFilter && d < startDateFilter) return false;
        if (endDateFilter && d > endDateFilter) return false;
        return true;
      });
    }

    return (
      matchesBranch &&
      matchesSearch &&
      matchesStatus &&
      matchesMember &&
      matchesDate
    );
  });

  // Group payments by member for consolidated summary in the main list
  const getMemberPaymentGroups = () => {
    const groupMap = new Map<string, Payment[]>();

    for (const p of filteredPayments) {
      const key = p.memberId || p.memberName;
      if (!groupMap.has(key)) {
        groupMap.set(key, []);
      }
      groupMap.get(key)!.push(p);
    }

    const groups: Array<{
      memberId: string;
      memberName: string;
      memberObj?: Member;
      branchId: string;
      totalAmount: number;
      totalPaidAmount: number;
      remainingAmount: number;
      totalInstallments: number;
      paidInstallments: number;
      totalNetGymRevenue: number;
      totalCommission: number;
      paymentMethods: string[];
      instructors: string[];
      status: "paid" | "pending" | "overdue";
      paymentRecords: Payment[];
    }> = [];

    groupMap.forEach((pList) => {
      const firstP = pList[0];
      const memberObj =
        (firstP.memberId ? memberById.get(firstP.memberId) : undefined) ||
        (firstP.memberName ? memberByName.get(firstP.memberName.trim().toLowerCase()) : undefined) ||
        data.members.find(
          (m) => m.id === firstP.memberId || m.fullName === firstP.memberName,
        );

      let totalAmt = 0;
      let totalPaid = 0;
      let totalInst = 0;
      let paidInst = 0;
      let totalNet = 0;
      let totalComm = 0;
      const methodsSet = new Set<string>();
      const instructorsSet = new Set<string>();
      let hasOverdue = false;

      pList.forEach((p) => {
        totalAmt += p.totalAmount;
        totalInst += p.totalInstallments;
        totalComm += getPaymentCommissionAmount(p, startDateFilter, endDateFilter);
        totalNet += getPaymentNetGymRevenue(p, startDateFilter, endDateFilter);

        if (p.paymentMethod) methodsSet.add(p.paymentMethod);

        const instructor = data.instructors.find(
          (i) => i.id === p.instructorId,
        );
        if (instructor)
          instructorsSet.add(formatInstructorName(instructor.fullName));

        if (p.history && p.history.length > 0) {
          p.history.forEach((h) => {
            if (h.status === "paid") {
              totalPaid += h.amount;
              paidInst += 1;
            } else if (h.status === "overdue") {
              hasOverdue = true;
            }
          });
        } else {
          if (p.status === "paid") {
            totalPaid += p.totalAmount;
            paidInst += p.totalInstallments;
          } else if (p.status === "overdue") {
            hasOverdue = true;
            paidInst += p.paidInstallments || 0;
          } else {
            paidInst += p.paidInstallments || 0;
          }
        }
      });

      const remainingAmt = Math.max(0, totalAmt - totalPaid);
      let overallStatus: "paid" | "pending" | "overdue" = "paid";
      if (remainingAmt > 0) {
        overallStatus = hasOverdue ? "overdue" : "pending";
      }

      groups.push({
        memberId: firstP.memberId || firstP.memberName,
        memberName: firstP.memberName,
        memberObj,
        branchId: memberObj?.branchId || firstP.branchId,
        totalAmount: totalAmt,
        totalPaidAmount: totalPaid,
        remainingAmount: remainingAmt,
        totalInstallments: totalInst,
        paidInstallments: paidInst,
        totalNetGymRevenue: totalNet,
        totalCommission: totalComm,
        paymentMethods: Array.from(methodsSet),
        instructors: Array.from(instructorsSet),
        status: overallStatus,
        paymentRecords: pList,
      });
    });

    return groups;
  };
  const memberPaymentGroups = getMemberPaymentGroups();

  // Filter expenses
  const allExpenses: Expense[] = data.expenses || [];
  const filteredExpenses = allExpenses.filter((e) => {
    const matchesBranch =
      branchFilterToUse === "all" || e.branchId === branchFilterToUse;
    const matchesCategory =
      expenseCategoryFilter === "all" || e.category === expenseCategoryFilter;
    const matchesSearch =
      e.title.toLowerCase().includes(expenseSearch.toLowerCase()) ||
      (e.receiptNo || "").toLowerCase().includes(expenseSearch.toLowerCase()) ||
      (e.notes || "").toLowerCase().includes(expenseSearch.toLowerCase());

    let matchesDate = true;
    if (startDateFilter && e.date < startDateFilter) matchesDate = false;
    if (endDateFilter && e.date > endDateFilter) matchesDate = false;

    return matchesBranch && matchesCategory && matchesSearch && matchesDate;
  });

  // Open member payment history modal
  const handleOpenMemberHistory = (member: Member) => {
    setHistoryModalMember(member);
    setHistoryStatusFilter("all");
    setIsAddingDebtInModal(false);

    const instructorId = member.instructorId || "ins-1";
    const ins = data.instructors.find((i) => i.id === instructorId);

    setModalDebtForm({
      totalAmount: "",
      taxOrCardFee: "",
      cardCommissionType: "percent",
      cardCommissionValue: 2.5,
      totalInstallments: 1,
      paymentMethod: "Kredi Kartı",
      dueDate: new Date().toISOString().substring(0, 10),
      status: "pending",
      notes: "",
      instructorId: instructorId,
      commissionType: ins?.commissionType || "percent",
      commissionValue: ins?.commissionRate ?? 15,
      deductFromExistingDebt: true,
    });
  };

  // Open Partial Payment Modal for a specific installment
  const handleOpenPartialPayModal = (
    payment: Payment,
    installment: PaymentHistoryItem,
  ) => {
    const isCard = (payment.paymentMethod as any) === "Kredi Kartı";
    const initialCommTL = isCard ? Math.round(((installment.amount * 2.5) / 100) * 100) / 100 : "";
    setPartialPayModal({
      isOpen: true,
      paymentId: payment.id,
      installmentId: installment.id,
      installmentNo: installment.installmentNo,
      memberName: payment.memberName,
      totalInstallmentAmount: installment.amount,
      payAmount: installment.amount,
      paymentMethod: (payment.paymentMethod as any) || "Kredi Kartı",
      taxOrCardFee: initialCommTL,
      cardCommissionType: "percent",
      cardCommissionValue: 2.5,
      paidDate: new Date().toISOString().substring(0, 10),
      notes: "",
    });
  };

  // Save Partial / Custom Installment Payment
  const handleSavePartialPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const payAmt = Number(partialPayModal.payAmount) || 0;
    if (payAmt <= 0) {
      showToast("Lütfen geçerli bir ödeme tutarı girin.", "error");
      return;
    }

    const {
      paymentId,
      installmentId,
      paymentMethod,
      paidDate,
      taxOrCardFee,
      notes,
    } = partialPayModal;
    const cardTax =
      paymentMethod === "Kredi Kartı" &&
      taxOrCardFee !== "" &&
      taxOrCardFee !== undefined
        ? Number(taxOrCardFee)
        : 0;

    const targetPayment = data.payments.find((p) => p.id === paymentId);
    const targetBranchId =
      targetPayment?.branchId ||
      (activeBranchId !== "all" ? activeBranchId : (data.branches[0]?.id || "b1"));

    const posExpense: Expense | null =
      paymentMethod === "Kredi Kartı" && cardTax > 0
        ? {
            id: `exp-pos-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            branchId: targetBranchId,
            title: `💳 POS/Kart Komisyonu - ${partialPayModal.memberName} (Kısmi/Taksit)`,
            category: "Banka & POS Komisyonu",
            amount: cardTax,
            date: paidDate || new Date().toISOString().substring(0, 10),
            paymentMethod: "Kredi Kartı",
            notes: `${partialPayModal.memberName} - ${payAmt.toLocaleString("tr-TR")} ₺ taksit tahsilatından kesilen POS komisyonu`,
            createdBy: userSession.fullName || "Sistem (POS Tahsilatı)",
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
        notes,
      ),
      expenses: posExpense ? [posExpense, ...(prev.expenses || [])] : (prev.expenses || []),
    }));

    showToast(
      `💰 ${payAmt.toLocaleString("tr-TR")} ₺ tutarında tahsilat başarıyla kaydedildi.` +
        (cardTax > 0 ? ` (${cardTax.toLocaleString("tr-TR")} ₺ POS komisyonu gider olarak işlendi)` : ""),
    );
    setPartialPayModal((prev) => ({ ...prev, isOpen: false }));
  };

  // Add new payment or debt from within member history modal
  const handleCreateMemberDebtInModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!historyModalMember) return;

    const totalAmt = Number(modalDebtForm.totalAmount) || 0;
    const isPaidInitial = modalDebtForm.status === "paid";
    const isOverdueInitial = modalDebtForm.status === "overdue";
    const cardTax =
      modalDebtForm.paymentMethod === "Kredi Kartı" &&
      modalDebtForm.taxOrCardFee !== "" &&
      modalDebtForm.taxOrCardFee !== undefined
        ? Number(modalDebtForm.taxOrCardFee)
        : 0;
    const netBaseAfterTax = Math.max(0, totalAmt - cardTax);

    const posExpense: Expense | null =
      isPaidInitial && modalDebtForm.paymentMethod === "Kredi Kartı" && cardTax > 0
        ? {
            id: `exp-pos-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            branchId: historyModalMember.branchId,
            title: `💳 POS/Kart Komisyonu - ${historyModalMember.fullName} (Tahsilat)`,
            category: "Banka & POS Komisyonu",
            amount: cardTax,
            date: modalDebtForm.dueDate || new Date().toISOString().substring(0, 10),
            paymentMethod: "Kredi Kartı",
            notes: `${historyModalMember.fullName} - ${totalAmt.toLocaleString("tr-TR")} ₺ tahsilatından kesilen POS komisyonu`,
            createdBy: userSession.fullName || "Sistem (POS Tahsilatı)",
          }
        : null;

    // If user is making a payment and wants to deduct from existing debts
    const memberOpenDebt = data.payments
      .filter((p) => p.memberId === historyModalMember.id)
      .reduce(
        (sum, p) =>
          sum +
          (p.history || [])
            .filter((h) => h.status !== "paid")
            .reduce((s, h) => s + h.amount, 0),
        0,
      );

    if (
      isPaidInitial &&
      modalDebtForm.deductFromExistingDebt &&
      memberOpenDebt > 0
    ) {
      const {
        updatedPayments,
        amountDeducted,
        excessAmount,
        affectedCount,
        excessCardFee,
      } = applyPaymentToMemberDebts(
        data.payments,
        historyModalMember.id,
        totalAmt,
        modalDebtForm.dueDate || new Date().toISOString().substring(0, 10),
        modalDebtForm.paymentMethod,
        cardTax,
      );

      let finalPayments = updatedPayments;

      // If there was excess amount beyond all open debts, create a paid package for the remainder
      if (excessAmount > 0) {
        const mIns = data.instructors.find(
          (i) => i.id === historyModalMember.instructorId,
        );
        const mCommType =
          historyModalMember.instructorCommissionType ||
          mIns?.commissionType ||
          "percent";
        const mCommVal =
          historyModalMember.instructorCommissionRate ??
          mIns?.commissionRate ??
          15;
        const {
          netGymRevenue: exNetRev,
          commissionPercentage: exCommPct,
        } = calculateCommissionAndNetRevenue(
          excessAmount,
          excessCardFee || 0,
          undefined,
          mCommType,
          mCommVal
        );

        const excessPayment: Payment = {
          id: `pay-m-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          branchId: historyModalMember.branchId,
          memberId: historyModalMember.id,
          memberName: historyModalMember.fullName,
          totalAmount: excessAmount,
          totalInstallments: 1,
          paidInstallments: 1,
          dueDate:
            modalDebtForm.dueDate || new Date().toISOString().substring(0, 10),
          paymentDate: new Date().toISOString().substring(0, 10),
          paymentMethod: modalDebtForm.paymentMethod,
          taxOrCardFee: excessCardFee || 0,
          status: "paid",
          instructorId: historyModalMember.instructorId || "ins-1",
          instructorName: mIns?.fullName,
          commissionPercentage: exCommPct,
          netGymRevenue: exNetRev,
          history: [
            {
              id: `hist-m-excess-${Date.now()}`,
              installmentNo: 1,
              dueDate:
                modalDebtForm.dueDate ||
                new Date().toISOString().substring(0, 10),
              amount: excessAmount,
              status: "paid",
              paidDate: new Date().toISOString().substring(0, 10),
            },
          ],
          notes: "Açık borç fazlası peşin tahsilat kaydı.",
        };
        finalPayments = [excessPayment, ...finalPayments];
      }

      updateData((prev) => ({
        ...prev,
        payments: finalPayments,
        expenses: posExpense
          ? [posExpense, ...(prev.expenses || [])]
          : prev.expenses || [],
      }));

      showToast(
        `💰 ${historyModalMember.fullName} için ${totalAmt.toLocaleString("tr-TR")} ₺ tahsil edildi ve açık borç taksitlerinden düşüldü.` +
          (cardTax > 0
            ? ` (${cardTax.toLocaleString("tr-TR")} ₺ POS komisyonu gider olarak işlendi)`
            : ""),
      );
      setIsAddingDebtInModal(false);
      return;
    }

    const installmentsCount = isPaidInitial
      ? 1
      : Number(modalDebtForm.totalInstallments) || 1;

    const mIns = data.instructors.find(
      (i) => i.id === historyModalMember.instructorId,
    );
    const targetCommType = !isPaidInitial
      ? modalDebtForm.commissionType
      : historyModalMember.instructorCommissionType ||
        mIns?.commissionType ||
        "percent";
    const targetCommVal = !isPaidInitial
      ? Number(modalDebtForm.commissionValue) || 0
      : historyModalMember.instructorCommissionRate ??
        mIns?.commissionRate ??
        15;

    const {
      instructorCommission: instructorCommAmt,
      netGymRevenue: netRev,
      commissionPercentage: commPct,
    } = calculateCommissionAndNetRevenue(
      totalAmt,
      cardTax,
      undefined,
      targetCommType,
      targetCommVal,
    );

    const historyItems: PaymentHistoryItem[] = [];
    const installmentAmount = Math.round(totalAmt / installmentsCount);

    for (let i = 1; i <= installmentsCount; i++) {
      const dueDateObj = new Date(
        modalDebtForm.dueDate || new Date().toISOString().substring(0, 10),
      );
      dueDateObj.setMonth(dueDateObj.getMonth() + (i - 1));
      const dueDateStr = dueDateObj.toISOString().substring(0, 10);

      const itemStatus = isPaidInitial
        ? "paid"
        : isOverdueInitial
          ? "overdue"
          : "pending";

      historyItems.push({
        id: `hist-m-${Date.now()}-${i}-${Math.floor(Math.random() * 100)}`,
        installmentNo: i,
        dueDate: dueDateStr,
        amount: installmentAmount,
        status: itemStatus,
        paidDate: isPaidInitial
          ? new Date().toISOString().substring(0, 10)
          : undefined,
      });
    }

    const paidCount = isPaidInitial ? installmentsCount : 0;

    const newPayment: Payment = {
      id: `pay-m-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      branchId: historyModalMember.branchId,
      memberId: historyModalMember.id,
      memberName: historyModalMember.fullName,
      totalAmount: totalAmt,
      totalInstallments: installmentsCount,
      paidInstallments: paidCount,
      dueDate:
        modalDebtForm.dueDate || new Date().toISOString().substring(0, 10),
      paymentDate: new Date().toISOString().substring(0, 10),
      paymentMethod: modalDebtForm.paymentMethod,
      taxOrCardFee: cardTax,
      status: modalDebtForm.status,
      instructorId: isPaidInitial
        ? historyModalMember.instructorId || "ins-1"
        : modalDebtForm.instructorId ||
          historyModalMember.instructorId ||
          "ins-1",
      instructorName: data.instructors.find(
        (i) =>
          i.id ===
          (isPaidInitial
            ? historyModalMember.instructorId
            : modalDebtForm.instructorId || historyModalMember.instructorId),
      )?.fullName,
      commissionPercentage: commPct,
      netGymRevenue: netRev,
      history: historyItems,
      notes:
        modalDebtForm.notes ||
        (cardTax > 0
          ? `Tutar: ${totalAmt.toLocaleString()} TL | Kart Vergi/Kom.: -${cardTax.toLocaleString()} TL | Net: ${netBaseAfterTax.toLocaleString()} TL`
          : isPaidInitial
            ? "Peşin tahsilat kaydı eklendi."
            : "Borç kaydı eklendi."),
    };

    updateData((prev) => ({
      ...prev,
      payments: [newPayment, ...prev.payments],
      expenses: posExpense
        ? [posExpense, ...(prev.expenses || [])]
        : prev.expenses || [],
    }));

    showToast(
      isPaidInitial
        ? `💰 ${historyModalMember.fullName} için ${totalAmt.toLocaleString("tr-TR")} ₺ peşin tahsilat kaydedildi.` +
            (cardTax > 0
              ? ` (${cardTax.toLocaleString("tr-TR")} ₺ POS komisyonu gider olarak işlendi)`
              : "")
        : `📌 ${historyModalMember.fullName} için ${totalAmt.toLocaleString("tr-TR")} ₺ borç kaydı eklendi.`,
    );
    setIsAddingDebtInModal(false);

    const defaultIns = data.instructors.find(
      (i) => i.id === historyModalMember.instructorId,
    );
    setModalDebtForm({
      totalAmount: "",
      taxOrCardFee: "",
      cardCommissionType: "percent",
      cardCommissionValue: 2.5,
      totalInstallments: 1,
      paymentMethod: "Kredi Kartı",
      dueDate: new Date().toISOString().substring(0, 10),
      status: "pending",
      notes: "",
      instructorId: historyModalMember.instructorId || "ins-1",
      commissionType: defaultIns?.commissionType || "percent",
      commissionValue: defaultIns?.commissionRate ?? 15,
      deductFromExistingDebt: true,
    });
  };

  const handlePayOffWholePaymentInModal = (paymentId: string) => {
    updateData((prev) => ({
      ...prev,
      payments: prev.payments.map((p) => {
        if (p.id !== paymentId) return p;
        const newHistory = (p.history || []).map((h) => ({
          ...h,
          status: "paid" as const,
          paidDate: h.paidDate || new Date().toISOString().substring(0, 10),
        }));
        return {
          ...p,
          status: "paid",
          paidInstallments: p.totalInstallments,
          history: newHistory,
        };
      }),
    }));
    showToast("Ödeme kaydı tamamen tahsil edildi (ödendi) olarak güncellendi.");
  };

  const handleDeletePaymentInModal = (paymentId: string) => {
    updateData((prev) => ({
      ...prev,
      payments: prev.payments.filter((p) => p.id !== paymentId),
    }));
    showToast("Ödeme kaydı silindi.", "info");
  };

  const handleToggleInstallmentInModal = (
    paymentId: string,
    installmentId: string,
  ) => {
    updateData((prev) => {
      let removedCardFee = 0;
      let targetMemberName = "";
      let wasPaid = false;

      const updatedPayments = prev.payments.map((p) => {
        if (p.id !== paymentId) return p;
        targetMemberName = p.memberName;

        const newHistory = p.history.map((h) => {
          if (h.id !== installmentId) return h;
          const isPaid = h.status === "paid";
          wasPaid = isPaid;
          if (isPaid) {
            removedCardFee = h.taxOrCardFee || 0;
          }
          return {
            ...h,
            status: isPaid ? "pending" : "paid",
            paidDate: isPaid
              ? undefined
              : new Date().toISOString().substring(0, 10),
            taxOrCardFee: isPaid ? 0 : h.taxOrCardFee,
          } as PaymentHistoryItem;
        });

        const paidCount = newHistory.filter((h) => h.status === "paid").length;
        const allPaid = paidCount === newHistory.length;
        const anyOverdue = newHistory.some((h) => h.status === "overdue");
        const newStatus: "paid" | "pending" | "overdue" =
          newHistory.length === 0
            ? "paid"
            : allPaid
              ? "paid"
              : anyOverdue
                ? "overdue"
                : "pending";

        const totalHistoryCardFees = newHistory
          .filter((h) => h.status === "paid")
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
            e.category === "Banka & POS Komisyonu" &&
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
    showToast("Taksit durumu güncellendi.");
  };

  // Financial Stats
  const relevantPaymentsForStats = data.payments.filter(
    (p) =>
      branchFilterToUse === "all" ||
      getEffectivePaymentBranchId(p) === branchFilterToUse,
  );

  const totalCollected = relevantPaymentsForStats.reduce(
    (sum, p) => sum + getPaymentPaidAmount(p, startDateFilter, endDateFilter),
    0,
  );

  const totalPending = relevantPaymentsForStats.reduce(
    (sum, p) => sum + getPaymentRemainingAmount(p),
    0,
  );

  const totalOverdue = relevantPaymentsForStats.reduce(
    (sum, p) =>
      sum + getPaymentOverdueAmount(p, startDateFilter, endDateFilter),
    0,
  );

  const totalNetGymRevenue = relevantPaymentsForStats.reduce(
    (sum, p) =>
      sum + getPaymentNetGymRevenue(p, startDateFilter, endDateFilter),
    0,
  );

  const totalCommission = relevantPaymentsForStats.reduce(
    (sum, p) =>
      sum + getPaymentCommissionAmount(p, startDateFilter, endDateFilter),
    0,
  );

  const totalExpenseAmount = filteredExpenses.reduce(
    (sum, e) => sum + e.amount,
    0,
  );

  const netProfit = totalCollected - totalExpenseAmount;
  const expenseRatio =
    totalCollected > 0
      ? Math.round((totalExpenseAmount / totalCollected) * 100)
      : 0;

  // Expense Handlers
  const handleCreateExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpenseData.title.trim()) {
      showToast("Lütfen gider başlığı giriniz.", "error");
      return;
    }

    const selectedBranchId =
      effectiveBranchId !== "all"
        ? effectiveBranchId
        : newExpenseData.branchId || data.branches[0]?.id || "b1";

    const newExp: Expense = {
      id: `exp-${Date.now()}`,
      branchId: selectedBranchId,
      title: newExpenseData.title.trim(),
      category: newExpenseData.category,
      amount: Number(newExpenseData.amount) || 0,
      date: newExpenseData.date || new Date().toISOString().substring(0, 10),
      paymentMethod: newExpenseData.paymentMethod,
      receiptNo: newExpenseData.receiptNo.trim() || undefined,
      notes: newExpenseData.notes.trim() || undefined,
      createdBy: userSession.name || "Yönetici",
    };

    updateData((prev) => ({
      ...prev,
      expenses: [newExp, ...(prev.expenses || [])],
    }));

    showToast(
      `💸 ${newExp.title} (${newExp.amount.toLocaleString()} ₺) gider kaydı eklendi.`,
    );
    setIsExpenseModalOpen(false);
    setNewExpenseData({
      title: "",
      category: "Kira & İşletme",
      amount: 1000,
      date: new Date().toISOString().substring(0, 10),
      paymentMethod: "Banka Transferi / EFT",
      receiptNo: "",
      notes: "",
      branchId: selectedBranchId,
    });
  };

  const handleOpenEditExpense = (exp: Expense) => {
    setEditingExpense(exp);
    setEditExpenseData({ ...exp });
    setIsEditExpenseModalOpen(true);
  };

  const handleSaveEditExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExpense) return;

    setConfirmModal({
      isOpen: true,
      title: "Gider Kaydını Güncelle",
      message: `"${editingExpense.title}" gider kaydındaki değişiklikleri kaydetmek istediğinize emin misiniz?`,
      confirmText: "Evet, Güncelle",
      type: "primary",
      onConfirm: () => {
        updateData((prev) => ({
          ...prev,
          expenses: (prev.expenses || []).map((ex) =>
            ex.id === editingExpense.id
              ? {
                  ...ex,
                  title: editExpenseData.title || ex.title,
                  category: editExpenseData.category || ex.category,
                  amount: Number(editExpenseData.amount) || ex.amount,
                  date: editExpenseData.date || ex.date,
                  paymentMethod:
                    editExpenseData.paymentMethod || ex.paymentMethod,
                  receiptNo: editExpenseData.receiptNo,
                  notes: editExpenseData.notes,
                  branchId: editExpenseData.branchId || ex.branchId,
                }
              : ex,
          ),
        }));

        showToast(`✅ "${editingExpense.title}" gider kaydı güncellendi.`);
        setIsEditExpenseModalOpen(false);
        setEditingExpense(null);
      },
    });
  };

  const handleDeleteExpenseClick = (exp: Expense) => {
    setConfirmModal({
      isOpen: true,
      title: "Gider Kaydını Sil",
      message: `"${exp.title}" (${exp.amount.toLocaleString()} ₺) gider kaydını silmek istediğinize emin misiniz?`,
      confirmText: "Evet, Sil",
      type: "danger",
      onConfirm: () => {
        updateData((prev) => ({
          ...prev,
          expenses: (prev.expenses || []).filter((ex) => ex.id !== exp.id),
        }));

        showToast(`🗑️ "${exp.title}" gider kaydı silindi.`, "info");
      },
    });
  };

  // Create Payment or Debt Record
  const handleCreatePayment = (e: React.FormEvent) => {
    e.preventDefault();
    const member = data.members.find((m) => m.id === newPayData.memberId);
    if (!member) {
      showToast("Lütfen geçerli bir üye seçin.", "error");
      return;
    }

    const totalAmt = Number(newPayData.totalAmount) || 0;
    const isPaidInitial = newPayStatus === "paid";
    const isOverdueInitial = newPayStatus === "overdue";
    const cardTax =
      newPayData.paymentMethod === "Kredi Kartı" &&
      newPayData.taxOrCardFee !== "" &&
      newPayData.taxOrCardFee !== undefined
        ? Number(newPayData.taxOrCardFee)
        : 0;

    // Net base after card fee/tax deduction
    const netBaseAfterTax = Math.max(0, totalAmt - cardTax);

    const posExpense: Expense | null =
      isPaidInitial && newPayData.paymentMethod === "Kredi Kartı" && cardTax > 0
        ? {
            id: `exp-pos-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            branchId: member.branchId,
            title: `💳 POS/Kart Komisyonu - ${member.fullName} (Tahsilat)`,
            category: "Banka & POS Komisyonu",
            amount: cardTax,
            date: newPayData.dueDate || new Date().toISOString().substring(0, 10),
            paymentMethod: "Kredi Kartı",
            notes: `${member.fullName} - ${totalAmt.toLocaleString("tr-TR")} ₺ tahsilatından kesilen POS komisyonu`,
            createdBy: userSession.fullName || "Sistem (POS Tahsilatı)",
          }
        : null;

    // If user is recording a payment and wishes to deduct from member's existing open debt
    const memberOpenDebt = data.payments
      .filter((p) => p.memberId === member.id)
      .reduce(
        (sum, p) =>
          sum +
          (p.history || [])
            .filter((h) => h.status !== "paid")
            .reduce((s, h) => s + h.amount, 0),
        0,
      );

    if (isPaidInitial && newPayDeductFromDebt && memberOpenDebt > 0) {
      const { updatedPayments, excessAmount, excessCardFee } = applyPaymentToMemberDebts(
        data.payments,
        member.id,
        totalAmt,
        newPayData.dueDate || new Date().toISOString().substring(0, 10),
        newPayData.paymentMethod || "Kredi Kartı",
        cardTax,
      );

      let finalPayments = updatedPayments;

      if (excessAmount > 0) {
        const { netGymRevenue: exNetRev, commissionPercentage: exCommPct } =
          calculateCommissionAndNetRevenue(
            excessAmount,
            excessCardFee || 0,
            undefined,
            commissionType,
            Number(commissionValue) || 0
          );

        const excessPayment: Payment = {
          id: `pay-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          branchId: member.branchId,
          memberId: member.id,
          memberName: member.fullName,
          totalAmount: excessAmount,
          totalInstallments: 1,
          paidInstallments: 1,
          dueDate:
            newPayData.dueDate || new Date().toISOString().substring(0, 10),
          paymentDate: new Date().toISOString().substring(0, 10),
          paymentMethod: newPayData.paymentMethod || "Kredi Kartı",
          taxOrCardFee: excessCardFee || 0,
          status: "paid",
          instructorId:
            newPayData.instructorId || member.instructorId || "ins-1",
          commissionPercentage: exCommPct,
          netGymRevenue: exNetRev,
          history: [
            {
              id: `hist-excess-${Date.now()}`,
              installmentNo: 1,
              dueDate:
                newPayData.dueDate || new Date().toISOString().substring(0, 10),
              amount: excessAmount,
              status: "paid",
              paidDate: new Date().toISOString().substring(0, 10),
            },
          ],
          notes: "Açık borç fazlası peşin tahsilat kaydı.",
        };
        finalPayments = [excessPayment, ...finalPayments];
      }

      updateData((prev) => ({
        ...prev,
        payments: finalPayments,
        expenses: posExpense
          ? [posExpense, ...(prev.expenses || [])]
          : prev.expenses || [],
      }));

      showToast(
        `💰 ${member.fullName} için ${totalAmt.toLocaleString()} TL tahsil edildi ve açık borç taksitlerinden düşüldü.` +
          (cardTax > 0
            ? ` (${cardTax.toLocaleString("tr-TR")} ₺ POS komisyonu gider olarak işlendi)`
            : ""),
      );
      setIsModalOpen(false);
      return;
    }

    const installmentsCount = Number(newPayData.totalInstallments) || 1;

    const {
      instructorCommission: instructorCommAmt,
      netGymRevenue: netRev,
      commissionPercentage: commPct,
    } = calculateCommissionAndNetRevenue(
      totalAmt,
      cardTax,
      undefined,
      commissionType,
      Number(commissionValue) || 0
    );

    // Generate Installment Items based on selected newPayStatus
    const historyItems: PaymentHistoryItem[] = [];
    const installmentAmount = Math.round(totalAmt / installmentsCount);

    for (let i = 1; i <= installmentsCount; i++) {
      const dueDateObj = new Date(
        newPayData.dueDate || new Date().toISOString().substring(0, 10),
      );
      dueDateObj.setMonth(dueDateObj.getMonth() + (i - 1));
      const dueDateStr = dueDateObj.toISOString().substring(0, 10);

      const itemStatus = isPaidInitial
        ? "paid"
        : isOverdueInitial
          ? "overdue"
          : "pending";

      historyItems.push({
        id: `hist-${Date.now()}-${i}-${Math.floor(Math.random() * 100)}`,
        installmentNo: i,
        dueDate: dueDateStr,
        amount: installmentAmount,
        status: itemStatus,
        paidDate: isPaidInitial
          ? new Date().toISOString().substring(0, 10)
          : undefined,
        taxOrCardFee: isPaidInitial ? Math.round(cardTax / installmentsCount) : 0,
        paymentMethod: newPayData.paymentMethod || "Kredi Kartı",
      });
    }

    const paidCount = isPaidInitial ? installmentsCount : 0;
    const recordTimestamp = Date.now();

    const newPayment: Payment = {
      id: `pay-${recordTimestamp}-${Math.floor(Math.random() * 1000)}`,
      branchId: member.branchId,
      memberId: member.id,
      memberName: member.fullName,
      totalAmount: totalAmt,
      totalInstallments: installmentsCount,
      paidInstallments: paidCount,
      dueDate: newPayData.dueDate || new Date().toISOString().substring(0, 10),
      paymentDate: new Date().toISOString().substring(0, 10),
      paymentMethod: newPayData.paymentMethod || "Kredi Kartı",
      taxOrCardFee: cardTax,
      status: newPayStatus,
      instructorId: newPayData.instructorId || member.instructorId,
      commissionPercentage: commPct,
      netGymRevenue: netRev,
      history: historyItems,
      notes:
        newPayData.notes ||
        (cardTax > 0
          ? `Kayıt Tutarı: ${totalAmt.toLocaleString()} TL | Kart Vergi/Komisyon: -${cardTax.toLocaleString()} TL | Net: ${netBaseAfterTax.toLocaleString()} TL`
          : newPayStatus === "pending"
            ? "Üyeye borç kaydı oluşturuldu."
            : "Ödeme/Tahsilat kaydı oluşturuldu."),
      instructorCommissionStatus: "pending",
    };

    updateData((prev) => ({
      ...prev,
      payments: [newPayment, ...prev.payments],
      expenses: posExpense
        ? [posExpense, ...(prev.expenses || [])]
        : prev.expenses || [],
    }));

    if (newPayStatus === "pending") {
      showToast(
        `📌 ${member.fullName} için ${totalAmt.toLocaleString()} TL borç kaydı eklendi.`,
      );
    } else if (newPayStatus === "paid") {
      showToast(
        `💰 ${member.fullName} için ${totalAmt.toLocaleString()} TL tahsilat kaydedildi.` +
          (cardTax > 0
            ? ` (${cardTax.toLocaleString("tr-TR")} ₺ POS komisyonu gider olarak işlendi)`
            : ""),
      );
    } else {
      showToast(
        `🚨 ${member.fullName} için ${totalAmt.toLocaleString()} TL gecikmiş borç eklendi.`,
      );
    }

    setIsModalOpen(false);
  };

  // Toggle Installment Paid
  const handleToggleInstallmentPaid = (
    paymentId: string,
    installmentId: string,
  ) => {
    updateData((prev) => {
      let removedCardFee = 0;
      let targetMemberName = "";
      let wasPaid = false;

      const updatedPayments = prev.payments.map((p) => {
        if (p.id !== paymentId) return p;
        targetMemberName = p.memberName;

        const newHistory = p.history.map((h) => {
          if (h.id !== installmentId) return h;
          const isPaid = h.status === "paid";
          wasPaid = isPaid;
          if (isPaid) {
            removedCardFee = h.taxOrCardFee || 0;
          }
          return {
            ...h,
            status: isPaid ? "pending" : "paid",
            paidDate: isPaid
              ? undefined
              : new Date().toISOString().substring(0, 10),
            taxOrCardFee: isPaid ? 0 : h.taxOrCardFee,
          } as PaymentHistoryItem;
        });

        const paidCount = newHistory.filter((h) => h.status === "paid").length;
        const allPaid =
          newHistory.length > 0 && paidCount === newHistory.length;
        const anyOverdue = newHistory.some((h) => h.status === "overdue");
        const newStatus: "paid" | "pending" | "overdue" =
          newHistory.length === 0
            ? "paid"
            : allPaid
              ? "paid"
              : anyOverdue
                ? "overdue"
                : "pending";

        const totalHistoryCardFees = newHistory
          .filter((h) => h.status === "paid")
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
            e.category === "Banka & POS Komisyonu" &&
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
    showToast("Taksit durumu güncellendi.");
  };

  // Toggle Single Installment Paid with Confirmation
  const handleToggleInstallmentPaidClick = (
    paymentId: string,
    item: PaymentHistoryItem,
  ) => {
    const isPaid = item.status === "paid";
    const actionText = isPaid
      ? "ödenmedi (bekliyor) olarak değiştirmek"
      : "ödendi olarak işaretlemek";
    setConfirmModal({
      isOpen: true,
      title: isPaid ? "Taksit Durumunu Değiştir" : "Taksit Ödemesi Al",
      message: `${item.installmentNo}. Taksiti (${item.amount.toLocaleString()} ₺) ${actionText} istediğinize emin misiniz?`,
      confirmText: isPaid ? "Evet, Değiştir" : "Evet, Ödendi İşaretle",
      type: "primary",
      onConfirm: () => {
        handleToggleInstallmentPaid(paymentId, item.id);
      },
    });
  };

  // Open Single Installment Edit Modal
  const handleOpenEditInstallment = (
    paymentId: string,
    item: PaymentHistoryItem,
  ) => {
    setEditingInstallment({ paymentId, installment: item });
    setEditInstallmentData({
      amount: item.amount,
      dueDate: item.dueDate,
      status: item.status,
      paidDate: item.paidDate || new Date().toISOString().substring(0, 10),
    });
    setIsEditInstallmentModalOpen(true);
  };

  // Save Edit Single Installment with Confirmation Modal
  const handleRequestSaveEditInstallment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingInstallment) return;

    const { paymentId, installment } = editingInstallment;

    setConfirmModal({
      isOpen: true,
      title: "Taksit Bilgisini Güncelle",
      message: `${installment.installmentNo}. Taksit bilgilerini (Tutar: ${editInstallmentData.amount} ₺, Vade: ${editInstallmentData.dueDate}) güncellemek istediğinize emin misiniz?`,
      confirmText: "Evet, Güncelle",
      type: "primary",
      onConfirm: () => {
        updateData((prev) => ({
          ...prev,
          payments: prev.payments.map((p) => {
            if (p.id !== paymentId) return p;
            const isNowPaid = editInstallmentData.status === "paid";
            const newHistory = p.history.map((h) => {
              if (h.id !== installment.id) return h;
              return {
                ...h,
                amount: Number(editInstallmentData.amount) || h.amount,
                dueDate: editInstallmentData.dueDate || h.dueDate,
                status: editInstallmentData.status,
                paidDate: isNowPaid
                  ? editInstallmentData.paidDate ||
                    new Date().toISOString().substring(0, 10)
                  : undefined,
                taxOrCardFee: isNowPaid ? h.taxOrCardFee : 0,
              } as PaymentHistoryItem;
            });

            const newTotalAmount = newHistory.reduce(
              (sum, h) => sum + h.amount,
              0,
            );
            const paidCount = newHistory.filter(
              (h) => h.status === "paid",
            ).length;
            const allPaid =
              newHistory.length > 0 && paidCount === newHistory.length;
            const anyOverdue = newHistory.some((h) => h.status === "overdue");
            const newStatus =
              newHistory.length === 0
                ? "paid"
                : allPaid
                  ? "paid"
                  : anyOverdue
                    ? "overdue"
                    : "pending";

            const totalHistoryCardFees = newHistory
              .filter((h) => h.status === "paid")
              .reduce((sum, h) => sum + (h.taxOrCardFee || 0), 0);

            const { netGymRevenue: netRev } = calculateCommissionAndNetRevenue(
              newTotalAmount,
              totalHistoryCardFees,
              p.commissionPercentage,
              undefined,
              undefined,
              p.netGymRevenue,
            );

            return {
              ...p,
              totalAmount: newTotalAmount,
              paidInstallments: paidCount,
              totalInstallments: newHistory.length,
              status: newStatus,
              taxOrCardFee: totalHistoryCardFees,
              netGymRevenue: netRev,
              history: newHistory,
            };
          }),
        }));

        showToast(
          `✅ ${installment.installmentNo}. Taksit başarıyla güncellendi.`,
        );
        setIsEditInstallmentModalOpen(false);
        setEditingInstallment(null);
      },
    });
  };

  // Delete Single Installment with Confirmation Modal
  const handleDeleteInstallmentClick = (
    paymentId: string,
    item: PaymentHistoryItem,
  ) => {
    setConfirmModal({
      isOpen: true,
      title: "Taksiti Sil",
      message: `${item.installmentNo}. Taksiti (${item.amount.toLocaleString()} ₺) silmek istediğinize emin misiniz? Toplam ödeme tutarı ve taksit sayısı otomatik olarak güncellenecektir.`,
      confirmText: "Evet, Taksiti Sil",
      type: "danger",
      onConfirm: () => {
        updateData((prev) => ({
          ...prev,
          payments: prev.payments.map((p) => {
            if (p.id !== paymentId) return p;
            const filteredHistory = p.history
              .filter((h) => h.id !== item.id)
              .map((h, idx) => ({ ...h, installmentNo: idx + 1 }));

            const newTotalAmount = filteredHistory.reduce(
              (sum, h) => sum + h.amount,
              0,
            );
            const paidCount = filteredHistory.filter(
              (h) => h.status === "paid",
            ).length;
            const allPaid =
              filteredHistory.length > 0 &&
              paidCount === filteredHistory.length;
            const anyOverdue = filteredHistory.some(
              (h) => h.status === "overdue",
            );
            const newStatus =
              filteredHistory.length === 0
                ? "paid"
                : allPaid
                  ? "paid"
                  : anyOverdue
                    ? "overdue"
                    : "pending";

            const totalHistoryCardFees = filteredHistory
              .filter((h) => h.status === "paid")
              .reduce((sum, h) => sum + (h.taxOrCardFee || 0), 0);

            const { netGymRevenue: netRev } = calculateCommissionAndNetRevenue(
              newTotalAmount,
              totalHistoryCardFees,
              p.commissionPercentage,
              undefined,
              undefined,
              p.netGymRevenue,
            );

            return {
              ...p,
              totalAmount: newTotalAmount,
              totalInstallments: filteredHistory.length,
              paidInstallments: paidCount,
              status: newStatus,
              taxOrCardFee: totalHistoryCardFees,
              netGymRevenue: netRev,
              history: filteredHistory,
            };
          }),
        }));

        showToast(`🗑️ ${item.installmentNo}. Taksit kaydı silindi.`, "info");
      },
    });
  };

  // Delete Payment with Confirmation Modal
  const handleDeletePaymentClick = (payment: Payment) => {
    setConfirmModal({
      isOpen: true,
      title: "Ödeme Kaydını Sil",
      message: `"${payment.memberName}" üyesine ait ${payment.totalAmount.toLocaleString()} ₺ tutarındaki ödeme kaydını silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`,
      confirmText: "Evet, Sil",
      type: "danger",
      onConfirm: () => {
        updateData((prev) => ({
          ...prev,
          payments: prev.payments.filter((p) => p.id !== payment.id),
        }));
        showToast(
          `🗑️ "${payment.memberName}" üyesine ait ödeme kaydı silindi.`,
          "info",
        );
      },
    });
  };

  // Open Edit Payment Modal
  const handleOpenEditPayment = (payment: Payment) => {
    setEditingPayment(payment);
    setEditPayData({ ...payment });
    setEditCommType("percent");
    setEditCommVal(payment.commissionPercentage || 15);
    setIsEditModalOpen(true);
  };

  // Save Edit Payment with Confirmation Modal
  const handleRequestSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment) return;

    setConfirmModal({
      isOpen: true,
      title: "Ödeme Kaydını Güncelle",
      message: `"${editingPayment.memberName}" üyesine ait ödeme kaydındaki değişiklikleri kaydetmek istediğinize emin misiniz?`,
      confirmText: "Evet, Güncelle",
      type: "primary",
      onConfirm: () => {
        const totalAmt =
          Number(editPayData.totalAmount) || editingPayment.totalAmount;
        const installmentsCount =
          Number(editPayData.totalInstallments) ||
          editingPayment.totalInstallments;
        const isCard =
          (editPayData.paymentMethod || editingPayment.paymentMethod) ===
          "Kredi Kartı";
        const cardTax =
          isCard &&
          editPayData.taxOrCardFee !== "" &&
          editPayData.taxOrCardFee !== undefined
            ? Number(editPayData.taxOrCardFee)
            : 0;
        const {
          netBase: netBaseAfterTax,
          instructorCommission: instructorCommAmt,
          netGymRevenue: netRev,
          commissionPercentage: commPct,
        } = calculateCommissionAndNetRevenue(
          totalAmt,
          cardTax,
          undefined,
          editCommType,
          Number(editCommVal) || 0
        );

        let updatedHistory = editingPayment.history || [];
        const installmentAmt = Math.round(totalAmt / installmentsCount);

        if (updatedHistory.length !== installmentsCount) {
          updatedHistory = [];
          for (let i = 1; i <= installmentsCount; i++) {
            const dueDateObj = new Date(
              editPayData.dueDate || editingPayment.dueDate || "2026-08-15",
            );
            dueDateObj.setMonth(dueDateObj.getMonth() + (i - 1));
            const dueDateStr = dueDateObj.toISOString().substring(0, 10);
            const isPaid =
              i <=
              (editPayData.paidInstallments ?? editingPayment.paidInstallments);

            updatedHistory.push({
              id: `hist-${editingPayment.id}-${i}`,
              installmentNo: i,
              dueDate: dueDateStr,
              amount: installmentAmt,
              status: isPaid
                ? "paid"
                : editPayData.status === "overdue"
                  ? "overdue"
                  : "pending",
              paidDate: isPaid
                ? new Date().toISOString().substring(0, 10)
                : undefined,
            });
          }
        } else {
          updatedHistory = updatedHistory.map((h) => ({
            ...h,
            amount: installmentAmt,
          }));
        }

        const updatedPaidCount = updatedHistory.filter(
          (h) => h.status === "paid",
        ).length;
        const updatedStatus =
          editPayData.status ||
          (updatedPaidCount === installmentsCount ? "paid" : "pending");

        updateData((prev) => ({
          ...prev,
          payments: prev.payments.map((p) =>
            p.id === editingPayment.id
              ? {
                  ...p,
                  totalAmount: totalAmt,
                  totalInstallments: installmentsCount,
                  paidInstallments: updatedPaidCount,
                  paymentMethod: editPayData.paymentMethod || p.paymentMethod,
                  taxOrCardFee: cardTax,
                  status: updatedStatus,
                  dueDate: editPayData.dueDate || p.dueDate,
                  instructorId: editPayData.instructorId || p.instructorId,
                  commissionPercentage: commPct,
                  netGymRevenue: netRev,
                  history: updatedHistory,
                  notes: editPayData.notes || p.notes,
                }
              : p,
          ),
        }));

        showToast(
          `✅ "${editingPayment.memberName}" üyesinin ödeme kaydı güncellendi.`,
        );
        setIsEditModalOpen(false);
        setEditingPayment(null);
      },
    });
  };

  // Live Commission calculations for edit modal preview
  const editTotalAmt = Number(editPayData.totalAmount) || 0;
  const isEditCard =
    (editPayData.paymentMethod || editingPayment?.paymentMethod) ===
    "Kredi Kartı";
  const editCardTax =
    isEditCard &&
    editPayData.taxOrCardFee !== "" &&
    editPayData.taxOrCardFee !== undefined
      ? Number(editPayData.taxOrCardFee)
      : 0;
  const {
    netBase: editNetBaseAfterTax,
    instructorCommission: editPreviewInstructorComm,
    commissionPercentage: editPreviewCommPct,
    netGymRevenue: editPreviewNetGymRev,
  } = calculateCommissionAndNetRevenue(
    editTotalAmt,
    editCardTax,
    undefined,
    editCommType,
    Number(editCommVal) || 0
  );

  // Live Commission calculations for modal preview
  const currentTotalAmt = Number(newPayData.totalAmount) || 0;
  const currentCardTax =
    newPayData.paymentMethod === "Kredi Kartı" &&
    newPayData.taxOrCardFee !== "" &&
    newPayData.taxOrCardFee !== undefined
      ? Number(newPayData.taxOrCardFee)
      : 0;
  const {
    netBase: currentNetBaseAfterTax,
    instructorCommission: previewInstructorComm,
    commissionPercentage: previewCommPct,
    netGymRevenue: previewNetGymRev,
  } = calculateCommissionAndNetRevenue(
    currentTotalAmt,
    currentCardTax,
    undefined,
    commissionType,
    Number(commissionValue) || 0
  );

  // Live Commission calculations for member history modal inline form preview
  const modalTotalAmt = Number(modalDebtForm.totalAmount) || 0;
  const modalCardTax =
    modalDebtForm.paymentMethod === "Kredi Kartı" &&
    modalDebtForm.taxOrCardFee !== "" &&
    modalDebtForm.taxOrCardFee !== undefined
      ? Number(modalDebtForm.taxOrCardFee)
      : 0;
  const {
    netBase: modalNetBaseAfterTax,
    instructorCommission: modalPreviewInstructorComm,
    commissionPercentage: modalPreviewCommPct,
    netGymRevenue: modalPreviewNetGymRev,
  } = calculateCommissionAndNetRevenue(
    modalTotalAmt,
    modalCardTax,
    undefined,
    modalDebtForm.commissionType,
    Number(modalDebtForm.commissionValue) || 0
  );

  return (
    <div className="space-y-6">
      {/* Header & Sub-Tab Navigation */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 sm:p-5 rounded-2xl shadow-xl min-w-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <CreditCard className="w-5 h-5 text-emerald-400 shrink-0" />
            <h2 className="text-lg sm:text-xl font-bold text-white break-words">
              Finans, Gelir-Gider & Bütçe Yönetimi
            </h2>
            {effectiveBranchId !== "all" && (
              <span className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                <Building2 className="w-3 h-3 text-emerald-400" />
                {data.branches.find((b) => b.id === effectiveBranchId)?.name ||
                  "Kendi Şubeniz"}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1 break-words">
            Üyelik tahsilatları, eğitmen komisyonları ve şube bazlı operasyonel
            gider takibi.
          </p>
        </div>

        {/* Sub Navigation Buttons */}
        <div className="flex items-center bg-slate-800/90 border border-slate-700/80 p-1 rounded-xl shrink-0 gap-1 overflow-x-auto">
          <button
            onClick={() => setFinanceSubTab("incomes")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              financeSubTab === "incomes"
                ? "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Gelirler & Aidatlar</span>
          </button>
          <button
            onClick={() => setFinanceSubTab("expenses")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              financeSubTab === "expenses"
                ? "bg-rose-500 text-white shadow-md shadow-rose-500/20"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <TrendingDown className="w-3.5 h-3.5" />
            <span>Gider Takibi</span>
            {allExpenses.length > 0 && (
              <span className="bg-rose-950/80 text-rose-300 border border-rose-700/50 text-[10px] px-1.5 py-0.2 rounded-full font-extrabold">
                {
                  allExpenses.filter(
                    (e) =>
                      effectiveBranchId === "all" ||
                      e.branchId === effectiveBranchId,
                  ).length
                }
              </span>
            )}
          </button>
          <button
            onClick={() => setFinanceSubTab("balance")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              financeSubTab === "balance"
                ? "bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <PieChart className="w-3.5 h-3.5" />
            <span>Net Bütçe Dengesi</span>
          </button>
        </div>
      </div>

      {/* Global Financial KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">
              Tahsil Edilen Gelir
            </span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-emerald-400 mt-1">
            {totalCollected.toLocaleString()} ₺
          </p>
          <p className="text-[10px] text-slate-500 mt-1">
            Nakit / Havale tahsil edilen aidatlar
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">
              Bekleyen Alacak / Borç
            </span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-amber-400 mt-1">
            {totalPending.toLocaleString()} ₺
          </p>
          <p className="text-[10px] text-slate-500 mt-1">
            {totalOverdue > 0 ? (
              <span className="text-rose-400 font-bold">
                Geciken: {totalOverdue.toLocaleString()} ₺
              </span>
            ) : (
              "Tahsil edilecek toplam üye borcu"
            )}
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">
              Operasyonel Giderler
            </span>
            <TrendingDown className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl font-black text-rose-400 mt-1">
            {totalExpenseAmount.toLocaleString()} ₺
          </p>
          <p className="text-[10px] text-slate-500 mt-1">
            Kira, faturalar, maaşlar & bakım
          </p>
        </div>

        <div
          className={`p-4 rounded-2xl border relative overflow-hidden ${
            netProfit >= 0
              ? "bg-emerald-950/30 border-emerald-800/60"
              : "bg-rose-950/30 border-rose-800/60"
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-semibold ${netProfit >= 0 ? "text-emerald-300" : "text-rose-300"}`}
            >
              Net Bakiye / Kar
            </span>
            <Wallet
              className={`w-4 h-4 ${netProfit >= 0 ? "text-emerald-400" : "text-rose-400"}`}
            />
          </div>
          <p
            className={`text-2xl font-black mt-1 ${netProfit >= 0 ? "text-emerald-400" : "text-rose-400"}`}
          >
            {netProfit >= 0
              ? `+${netProfit.toLocaleString()} ₺`
              : `${netProfit.toLocaleString()} ₺`}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">
            Gider / Gelir Oranı:{" "}
            <span className="font-bold text-white">%{expenseRatio}</span>
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">
              Net Salon Hissesi (Komisyon Sonrası)
            </span>
            <DollarSign className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-2xl font-black text-sky-400 mt-1">
            {totalNetGymRevenue.toLocaleString()} ₺
          </p>
          <p className="text-[10px] text-amber-400/90 mt-1">
            Eğitmen Komisyonu: {totalCommission.toLocaleString()} ₺
          </p>
        </div>
      </div>

      {/* SUB-TAB 1: GELİRLER & AİDATLAR */}
      {financeSubTab === "incomes" && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Comprehensive Filter & Search Controls Bar */}
          <div className="bg-slate-900/90 border border-slate-800 p-4 sm:p-5 rounded-2xl space-y-4 shadow-xl">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3 flex-wrap">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                  Detaylı Finansal Filtreleme & Arama
                </h3>
              </div>

              {/* Reset Filters & Active Counts */}
              <div className="flex items-center gap-2">
                {(searchTerm ||
                  statusFilter !== "all" ||
                  selectedBranchFilter !== "all" ||
                  selectedMemberFilter !== "all" ||
                  startDateFilter ||
                  endDateFilter) && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="text-[11px] font-bold text-rose-400 hover:text-rose-300 bg-rose-950/40 border border-rose-800/50 px-2.5 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Filtreleri Temizle</span>
                  </button>
                )}

                <span className="text-[11px] font-bold text-slate-400 bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700">
                  {memberPaymentGroups.length} Üye Toplamı (
                  {filteredPayments.length} Borç Kaydı)
                </span>

                <button
                  type="button"
                  onClick={() => {
                    const currentBranchName =
                      branchFilterToUse === "all"
                        ? "Tüm Şubeler"
                        : data.branches.find((b) => b.id === branchFilterToUse)
                            ?.name || "Şube";
                    exportFinancialReportToPdf(
                      filteredPayments,
                      currentBranchName,
                    );
                  }}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer shrink-0 ml-1"
                  title="Filtrelenmiş Gelir & Aidat Raporunu PDF İndir"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Mali Rapor PDF</span>
                </button>

                <button
                  onClick={() => {
                    setNewPayStatus("pending");
                    setNewPayData({
                      memberId:
                        selectedMemberFilter !== "all"
                          ? selectedMemberFilter
                          : "",
                      totalAmount: "" as any,
                      totalInstallments: 1,
                      paymentMethod: "Kredi Kartı",
                      dueDate: new Date().toISOString().substring(0, 10),
                      instructorId: "ins-1",
                      notes: "",
                    });
                    setIsModalOpen(true);
                  }}
                  className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl shadow-md text-xs flex items-center gap-1.5 transition shrink-0 ml-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Yeni Ödeme / Borç</span>
                </button>
              </div>
            </div>

            {/* Filter Fields Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* 1. Şube Bazlı Filtre */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-emerald-400" />
                  <span>Şube Seçimi</span>
                </label>
                <select
                  value={branchFilterToUse}
                  onChange={(e) => setSelectedBranchFilter(e.target.value)}
                  disabled={
                    userSession.role === "branch_admin" ||
                    userSession.branchId !== "all"
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-60"
                >
                  <option value="all">🏢 Tüm Şubeler</option>
                  {data.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Ödeme Durumu Filtresi */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span>Ödeme Durumu</span>
                </label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="all">
                    ⚡️ Tüm Durumlar (Ödendi / Bekleyen / Geciken)
                  </option>
                  <option value="paid">✅ Ödendi (Tahsil Edildi)</option>
                  <option value="pending">⏳ Beklemede / Bekleyen Borç</option>
                  <option value="overdue">🚨 Gecikmede / Vadesi Geçmiş</option>
                </select>
              </div>

              {/* 3. Üye Seçimi */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                  <User className="w-3 h-3 text-emerald-400" />
                  <span>Üye Seçimi</span>
                </label>
                <select
                  value={selectedMemberFilter}
                  onChange={(e) => setSelectedMemberFilter(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="all">👤 Tüm Üyeler</option>
                  {scopedMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} ({m.branchType})
                    </option>
                  ))}
                </select>
              </div>

              {/* 4. Kelime Arama */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                  <Search className="w-3 h-3 text-emerald-400" />
                  <span>Arama</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Üye adı veya not..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
                </div>
              </div>
            </div>

            {/* Date Range Section */}
            <div className="pt-2 border-t border-slate-800/80 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1">
                <div className="flex items-center gap-1.5 shrink-0">
                  <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-xs font-semibold text-slate-300">
                    Tarih Aralığı:
                  </span>
                </div>
                <input
                  type="date"
                  value={startDateFilter}
                  onChange={(e) => setStartDateFilter(e.target.value)}
                  className="bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  title="Başlangıç Tarihi"
                />
                <span className="text-slate-500 text-xs text-center sm:text-left">
                  -
                </span>
                <input
                  type="date"
                  value={endDateFilter}
                  onChange={(e) => setEndDateFilter(e.target.value)}
                  className="bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  title="Bitiş Tarihi"
                />
              </div>

              {/* Quick Date Presets */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                <button
                  type="button"
                  onClick={() => applyDatePreset("all")}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition whitespace-nowrap cursor-pointer ${
                    !startDateFilter && !endDateFilter
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                      : "bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700"
                  }`}
                >
                  Tüm Zamanlar
                </button>
                <button
                  type="button"
                  onClick={() => applyDatePreset("this_month")}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-[11px] font-medium transition whitespace-nowrap cursor-pointer"
                >
                  Bu Ay
                </button>
                <button
                  type="button"
                  onClick={() => applyDatePreset("last_month")}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-[11px] font-medium transition whitespace-nowrap cursor-pointer"
                >
                  Geçen Ay
                </button>
                <button
                  type="button"
                  onClick={() => applyDatePreset("last_30_days")}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-[11px] font-medium transition whitespace-nowrap cursor-pointer"
                >
                  Son 30 Gün
                </button>
                <button
                  type="button"
                  onClick={() => applyDatePreset("this_year")}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-[11px] font-medium transition whitespace-nowrap cursor-pointer"
                >
                  Bu Yıl
                </button>
              </div>
            </div>

            {/* Active Filter Badges */}
            {(branchFilterToUse !== "all" ||
              statusFilter !== "all" ||
              startDateFilter ||
              endDateFilter ||
              selectedMemberFilter !== "all" ||
              searchTerm) && (
              <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-slate-800/60 text-[11px]">
                <span className="text-slate-400 font-semibold">
                  Aktif Filtreler:
                </span>

                {branchFilterToUse !== "all" && (
                  <span className="bg-emerald-950/60 text-emerald-300 border border-emerald-800/60 px-2 py-0.5 rounded-md flex items-center gap-1 font-medium">
                    <Building2 className="w-3 h-3 text-emerald-400" />
                    {data.branches.find((b) => b.id === branchFilterToUse)
                      ?.name || branchFilterToUse}
                  </span>
                )}

                {statusFilter !== "all" && (
                  <span className="bg-amber-950/60 text-amber-300 border border-amber-800/60 px-2 py-0.5 rounded-md font-medium">
                    {statusFilter === "paid" && "✅ Ödendi"}
                    {statusFilter === "pending" && "⏳ Beklemede"}
                    {statusFilter === "overdue" && "🚨 Gecikmede"}
                  </span>
                )}

                {(startDateFilter || endDateFilter) && (
                  <span className="bg-sky-950/60 text-sky-300 border border-sky-800/60 px-2 py-0.5 rounded-md font-medium flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-sky-400" />
                    {startDateFilter || "Tarihsiz"} → {endDateFilter || "Bugün"}
                  </span>
                )}

                {selectedMemberFilter !== "all" && (
                  <span className="bg-purple-950/60 text-purple-300 border border-purple-800/60 px-2 py-0.5 rounded-md font-medium">
                    👤{" "}
                    {
                      data.members.find((m) => m.id === selectedMemberFilter)
                        ?.fullName
                    }
                  </span>
                )}

                {searchTerm && (
                  <span className="bg-slate-800 text-slate-300 border border-slate-700 px-2 py-0.5 rounded-md font-medium">
                    🔍 "{searchTerm}"
                  </span>
                )}
              </div>
            )}
          </div>

          {/* UNIFIED PAYMENT RECORDS TABLE */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl space-y-0">
            {/* Sub-mode switcher bar */}
            <div className="p-3 bg-slate-800/60 border-b border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-xs">
                <button
                  type="button"
                  onClick={() => setRecordViewSubMode("consolidated")}
                  className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    recordViewSubMode === "consolidated"
                      ? "bg-emerald-500 text-slate-950 shadow"
                      : "text-slate-300 hover:text-white"
                  }`}
                  title="Her üyenin tüm borç ve ödemelerini hesaplayarak tek satırda net toplamları gösterir"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>
                    Konsolide Üye Toplamları ({memberPaymentGroups.length} Üye)
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setRecordViewSubMode("individual")}
                  className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    recordViewSubMode === "individual"
                      ? "bg-emerald-500 text-slate-950 shadow"
                      : "text-slate-300 hover:text-white"
                  }`}
                  title="Girilen tüm borç ve ödeme paketlerini ayrı ayrı satırlarda listeler"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>
                    Tekil Borç / Ödeme Paketleri ({filteredPayments.length}{" "}
                    Paket)
                  </span>
                </button>
              </div>

              <span className="text-[11px] font-semibold text-slate-400">
                {recordViewSubMode === "consolidated"
                  ? "💡 Üye bazında tüm paketlerin toplam borç, tahsilat, kalan ve komisyon hesabı gösterilmektedir."
                  : "💡 Tüm kayıtlı borç ve ödeme paketleri tekil olarak listelenmektedir."}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-200">
                <thead className="bg-slate-800/80 uppercase font-bold text-[10px] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3.5 px-4">Üye Adı</th>
                    <th className="py-3.5 px-4">Toplam Tutar / Borç</th>
                    <th className="py-3.5 px-4">Taksit Durumu</th>
                    <th className="py-3.5 px-4">Eğitmen Komisyonu</th>
                    <th className="py-3.5 px-4">Durum</th>
                    <th className="py-3.5 px-4 text-right">
                      Geçmiş & Aksiyonlar
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {recordViewSubMode === "consolidated" ? (
                    /* CONSOLIDATED MEMBER VIEW */
                    memberPaymentGroups.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="text-center py-8 text-slate-400"
                        >
                          Filtrelere uygun ödeme veya borç kaydı bulunamadı.
                        </td>
                      </tr>
                    ) : (
                      memberPaymentGroups.map((g) => {
                        const isExpanded = expandedMemberKey === g.memberId;
                        return (
                          <React.Fragment key={g.memberId}>
                            <tr className="hover:bg-slate-800/50 transition">
                              <td className="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <span>{g.memberName}</span>
                                  </div>
                                  {g.paymentRecords.length > 1 && (
                                    <span className="text-[10px] text-emerald-400 font-medium bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.2 rounded mt-0.5 inline-block">
                                      📦 {g.paymentRecords.length} Kayıt
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td className="py-3.5 px-4">
                                <div className="font-black text-emerald-400 text-sm">
                                  {g.totalAmount.toLocaleString("tr-TR")} ₺
                                </div>
                                <div className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5 flex-wrap">
                                  <span className="text-emerald-400 font-semibold">
                                    +{g.totalPaidAmount.toLocaleString("tr-TR")}{" "}
                                    ₺ Alınan
                                  </span>
                                  <span>•</span>
                                  {g.remainingAmount > 0 ? (
                                    <span className="text-amber-400 font-bold">
                                      {g.remainingAmount.toLocaleString(
                                        "tr-TR",
                                      )}{" "}
                                      ₺ Kalan
                                    </span>
                                  ) : (
                                    <span className="text-emerald-400 font-bold">
                                      Borcu Yok ✓
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td className="py-3.5 px-4">
                                <span className="font-semibold text-slate-300">
                                  {g.paidInstallments} / {g.totalInstallments}{" "}
                                  Taksit Ödendi
                                </span>
                                <div className="w-24 bg-slate-800 rounded-full h-1.5 mt-1 overflow-hidden border border-slate-700">
                                  <div
                                    className="bg-emerald-500 h-1.5 rounded-full"
                                    style={{
                                      width: `${g.totalInstallments > 0 ? Math.min(100, Math.round((g.paidInstallments / g.totalInstallments) * 100)) : 100}%`,
                                    }}
                                  />
                                </div>
                              </td>

                              <td className="py-3.5 px-4">
                                <div className="font-semibold text-slate-200">
                                  {g.totalCommission.toLocaleString("tr-TR")} ₺
                                  Komisyon
                                </div>
                                {g.instructors.length > 0 && (
                                  <div className="text-[10px] text-slate-400 truncate max-w-[140px]">
                                    {g.instructors
                                      .map(formatInstructorName)
                                      .join(", ")}
                                  </div>
                                )}
                              </td>

                              <td className="py-3.5 px-4 whitespace-nowrap">
                                {g.status === "paid" && (
                                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 inline-block">
                                    Ödendi ✓
                                  </span>
                                )}
                                {g.status === "pending" && (
                                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 inline-block">
                                    ⏳{" "}
                                    {g.remainingAmount.toLocaleString("tr-TR")}{" "}
                                    ₺ Borçlu
                                  </span>
                                )}
                                {g.status === "overdue" && (
                                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse inline-block">
                                    🚨{" "}
                                    {g.remainingAmount.toLocaleString("tr-TR")}{" "}
                                    ₺ Gecikmede
                                  </span>
                                )}
                              </td>

                              <td className="py-3.5 px-4 text-right">
                                <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const targetMem =
                                        g.memberObj ||
                                        ({
                                          id: g.memberId,
                                          fullName: g.memberName,
                                          phone: "",
                                          branchType: "Judo",
                                          membershipStatus: "active",
                                          joinDate: "",
                                          lastVisitDate: "",
                                          membershipType: "Aylık",
                                          membershipFee: g.totalAmount,
                                          tcNo: "",
                                          bloodGroup: "A RH+",
                                          emergencyContactName: "",
                                          emergencyContactPhone: "",
                                          branchId: g.branchId,
                                        } as unknown as Member);
                                      handleOpenMemberHistory(targetMem);
                                    }}
                                    title="Bu üyenin tüm borç ve ödeme geçmişini detaylı pencerede görüntüle"
                                    className="px-2.5 py-1.5 bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 font-bold rounded-lg transition border border-emerald-500/30 flex items-center gap-1 text-[11px] shadow-sm cursor-pointer"
                                  >
                                    <History className="w-3.5 h-3.5" />
                                    <span>Ödeme Geçmişi</span>
                                  </button>

                                  {g.remainingAmount > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const phone = g.memberObj?.phone || "";
                                        if (!phone) {
                                          showToast(
                                            `${g.memberName} üyesinin telefon numarası kayıtlı değil.`,
                                            "error",
                                          );
                                          return;
                                        }
                                        const gymName =
                                          data.settings.gymName ||
                                          "BK Judo Academy";
                                        const text = `Sayın ${g.memberName}, ${gymName} kulübünüze ait toplam ${g.remainingAmount.toLocaleString("tr-TR")} ₺ tutarında açık borç bakiyeniz bulunmaktadır. Ödemenizi salondaki resepsiyonumuzdan veya EFT/Havale ile kolayca tamamlayabilirsiniz. Keyifli antrenmanlar dileriz! 🏋️‍♂️`;
                                        const cleanPhone = phone.replace(
                                          /[^0-9]/g,
                                          "",
                                        );
                                        window.open(
                                          `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`,
                                          "_blank",
                                        );
                                        showToast(
                                          `🚀 ${g.memberName} üyesine WhatsApp ödeme hatırlatması yönlendirildi.`,
                                        );
                                      }}
                                      title="WhatsApp Ödeme Hatırlatması Gönder"
                                      className="p-1.5 bg-emerald-500/20 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 rounded-lg transition border border-emerald-500/30 cursor-pointer"
                                    >
                                      <MessageSquare className="w-4 h-4" />
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedMemberKey(
                                        isExpanded ? null : g.memberId,
                                      )
                                    }
                                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition flex items-center gap-1 text-[11px] cursor-pointer"
                                  >
                                    <span>
                                      Paketler ({g.paymentRecords.length})
                                    </span>
                                    {isExpanded ? (
                                      <ChevronUp className="w-3.5 h-3.5" />
                                    ) : (
                                      <ChevronDown className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </div>
                              </td>
                            </tr>

                            {/* Expanded Member Payment Packages Breakdown */}
                            {isExpanded && (
                              <tr className="bg-slate-950/80">
                                <td colSpan={6} className="p-4">
                                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                                    <div className="flex items-center justify-between border-b border-slate-800 pb-2 flex-wrap gap-2">
                                      <h4 className="font-bold text-xs text-white flex items-center gap-1.5">
                                        <span>
                                          📦 {g.memberName} - Kayıtlı Borç &
                                          Ödeme Paket Detayları
                                        </span>
                                      </h4>
                                      <span className="text-[11px] text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                                        Toplam Borç:{" "}
                                        {g.totalAmount.toLocaleString("tr-TR")}{" "}
                                        ₺ • Tahsil: +
                                        {g.totalPaidAmount.toLocaleString(
                                          "tr-TR",
                                        )}{" "}
                                        ₺ • Kalan:{" "}
                                        {g.remainingAmount.toLocaleString(
                                          "tr-TR",
                                        )}{" "}
                                        ₺
                                      </span>
                                    </div>

                                    <div className="space-y-3">
                                      {g.paymentRecords.map((p, pIdx) => {
                                        const pInstructor =
                                          data.instructors.find(
                                            (i) => i.id === p.instructorId,
                                          );
                                        return (
                                          <div
                                            key={p.id}
                                            className="bg-slate-950 border border-slate-800/80 rounded-xl p-3 space-y-2"
                                          >
                                            <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                                              <div className="flex items-center gap-2 flex-wrap">
                                                <span className="font-bold text-slate-200 bg-slate-800 px-2 py-0.5 rounded text-[11px] border border-slate-700">
                                                  Paket #{pIdx + 1}
                                                </span>
                                                <span className="font-black text-emerald-400">
                                                  {p.totalAmount.toLocaleString(
                                                    "tr-TR",
                                                  )}{" "}
                                                  ₺
                                                </span>
                                                <span className="text-slate-400">
                                                  • {p.totalInstallments} Taksit
                                                  ({p.paymentMethod})
                                                </span>
                                                {p.dueDate && (
                                                  <span className="text-slate-500 text-[10px]">
                                                    Vade: {p.dueDate}
                                                  </span>
                                                )}
                                              </div>

                                              <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-slate-400 text-[11px]">
                                                  Komisyon: %
                                                  {p.commissionPercentage} (
                                                  {formatInstructorName(
                                                    pInstructor?.fullName,
                                                  ) || "Hoca"}
                                                  ) • Net Salon Hissesi:{" "}
                                                  {getPaymentNetGymRevenue(p).toLocaleString(
                                                    "tr-TR",
                                                  )}{" "}
                                                  ₺
                                                </span>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    handleOpenEditPayment(p)
                                                  }
                                                  className="p-1.5 bg-slate-800 hover:bg-slate-700 text-sky-400 rounded-lg text-[10px] border border-slate-700 cursor-pointer font-bold"
                                                  title="Paketi Düzenle"
                                                >
                                                  Düzenle
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    handleDeletePaymentClick(p)
                                                  }
                                                  className="p-1.5 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white rounded-lg text-[10px] border border-rose-500/20 cursor-pointer font-bold"
                                                  title="Paketi Sil"
                                                >
                                                  Sil
                                                </button>
                                              </div>
                                            </div>

                                            {/* Installment Items */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-2 border-t border-slate-800/60">
                                              {p.history.map((h) => (
                                                <div
                                                  key={h.id}
                                                  className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 text-xs ${
                                                    h.status === "paid"
                                                      ? "bg-emerald-950/20 border-emerald-800/40 text-emerald-200"
                                                      : h.status === "overdue"
                                                        ? "bg-rose-950/30 border-rose-800/40 text-rose-200"
                                                        : "bg-slate-900 border-slate-800 text-slate-200"
                                                  }`}
                                                >
                                                  <div className="min-w-0">
                                                    <p className="font-bold text-[11px]">
                                                      {h.installmentNo}. Taksit:{" "}
                                                      {h.amount.toLocaleString(
                                                        "tr-TR",
                                                      )}{" "}
                                                      ₺
                                                    </p>
                                                    <p className="text-[10px] text-slate-400">
                                                      Vade: {h.dueDate}
                                                    </p>
                                                    {h.paidDate && (
                                                      <p className="text-[10px] text-emerald-400">
                                                        Ödendi: {h.paidDate}
                                                      </p>
                                                    )}
                                                  </div>

                                                  <div className="flex items-center gap-1 shrink-0">
                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        if (h.status === "paid") {
                                                          handleToggleInstallmentPaidClick(p.id, h);
                                                        } else {
                                                          handleOpenPartialPayModal(p, h);
                                                        }
                                                      }}
                                                      className={`px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${
                                                        h.status === "paid"
                                                          ? "bg-emerald-500 text-slate-950"
                                                          : "bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/30"
                                                      }`}
                                                    >
                                                      {h.status === "paid"
                                                        ? "Ödendi ✓"
                                                        : "Ödeme Al (Kısmi/Tam)"}
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        handleOpenEditInstallment(
                                                          p.id,
                                                          h,
                                                        )
                                                      }
                                                      title="Taksiti Düzenle"
                                                      className="p-1 bg-slate-800 hover:bg-slate-700 text-sky-400 rounded text-[10px] border border-slate-700 cursor-pointer"
                                                    >
                                                      <Edit2 className="w-3 h-3" />
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        handleDeleteInstallmentClick(
                                                          p.id,
                                                          h,
                                                        )
                                                      }
                                                      title="Taksiti Sil"
                                                      className="p-1 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white rounded text-[10px] border border-rose-500/20 cursor-pointer"
                                                    >
                                                      <Trash2 className="w-3 h-3" />
                                                    </button>
                                                  </div>
                                                </div>
                                              ))}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })
                    )
                  ) : /* INDIVIDUAL PAYMENT PACKAGES VIEW */
                  filteredPayments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="text-center py-8 text-slate-400"
                      >
                        Kayıtlı ödeme bulunamadı.
                      </td>
                    </tr>
                  ) : (
                    filteredPayments.map((p) => {
                      const isExpanded = expandedPaymentId === p.id;
                      const instructor = data.instructors.find(
                        (i) => i.id === p.instructorId,
                      );
                      const memberObj = data.members.find(
                        (m) => m.id === p.memberId,
                      );

                      return (
                        <React.Fragment key={p.id}>
                          <tr className="hover:bg-slate-800/50 transition">
                            <td className="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                              <span>{p.memberName}</span>
                            </td>
                            <td className="py-3.5 px-4 font-black text-emerald-400">
                              {p.totalAmount.toLocaleString("tr-TR")} ₺
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="font-semibold text-slate-300">
                                {p.paidInstallments} / {p.totalInstallments}{" "}
                                Taksit Ödendi
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-slate-300">
                              {p.commissionPercentage}% (
                              {formatInstructorName(instructor?.fullName) ||
                                "Hoca"}
                              )
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              {p.status === "paid" && (
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 inline-block whitespace-nowrap">
                                  Ödendi
                                </span>
                              )}
                              {p.status === "pending" && (
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-400 border border-sky-500/30 inline-block whitespace-nowrap">
                                  Bekliyor
                                </span>
                              )}
                              {p.status === "overdue" && (
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse inline-block whitespace-nowrap">
                                  Gecikmede
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const targetMem =
                                      memberObj ||
                                      ({
                                        id: p.memberId,
                                        fullName: p.memberName,
                                        phone: "",
                                        branchType: "Judo",
                                        membershipStatus: "active",
                                        joinDate: p.dueDate,
                                        lastVisitDate: p.dueDate,
                                        membershipType: "Aylık",
                                        membershipFee: p.totalAmount,
                                        tcNo: "",
                                        bloodGroup: "A RH+",
                                        emergencyContactName: "",
                                        emergencyContactPhone: "",
                                        branchId: p.branchId,
                                      } as unknown as Member);
                                    handleOpenMemberHistory(targetMem);
                                  }}
                                  title="Bu üyenin tüm borç ve ödeme geçmişini görüntüle"
                                  className="px-2.5 py-1.5 bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 font-bold rounded-lg transition border border-emerald-500/30 flex items-center gap-1 text-[11px] shadow-sm cursor-pointer"
                                >
                                  <History className="w-3.5 h-3.5" />
                                  <span>Ödeme Geçmişi</span>
                                </button>

                                {(p.status === "pending" ||
                                  p.status === "overdue") && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const phone = memberObj?.phone || "";
                                      if (!phone) {
                                        showToast(
                                          `${p.memberName} üyesinin telefon numarası kayıtlı değil.`,
                                          "error",
                                        );
                                        return;
                                      }
                                      const gymName =
                                        data.settings.gymName ||
                                        "BK Judo Academy";
                                      const text = `Sayın ${p.memberName}, ${gymName} kulübünüze ait ${p.dueDate} vadeli ${p.totalAmount.toLocaleString("tr-TR")} ₺ tutarındaki ödemeniz bulunmaktadır. Ödemenizi salondaki resepsiyonumuzdan veya EFT/Havale ile kolayca tamamlayabilirsiniz. Keyifli antrenmanlar dileriz! 🏋️‍♂️`;
                                      const cleanPhone = phone.replace(
                                        /[^0-9]/g,
                                        "",
                                      );
                                      window.open(
                                        `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`,
                                        "_blank",
                                      );
                                      showToast(
                                        `🚀 ${p.memberName} üyesine WhatsApp ödeme hatırlatması yönlendirildi.`,
                                      );
                                    }}
                                    title="WhatsApp Ödeme Hatırlatması Gönder"
                                    className="p-1.5 bg-emerald-500/20 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 rounded-lg transition border border-emerald-500/30 cursor-pointer"
                                  >
                                    <MessageSquare className="w-4 h-4" />
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleOpenEditPayment(p)}
                                  title="Ödemeyi Düzenle"
                                  className="p-1.5 bg-slate-800 hover:bg-slate-700 text-sky-400 hover:text-sky-300 rounded-lg transition border border-slate-700 cursor-pointer"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleDeletePaymentClick(p)}
                                  title="Ödemeyi Sil"
                                  className="p-1.5 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white rounded-lg transition border border-rose-500/20 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedPaymentId(
                                      isExpanded ? null : p.id,
                                    )
                                  }
                                  className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition flex items-center gap-1 text-[11px] cursor-pointer"
                                >
                                  <span>Taksitler</span>
                                  {isExpanded ? (
                                    <ChevronUp className="w-3.5 h-3.5" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr className="bg-slate-950/80">
                              <td colSpan={6} className="p-4">
                                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                                  <div className="flex items-center justify-between">
                                    <h4 className="font-bold text-xs text-white">
                                      Taksit Geçmiş Detayı
                                    </h4>
                                    <span className="text-[10px] text-slate-400 bg-slate-800 px-2.5 py-1 rounded-full border border-slate-700 font-medium">
                                      {p.history.length} Taksit Planlandı
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                                    {p.history.map((h) => (
                                      <div
                                        key={h.id}
                                        className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                                          h.status === "paid"
                                            ? "bg-emerald-950/20 border-emerald-800/40 text-emerald-200"
                                            : h.status === "overdue"
                                              ? "bg-rose-950/30 border-rose-800/40 text-rose-200"
                                              : "bg-slate-800 border-slate-700 text-slate-200"
                                        }`}
                                      >
                                        <div className="min-w-0 flex-1">
                                          <p className="font-bold truncate">
                                            {h.installmentNo}. Taksit:{" "}
                                            {h.amount.toLocaleString("tr-TR")} ₺
                                          </p>
                                          <p className="text-[10px] text-slate-400">
                                            Vade: {h.dueDate}
                                          </p>
                                          {h.paidDate && (
                                            <p className="text-[10px] text-emerald-400">
                                              Ödendi: {h.paidDate}
                                            </p>
                                          )}
                                        </div>

                                        <div className="flex items-center gap-1 shrink-0">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleToggleInstallmentPaidClick(
                                                p.id,
                                                h,
                                              )
                                            }
                                            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                                              h.status === "paid"
                                                ? "bg-emerald-500 text-slate-950"
                                                : "bg-slate-700 hover:bg-emerald-500 text-white hover:text-slate-950"
                                            }`}
                                          >
                                            {h.status === "paid"
                                              ? "Ödendi ✓"
                                              : "Öde"}
                                          </button>

                                          {h.status !== "paid" && (
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const phone =
                                                  memberObj?.phone || "";
                                                if (!phone) {
                                                  showToast(
                                                    `${p.memberName} üyesinin telefon numarası bulunamadı.`,
                                                    "error",
                                                  );
                                                  return;
                                                }
                                                const gymName =
                                                  data.settings.gymName ||
                                                  "BK Judo Academy";
                                                const text = `Sayın ${p.memberName}, ${gymName} kulübünüze ait ${h.dueDate} vadeli ${h.amount.toLocaleString("tr-TR")} ₺ tutarındaki ${h.installmentNo}. Taksit ödemeniz bulunmaktadır. Ödemenizi salondaki resepsiyonumuzdan veya EFT/Havale ile tamamlayabilirsiniz. Teşekkür ederiz!`;
                                                const cleanPhone =
                                                  phone.replace(/[^0-9]/g, "");
                                                window.open(
                                                  `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`,
                                                  "_blank",
                                                );
                                                showToast(
                                                  `🚀 ${p.memberName} için ${h.installmentNo}. Taksit WhatsApp hatırlatma mesajı açıldı.`,
                                                );
                                              }}
                                              title="Taksit İçin WhatsApp Hatırlatması Gönder"
                                              className="p-1 bg-emerald-500/20 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 rounded-lg transition border border-emerald-500/30 cursor-pointer"
                                            >
                                              <MessageSquare className="w-3.5 h-3.5" />
                                            </button>
                                          )}

                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleOpenEditInstallment(p.id, h)
                                            }
                                            title="Taksiti Düzenle"
                                            className="p-1 bg-slate-800 hover:bg-slate-700 text-sky-400 hover:text-sky-300 rounded-lg transition border border-slate-700 cursor-pointer"
                                          >
                                            <Edit2 className="w-3.5 h-3.5" />
                                          </button>

                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleDeleteInstallmentClick(
                                                p.id,
                                                h,
                                              )
                                            }
                                            title="Taksiti Sil"
                                            className="p-1 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white rounded-lg transition border border-rose-500/20 cursor-pointer"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: GİDER TAKİBİ */}
      {financeSubTab === "expenses" && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Expenses Action & Search Bar */}
          <div className="flex flex-col gap-3 bg-slate-900/90 border border-slate-800 p-3.5 sm:p-4 rounded-2xl">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Gider adı, fatura/fiş no veya not ara..."
                    value={expenseSearch}
                    onChange={(e) => setExpenseSearch(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>

                <select
                  value={expenseCategoryFilter}
                  onChange={(e) => setExpenseCategoryFilter(e.target.value)}
                  className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  <option value="all">🏷️ Tüm Kategoriler</option>
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <select
                  value={branchFilterToUse}
                  onChange={(e) => setSelectedBranchFilter(e.target.value)}
                  disabled={
                    userSession.role === "branch_admin" ||
                    userSession.branchId !== "all"
                  }
                  className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500 disabled:opacity-60"
                >
                  <option value="all">🏢 Tüm Şubeler (Giderler)</option>
                  {data.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => {
                    const currentBranchName =
                      branchFilterToUse === "all"
                        ? "Tüm Şubeler"
                        : data.branches.find((b) => b.id === branchFilterToUse)
                            ?.name || "Şube";
                    exportExpensesToPdf(filteredExpenses, currentBranchName);
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-rose-400 border border-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>Gider Raporu İndir</span>
                </button>
                <button
                  onClick={() => setIsExpenseModalOpen(true)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-rose-500 hover:bg-rose-400 text-white font-bold rounded-xl text-xs transition shadow-lg shadow-rose-500/20 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Gider Kaydı Ekle</span>
                </button>
              </div>
            </div>

            {/* Expenses Date Filter Row */}
            <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-rose-400" />
                <span className="text-slate-300 font-semibold text-[11px]">
                  Gider Tarih Aralığı:
                </span>
                <input
                  type="date"
                  value={startDateFilter}
                  onChange={(e) => setStartDateFilter(e.target.value)}
                  className="bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
                <span className="text-slate-500">-</span>
                <input
                  type="date"
                  value={endDateFilter}
                  onChange={(e) => setEndDateFilter(e.target.value)}
                  className="bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => applyDatePreset("this_month")}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-[11px] font-medium transition cursor-pointer"
                >
                  Bu Ay
                </button>
                <button
                  type="button"
                  onClick={() => applyDatePreset("last_month")}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-[11px] font-medium transition cursor-pointer"
                >
                  Geçen Ay
                </button>
                {(startDateFilter ||
                  endDateFilter ||
                  expenseSearch ||
                  expenseCategoryFilter !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setExpenseSearch("");
                      setExpenseCategoryFilter("all");
                      setStartDateFilter("");
                      setEndDateFilter("");
                    }}
                    className="px-2.5 py-1 bg-rose-950/40 text-rose-300 border border-rose-800/50 hover:bg-rose-900/50 rounded-lg text-[11px] font-bold transition flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                    <span>Filtreleri Temizle</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Expense Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-200">
                <thead className="bg-slate-800/80 uppercase font-bold text-[10px] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3.5 px-4">Şube</th>
                    <th className="py-3.5 px-4">Gider Başlığı</th>
                    <th className="py-3.5 px-4">Kategori</th>
                    <th className="py-3.5 px-4">Tutar</th>
                    <th className="py-3.5 px-4">Tarih</th>
                    <th className="py-3.5 px-4">Ödeme Yöntemi</th>
                    <th className="py-3.5 px-4">Fiş/Fatura No</th>
                    <th className="py-3.5 px-4">Kaydeden</th>
                    <th className="py-3.5 px-4 text-right">Aksiyon</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredExpenses.length === 0 ? (
                    <tr>
                      <td
                        colSpan={9}
                        className="text-center py-12 text-slate-400"
                      >
                        <div className="max-w-xs mx-auto text-center space-y-2">
                          <Receipt className="w-8 h-8 text-slate-600 mx-auto" />
                          <p className="font-semibold text-slate-300">
                            Gider kaydı bulunamadı.
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Yeni bir operasyonel gider eklemek için &quot;Gider
                            Kaydı Ekle&quot; butonunu kullanabilirsiniz.
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredExpenses.map((exp) => {
                      const branch = data.branches.find(
                        (b) => b.id === exp.branchId,
                      );

                      return (
                        <tr
                          key={exp.id}
                          className="hover:bg-slate-800/50 transition"
                        >
                          <td className="py-3.5 px-4">
                            <span className="bg-slate-800 text-slate-300 border border-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 w-fit">
                              <Building2 className="w-3 h-3 text-slate-400" />
                              {branch ? branch.name : "Genel"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-bold text-white">
                            <div>{exp.title}</div>
                            {exp.notes && (
                              <div className="text-[10px] text-slate-400 font-normal line-clamp-1 mt-0.5">
                                {exp.notes}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="bg-rose-500/10 text-rose-300 border border-rose-500/20 text-[10px] font-bold px-2 py-0.5 rounded-full">
                              {exp.category}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-black text-rose-400 text-sm">
                            {exp.amount.toLocaleString()} ₺
                          </td>
                          <td className="py-3.5 px-4 text-slate-300 font-medium">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-500" />
                              <span>{exp.date}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-slate-300">
                            {exp.paymentMethod}
                          </td>
                          <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">
                            {exp.receiptNo || "-"}
                          </td>
                          <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                            {exp.createdBy || "Sistem"}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleOpenEditExpense(exp)}
                                className="p-1.5 text-slate-400 hover:text-sky-400 hover:bg-slate-800 rounded-lg transition"
                                title="Gideri Düzenle"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteExpenseClick(exp)}
                                className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition"
                                title="Gideri Sil"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: NET BÜTÇE DENGESİ & ANALİZ */}
      {financeSubTab === "balance" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Comparative Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Brüt Tahsil Edilen Gelir
                </span>
                <ArrowUpRight className="w-5 h-5 text-emerald-400" />
              </div>
              <div className="text-3xl font-black text-emerald-400">
                {totalCollected.toLocaleString()} ₺
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Geçerli şube için ödenmiş olan toplam üyelik ve hizmet paket
                tahsilatları.
              </p>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Toplam Operasyonel Gider
                </span>
                <ArrowDownRight className="w-5 h-5 text-rose-400" />
              </div>
              <div className="text-3xl font-black text-rose-400">
                {totalExpenseAmount.toLocaleString()} ₺
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Tüm kategoriler dahil şube bazlı toplam işletme gideri.
              </p>
            </div>

            <div
              className={`border p-5 rounded-2xl space-y-2 ${
                netProfit >= 0
                  ? "bg-emerald-950/20 border-emerald-800/50"
                  : "bg-rose-950/20 border-rose-800/50"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Net İşletme Dengesi / Kar
                </span>
                <Wallet
                  className={`w-5 h-5 ${netProfit >= 0 ? "text-emerald-400" : "text-rose-400"}`}
                />
              </div>
              <div
                className={`text-3xl font-black ${
                  netProfit >= 0 ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {netProfit >= 0
                  ? `+${netProfit.toLocaleString()} ₺`
                  : `${netProfit.toLocaleString()} ₺`}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {netProfit >= 0
                  ? "Giderlerin üzerinde pozitif nakit akışı ve kar dengesi sağlanmıştır."
                  : "Dikkat: Dönem giderleri toplam tahsil edilen geliri aşmaktadır."}
              </p>
            </div>
          </div>

          {/* Expenses by Category Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Category Progress Bars */}
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Tag className="w-4 h-4 text-rose-400" />
                <span>Kategori Bazlı Gider Dağılımı</span>
              </h3>

              <div className="space-y-3 pt-2">
                {EXPENSE_CATEGORIES.map((cat) => {
                  const catTotal = allExpenses
                    .filter(
                      (e) =>
                        (effectiveBranchId === "all" ||
                          e.branchId === effectiveBranchId) &&
                        e.category === cat,
                    )
                    .reduce((sum, e) => sum + e.amount, 0);

                  const pct =
                    totalExpenseAmount > 0
                      ? Math.round((catTotal / totalExpenseAmount) * 100)
                      : 0;

                  return (
                    <div key={cat} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-300">{cat}</span>
                        <span className="text-slate-100 font-bold">
                          {catTotal.toLocaleString()} ₺{" "}
                          <span className="text-slate-500 font-normal">
                            (%{pct})
                          </span>
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-rose-500 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Branch Expense Comparison */}
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Building2 className="w-4 h-4 text-sky-400" />
                <span>Şube Bazlı Bütçe Dengesi</span>
              </h3>

              <div className="space-y-3">
                {data.branches
                  .filter(
                    (b) =>
                      effectiveBranchId === "all" || b.id === effectiveBranchId,
                  )
                  .map((branch) => {
                    const bIncome = data.payments
                      .filter(
                        (p) => getEffectivePaymentBranchId(p) === branch.id,
                      )
                      .reduce((sum, p) => sum + getPaymentPaidAmount(p), 0);

                    const bExpense = allExpenses
                      .filter((e) => e.branchId === branch.id)
                      .reduce((sum, e) => sum + e.amount, 0);

                    const bNet = bIncome - bExpense;

                    return (
                      <div
                        key={branch.id}
                        className="bg-slate-800/60 border border-slate-700/60 p-4 rounded-xl space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white text-sm">
                            {branch.name}
                          </span>
                          <span
                            className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                              bNet >= 0
                                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                            }`}
                          >
                            Net:{" "}
                            {bNet >= 0
                              ? `+${bNet.toLocaleString()} ₺`
                              : `${bNet.toLocaleString()} ₺`}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                          <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                            <span className="text-[10px] text-slate-400 block">
                              Tahsilat (Gelir)
                            </span>
                            <span className="font-bold text-emerald-400">
                              {bIncome.toLocaleString()} ₺
                            </span>
                          </div>
                          <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                            <span className="text-[10px] text-slate-400 block">
                              Gider
                            </span>
                            <span className="font-bold text-rose-400">
                              {bExpense.toLocaleString()} ₺
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Payment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md p-2 sm:p-4 flex items-start sm:items-center justify-center">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative my-2 sm:my-8 max-h-[92vh] flex flex-col">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800 z-10"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="shrink-0 pr-8 mb-4">
              <h3 className="text-xl font-bold mb-1 text-white">
                Yeni Ödeme & Taksit Kaydı
              </h3>
              <p className="text-xs text-slate-400">
                Üyelik paket ödemesini kaydetme ve taksit planı oluşturma.
              </p>
            </div>

            <form
              onSubmit={handleCreatePayment}
              className="space-y-4 text-xs overflow-y-auto pr-1 flex-1"
            >
              <div>
                <label className="block font-semibold mb-1 text-slate-300">
                  İşlem / Kayıt Durumu *
                </label>
                <select
                  value={newPayStatus}
                  onChange={(e) => setNewPayStatus(e.target.value as any)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-bold focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="pending">
                    🔴 Borç Kaydı (Ödeme Bekliyor - Üye Borçlandırılacak)
                  </option>
                  <option value="paid">
                    🟢 Peşin Ödeme Yapıldı (Tahsil Edildi)
                  </option>
                  <option value="overdue">
                    🚨 Gecikmiş Borç Kaydı (Vadesi Geçmiş)
                  </option>
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">
                  Üye Seçin *
                </label>
                <select
                  required
                  value={newPayData.memberId}
                  onChange={(e) => {
                    const memberId = e.target.value;
                    const selectedMember = scopedMembers.find(
                      (m) => m.id === memberId,
                    );
                    let instructorId = newPayData.instructorId;
                    if (selectedMember && selectedMember.instructorId) {
                      instructorId = selectedMember.instructorId;
                      const ins =
                        scopedInstructors.find(
                          (i) => i.id === selectedMember.instructorId,
                        ) ||
                        data.instructors.find(
                          (i) => i.id === selectedMember.instructorId,
                        );
                      if (ins) {
                        setCommissionType(ins.commissionType || "percent");
                        setCommissionValue(ins.commissionRate ?? 15);
                      }
                    }
                    setNewPayData({ ...newPayData, memberId, instructorId });
                  }}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">-- Üye Seçiniz --</option>
                  {scopedMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} ({m.branchType})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className={newPayStatus === "paid" ? "" : "col-span-2"}>
                  <label className="block font-semibold mb-1 text-slate-300">
                    Toplam Tutar (TL)
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="Örn: 4500"
                    value={
                      newPayData.totalAmount === undefined ||
                      newPayData.totalAmount === ""
                        ? ""
                        : newPayData.totalAmount
                    }
                    onChange={(e) => {
                      const newTotal =
                        e.target.value === "" ? "" : Number(e.target.value);
                      const numTotal = Number(newTotal) || 0;
                      const numVal = Number(newPayCardCommissionValue) || 0;
                      const calcTL =
                        newPayCardCommissionType === "percent"
                          ? numTotal > 0 && numVal > 0
                            ? Math.round(((numTotal * numVal) / 100) * 100) /
                              100
                            : 0
                          : numVal > 0
                            ? numVal
                            : 0;
                      setNewPayData((prev) => ({
                        ...prev,
                        totalAmount: newTotal as any,
                        taxOrCardFee:
                          (prev.paymentMethod || "Kredi Kartı") === "Kredi Kartı" && newPayStatus === "paid"
                            ? calcTL
                            : 0,
                      }));
                    }}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-bold"
                  />
                </div>

                {newPayStatus === "paid" && (
                  <div>
                    <label className="block font-semibold mb-1 text-slate-300">
                      Ödeme Yöntemi
                    </label>
                    <select
                      value={newPayData.paymentMethod || "Kredi Kartı"}
                      onChange={(e) => {
                        const newMethod = e.target.value as any;
                        const numTotal = Number(newPayData.totalAmount) || 0;
                        const numVal = Number(newPayCardCommissionValue) || 0;
                        const calcTL =
                          newMethod === "Kredi Kartı"
                            ? newPayCardCommissionType === "percent"
                              ? numTotal > 0 && numVal > 0
                                ? Math.round(((numTotal * numVal) / 100) * 100) /
                                  100
                                : 0
                              : numVal > 0
                                ? numVal
                                : 0
                            : 0;
                        setNewPayData((prev) => ({
                          ...prev,
                          paymentMethod: newMethod,
                          taxOrCardFee: calcTL,
                        }));
                      }}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                    >
                      <option value="Kredi Kartı">💳 Kredi Kartı</option>
                      <option value="Nakit">💵 Nakit</option>
                      <option value="Havale/EFT">🏦 Havale/EFT</option>
                    </select>
                  </div>
                )}

                {/* Kredi Kartı Seçildiğinde Açılan Dinamik Vergi / POS Kesintisi Kutusu (Yalnızca Peşin Tahsilatta) */}
                {newPayStatus === "paid" &&
                  (newPayData.paymentMethod || "Kredi Kartı") ===
                    "Kredi Kartı" && (
                    <div className="col-span-2">
                      <CardCommissionSelector
                        baseAmount={Number(newPayData.totalAmount) || 0}
                        commissionType={newPayCardCommissionType}
                        commissionValue={newPayCardCommissionValue}
                        onChangeType={(type) => {
                          setNewPayCardCommissionType(type);
                          const total = Number(newPayData.totalAmount) || 0;
                          const val = Number(newPayCardCommissionValue) || 0;
                          const calcTL =
                            type === "percent"
                              ? total > 0 && val > 0
                                ? Math.round(((total * val) / 100) * 100) / 100
                                : 0
                              : val > 0
                                ? val
                                : 0;
                          setNewPayData((prev) => ({
                            ...prev,
                            taxOrCardFee: calcTL,
                          }));
                        }}
                        onChangeValue={(val) => {
                          setNewPayCardCommissionValue(val);
                          const total = Number(newPayData.totalAmount) || 0;
                          const numVal = Number(val) || 0;
                          const calcTL =
                            newPayCardCommissionType === "percent"
                              ? total > 0 && numVal > 0
                                ? Math.round(((total * numVal) / 100) * 100) /
                                  100
                                : 0
                              : numVal > 0
                                ? numVal
                                : 0;
                          setNewPayData((prev) => ({
                            ...prev,
                            taxOrCardFee: calcTL,
                          }));
                        }}
                      />
                    </div>
                  )}

                {/* Üyenin Mevcut Açık Borcu Varsa Bilgilendirme ve Düşme Seçimi */}
                {newPayStatus === "paid" &&
                  newPayData.memberId &&
                  (() => {
                    const openDebt = data.payments
                      .filter((p) => p.memberId === newPayData.memberId)
                      .reduce(
                        (sum, p) =>
                          sum +
                          (p.history || [])
                            .filter((h) => h.status !== "paid")
                            .reduce((s, h) => s + h.amount, 0),
                        0,
                      );

                    if (openDebt <= 0) return null;

                    return (
                      <div className="col-span-2 bg-sky-950/40 border border-sky-500/40 rounded-xl p-3 space-y-2 animate-in fade-in duration-200">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sky-300 text-xs flex items-center gap-1">
                            <span>⚡</span> Üyenin Açık Borçları Mevcut
                          </span>
                          <span className="bg-sky-500/20 text-sky-300 px-2 py-0.5 rounded-full font-black text-[11px] border border-sky-500/30">
                            Toplam Açık Borç: {openDebt.toLocaleString("tr-TR")}{" "}
                            ₺
                          </span>
                        </div>
                        <div className="space-y-1.5 pt-1">
                          <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                            <input
                              type="radio"
                              name="deductOption"
                              checked={newPayDeductFromDebt}
                              onChange={() => setNewPayDeductFromDebt(true)}
                              className="text-emerald-500 focus:ring-emerald-500"
                            />
                            <span className="font-bold text-emerald-400 text-xs">
                              Mevcut Açık Borçlardan Düş (Kısmi / Taksit
                              Tahsilatı)
                            </span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer text-slate-400">
                            <input
                              type="radio"
                              name="deductOption"
                              checked={!newPayDeductFromDebt}
                              onChange={() => setNewPayDeductFromDebt(false)}
                              className="text-emerald-500 focus:ring-emerald-500"
                            />
                            <span className="text-xs">
                              Yeni Bağımsız Paket / Hizmet Satışı Olarak Ekle
                            </span>
                          </label>
                        </div>
                        <p className="text-[10px] text-slate-400">
                          {newPayDeductFromDebt
                            ? `💡 Girilen tutar (${(Number(newPayData.totalAmount) || 0).toLocaleString()} ₺), üyenin en yakın vadedeki ödenmemiş taksitlerinden sırasıyla düşülecektir. Kalan tutar olursa yeni açık taksit olarak güncellenecektir.`
                            : "💡 Bu işlem üyenin eski borçlarını etkilemez, yeni bir peşin satış kaydı oluşturur."}
                        </p>
                      </div>
                    );
                  })()}

                {newPayStatus !== "paid" && (
                  <>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block font-semibold mb-1 text-slate-300">
                        Sorumlu Eğitmen
                      </label>
                      <select
                        value={
                          newPayData.instructorId ||
                          scopedInstructors[0]?.id ||
                          "ins-1"
                        }
                        onChange={(e) => {
                          const insId = e.target.value;
                          const ins = data.instructors.find(
                            (i) => i.id === insId,
                          );
                          if (ins) {
                            setCommissionType(ins.commissionType || "percent");
                            setCommissionValue(ins.commissionRate ?? 15);
                          }
                          setNewPayData({ ...newPayData, instructorId: insId });
                        }}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-semibold"
                      >
                        {scopedInstructors.map((ins) => (
                          <option key={ins.id} value={ins.id}>
                            {ins.fullName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold mb-1 text-slate-300">
                        Taksit Sayısı
                      </label>
                      <select
                        value={newPayData.totalInstallments || 1}
                        onChange={(e) =>
                          setNewPayData({
                            ...newPayData,
                            totalInstallments: Number(e.target.value),
                          })
                        }
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                      >
                        <option value={1}>Tek Çekim / Peşin (1 Taksit)</option>
                        <option value={2}>2 Taksit</option>
                        <option value={3}>3 Taksit</option>
                        <option value={6}>6 Taksit</option>
                      </select>
                    </div>

                    <div className="col-span-2 sm:col-span-1">
                      <div className="flex items-center justify-between mb-1">
                        <label className="block font-semibold text-slate-300">
                          Eğitmen Komisyonu
                        </label>

                        {/* Toggle Button Group: % Yüzde | ₺ Sabit */}
                        <div className="flex items-center gap-0.5 bg-slate-950 p-0.5 rounded-lg border border-slate-700">
                          <button
                            type="button"
                            onClick={() => {
                              if (commissionType === "fixed") {
                                const total =
                                  Number(newPayData.totalAmount) || 0;
                                const pct =
                                  total > 0
                                    ? Math.round(
                                        (commissionValue / total) * 100,
                                      )
                                    : 15;
                                setCommissionValue(pct);
                              }
                              setCommissionType("percent");
                            }}
                            className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition ${
                              commissionType === "percent"
                                ? "bg-emerald-500 text-slate-950 shadow"
                                : "text-slate-400 hover:text-slate-200"
                            }`}
                          >
                            % Yüzde
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (commissionType === "percent") {
                                const total =
                                  Number(newPayData.totalAmount) || 0;
                                const fixedAmt = Math.round(
                                  total * (commissionValue / 100),
                                );
                                setCommissionValue(fixedAmt);
                              }
                              setCommissionType("fixed");
                            }}
                            className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition ${
                              commissionType === "fixed"
                                ? "bg-emerald-500 text-slate-950 shadow"
                                : "text-slate-400 hover:text-slate-200"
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
                          value={commissionValue}
                          onChange={(e) =>
                            setCommissionValue(Number(e.target.value))
                          }
                          className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-bold pr-10 focus:ring-2 focus:ring-emerald-500"
                          placeholder={
                            commissionType === "percent"
                              ? "Oran (%)"
                              : "Tutar (TL)"
                          }
                        />
                        <span className="absolute right-3 top-2.5 text-slate-400 font-bold text-xs pointer-events-none">
                          {commissionType === "percent" ? "%" : "₺"}
                        </span>
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">
                    {newPayStatus === "paid"
                      ? "Tahsilat Tarihi"
                      : "İlk Vade Tarihi"}
                  </label>
                  <input
                    type="date"
                    value={
                      newPayData.dueDate ||
                      new Date().toISOString().substring(0, 10)
                    }
                    onChange={(e) =>
                      setNewPayData({ ...newPayData, dueDate: e.target.value })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                  />
                </div>
              </div>

              {/* Live Calculation Summary ONLY FOR BORÇ KAYDI */}
              {newPayStatus !== "paid" && (
                <div className="bg-slate-800/80 border border-slate-700/80 p-3 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-400">Hoca Hakedişi: </span>
                    <strong className="text-amber-400 font-bold">
                      {previewInstructorComm.toLocaleString()} ₺
                    </strong>
                    <span className="text-[10px] text-slate-400 font-normal ml-1">
                      (%{previewCommPct.toFixed(1)})
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Net Salon Hissesi: </span>
                    <strong className="text-emerald-400 font-bold">
                      {previewNetGymRev.toLocaleString()} ₺
                    </strong>
                  </div>
                </div>
              )}

              <div className="shrink-0 flex items-center justify-end gap-2 pt-3 border-t border-slate-800 bg-slate-900 sticky bottom-0 z-10">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-semibold"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl shadow-lg shadow-emerald-500/20"
                >
                  {newPayStatus === "paid"
                    ? "Tahsilatı Kaydet"
                    : "Borçlandırmayı Kaydet"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Payment Modal */}
      {isEditModalOpen && editingPayment && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md p-2 sm:p-4 flex items-start sm:items-center justify-center">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative my-2 sm:my-8 max-h-[92vh] flex flex-col">
            <button
              onClick={() => {
                setIsEditModalOpen(false);
                setEditingPayment(null);
              }}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800 z-10"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="shrink-0 pr-8 mb-4">
              <h3 className="text-xl font-bold mb-1 text-white">
                Ödeme Kaydını Düzenle
              </h3>
              <p className="text-xs text-slate-400">
                <strong className="text-emerald-400">
                  {editingPayment.memberName}
                </strong>{" "}
                üyesine ait ödeme bilgilerini güncelleyin.
              </p>
            </div>

            <form
              onSubmit={handleRequestSaveEdit}
              className="space-y-4 text-xs overflow-y-auto pr-1 flex-1"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">
                    Toplam Tutar (TL)
                  </label>
                  <input
                    type="number"
                    required
                    value={editPayData.totalAmount || 0}
                    onChange={(e) =>
                      setEditPayData({
                        ...editPayData,
                        totalAmount: Number(e.target.value),
                      })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-bold focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">
                    Taksit Sayısı
                  </label>
                  <select
                    value={editPayData.totalInstallments || 1}
                    onChange={(e) =>
                      setEditPayData({
                        ...editPayData,
                        totalInstallments: Number(e.target.value),
                      })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                  >
                    <option value={1}>Tek Çekim / Peşin (1 Taksit)</option>
                    <option value={2}>2 Taksit</option>
                    <option value={3}>3 Taksit</option>
                    <option value={6}>6 Taksit</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">
                    Ödeme Yöntemi
                  </label>
                  <select
                    value={editPayData.paymentMethod || "Kredi Kartı"}
                    onChange={(e) =>
                      setEditPayData({
                        ...editPayData,
                        paymentMethod: e.target.value as any,
                      })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                  >
                    <option value="Kredi Kartı">💳 Kredi Kartı</option>
                    <option value="Nakit">💵 Nakit</option>
                    <option value="Havale/EFT">🏦 Havale/EFT</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">
                    Ödeme Durumu
                  </label>
                  <select
                    value={editPayData.status || "paid"}
                    onChange={(e) =>
                      setEditPayData({
                        ...editPayData,
                        status: e.target.value as any,
                      })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-semibold"
                  >
                    <option value="paid">✅ Ödendi</option>
                    <option value="pending">⏳ Bekliyor</option>
                    <option value="overdue">🚨 Gecikmede</option>
                  </select>
                </div>

                {/* Kredi Kartı Seçildiğinde Açılan Dinamik Vergi / POS Kesintisi Kutusu */}
                {(editPayData.paymentMethod || editingPayment.paymentMethod) ===
                  "Kredi Kartı" && (
                  <div className="col-span-2 bg-slate-950/70 border border-amber-500/40 rounded-xl p-3 space-y-1 animate-in fade-in duration-200">
                    <label className="block font-bold text-amber-400 flex items-center justify-between text-xs">
                      <span>
                        💳 Kart Ek Vergi / POS Komisyon Kesintisi (TL)
                      </span>
                      {Number(editPayData.taxOrCardFee || 0) > 0 && (
                        <span className="text-emerald-400 font-bold">
                          Net Tutar:{" "}
                          {Math.max(
                            0,
                            Number(
                              editPayData.totalAmount ||
                                editingPayment.totalAmount,
                            ) - Number(editPayData.taxOrCardFee || 0),
                          ).toLocaleString("tr-TR")}{" "}
                          ₺
                        </span>
                      )}
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder="Örn: 250 (Toplam ücretten düşülecek vergi/komisyon)"
                      value={
                        editPayData.taxOrCardFee === undefined ||
                        editPayData.taxOrCardFee === ""
                          ? ""
                          : editPayData.taxOrCardFee
                      }
                      onChange={(e) =>
                        setEditPayData({
                          ...editPayData,
                          taxOrCardFee:
                            e.target.value === "" ? "" : Number(e.target.value),
                        })
                      }
                      className="w-full bg-slate-900 border border-amber-500/50 rounded-lg p-2 text-amber-300 font-bold placeholder:text-slate-500 placeholder:font-normal focus:ring-2 focus:ring-amber-500 text-xs"
                    />
                    <p className="text-[10px] text-slate-400">
                      💡 Toplam tahsil edilen ücretten bu vergi düşülür; kulübün
                      net kazancı ve eğitmen hakedişi net tutar üzerinden
                      hesaplanır.
                    </p>
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-300">
                    Eğitmen Komisyonu
                  </label>
                  <div className="flex items-center gap-0.5 bg-slate-950 p-0.5 rounded-lg border border-slate-700">
                    <button
                      type="button"
                      onClick={() => setEditCommType("percent")}
                      className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition ${
                        editCommType === "percent"
                          ? "bg-emerald-500 text-slate-950 shadow"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      % Yüzde
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditCommType("fixed")}
                      className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition ${
                        editCommType === "fixed"
                          ? "bg-emerald-500 text-slate-950 shadow"
                          : "text-slate-400 hover:text-slate-200"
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
                    value={editCommVal}
                    onChange={(e) => setEditCommVal(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-bold pr-10 focus:ring-2 focus:ring-emerald-500"
                    placeholder={
                      editCommType === "percent" ? "Oran (%)" : "Tutar (TL)"
                    }
                  />
                  <span className="absolute right-3 top-2.5 text-slate-400 font-bold text-xs pointer-events-none">
                    {editCommType === "percent" ? "%" : "₺"}
                  </span>
                </div>
              </div>

              {/* Live Calculation Summary */}
              <div className="bg-slate-800/80 border border-slate-700/80 p-3 rounded-xl flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-400">Hoca Hakedişi: </span>
                  <strong className="text-amber-400 font-bold">
                    {editPreviewInstructorComm.toLocaleString()} ₺
                  </strong>
                  <span className="text-[10px] text-slate-400 font-normal ml-1">
                    (%{editPreviewCommPct.toFixed(1)})
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Net Salon Hissesi: </span>
                  <strong className="text-emerald-400 font-bold">
                    {editPreviewNetGymRev.toLocaleString()} ₺
                  </strong>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">
                  İlk Vade Tarihi
                </label>
                <input
                  type="date"
                  value={editPayData.dueDate || "2026-08-15"}
                  onChange={(e) =>
                    setEditPayData({ ...editPayData, dueDate: e.target.value })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">
                  Notlar
                </label>
                <textarea
                  value={editPayData.notes || ""}
                  onChange={(e) =>
                    setEditPayData({ ...editPayData, notes: e.target.value })
                  }
                  rows={2}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                  placeholder="Ödeme ile ilgili ek not..."
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setEditingPayment(null);
                  }}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-semibold"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold rounded-xl shadow-lg shadow-sky-500/20"
                >
                  Güncelle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Single Installment Edit Modal */}
      {isEditInstallmentModalOpen && editingInstallment && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md p-3 sm:p-4 flex items-start sm:items-center justify-center">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => {
                setIsEditInstallmentModalOpen(false);
                setEditingInstallment(null);
              }}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold mb-1 text-white flex items-center gap-2">
              <Edit2 className="w-5 h-5 text-sky-400" />
              <span>
                {editingInstallment.installment.installmentNo}. Taksit
                Bilgilerini Düzenle
              </span>
            </h3>
            <p className="text-xs text-slate-400 mb-5">
              Taksit tutarını, vade tarihini ve ödeme durumunu güncelleyin.
            </p>

            <form
              onSubmit={handleRequestSaveEditInstallment}
              className="space-y-4 text-xs"
            >
              <div>
                <label className="block font-semibold mb-1 text-slate-300">
                  Taksit Tutarı (TL)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={editInstallmentData.amount || 0}
                  onChange={(e) =>
                    setEditInstallmentData({
                      ...editInstallmentData,
                      amount: Number(e.target.value),
                    })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-bold text-sm focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">
                  Vade Tarihi
                </label>
                <input
                  type="date"
                  required
                  value={editInstallmentData.dueDate || ""}
                  onChange={(e) =>
                    setEditInstallmentData({
                      ...editInstallmentData,
                      dueDate: e.target.value,
                    })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-semibold focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">
                  Ödeme Durumu
                </label>
                <select
                  value={editInstallmentData.status}
                  onChange={(e) =>
                    setEditInstallmentData({
                      ...editInstallmentData,
                      status: e.target.value as any,
                    })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-semibold focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="paid">✅ Ödendi</option>
                  <option value="pending">⏳ Ödeme Bekliyor</option>
                  <option value="overdue">🚨 Gecikmede</option>
                </select>
              </div>

              {editInstallmentData.status === "paid" && (
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">
                    Ödeme Yapıldığı Tarih
                  </label>
                  <input
                    type="date"
                    required
                    value={
                      editInstallmentData.paidDate ||
                      new Date().toISOString().substring(0, 10)
                    }
                    onChange={(e) =>
                      setEditInstallmentData({
                        ...editInstallmentData,
                        paidDate: e.target.value,
                      })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-semibold focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditInstallmentModalOpen(false);
                    setEditingInstallment(null);
                  }}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-semibold hover:bg-slate-700 transition"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold rounded-xl shadow-lg shadow-sky-500/20 transition"
                >
                  Güncelle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Expense Add / Edit Modal */}
      {(isExpenseModalOpen || isEditExpenseModalOpen) && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md p-2 sm:p-4 flex items-start sm:items-center justify-center">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative my-2 sm:my-8 max-h-[92vh] flex flex-col">
            <button
              onClick={() => {
                setIsExpenseModalOpen(false);
                setIsEditExpenseModalOpen(false);
                setEditingExpense(null);
              }}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800 z-10"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="shrink-0 pr-8 mb-4">
              <h3 className="text-xl font-bold mb-1 text-white">
                {editingExpense
                  ? "Gider Kaydını Düzenle"
                  : "Yeni Operasyonel Gider Kaydı"}
              </h3>
              <p className="text-xs text-slate-400">
                Şube bazlı operasyonel masraflar, faturalar, kira ve bakım
                harcamalarını kaydedin.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                if (editingExpense) {
                  handleSaveEditExpense(e);
                } else {
                  handleCreateExpense(e);
                }
              }}
              className="space-y-4 text-xs overflow-y-auto pr-1 flex-1"
            >
              <div>
                <label className="block font-semibold mb-1 text-slate-300">
                  Gider Başlığı *
                </label>
                <input
                  type="text"
                  required
                  placeholder="ör. Elektrik Faturası - Ağustos 2026"
                  value={
                    editingExpense
                      ? editExpenseData.title || ""
                      : newExpenseData.title
                  }
                  onChange={(e) =>
                    editingExpense
                      ? setEditExpenseData({
                          ...editExpenseData,
                          title: e.target.value,
                        })
                      : setNewExpenseData({
                          ...newExpenseData,
                          title: e.target.value,
                        })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">
                    Harcama Şubesi *
                  </label>
                  <select
                    value={
                      editingExpense
                        ? editExpenseData.branchId || data.branches[0]?.id || ""
                        : newExpenseData.branchId
                    }
                    onChange={(e) =>
                      editingExpense
                        ? setEditExpenseData({
                            ...editExpenseData,
                            branchId: e.target.value,
                          })
                        : setNewExpenseData({
                            ...newExpenseData,
                            branchId: e.target.value,
                          })
                    }
                    disabled={effectiveBranchId !== "all"}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500 disabled:opacity-60"
                  >
                    {data.branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">
                    Gider Kategorisi *
                  </label>
                  <select
                    value={
                      editingExpense
                        ? editExpenseData.category || "Diğer"
                        : newExpenseData.category
                    }
                    onChange={(e) =>
                      editingExpense
                        ? setEditExpenseData({
                            ...editExpenseData,
                            category: e.target.value as ExpenseCategory,
                          })
                        : setNewExpenseData({
                            ...newExpenseData,
                            category: e.target.value as ExpenseCategory,
                          })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">
                    Tutar (₺) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    value={
                      editingExpense
                        ? editExpenseData.amount || ""
                        : newExpenseData.amount || ""
                    }
                    onChange={(e) =>
                      editingExpense
                        ? setEditExpenseData({
                            ...editExpenseData,
                            amount: Number(e.target.value),
                          })
                        : setNewExpenseData({
                            ...newExpenseData,
                            amount: Number(e.target.value),
                          })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">
                    Harcama Tarihi *
                  </label>
                  <input
                    type="date"
                    required
                    value={
                      editingExpense
                        ? editExpenseData.date || ""
                        : newExpenseData.date
                    }
                    onChange={(e) =>
                      editingExpense
                        ? setEditExpenseData({
                            ...editExpenseData,
                            date: e.target.value,
                          })
                        : setNewExpenseData({
                            ...newExpenseData,
                            date: e.target.value,
                          })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">
                    Ödeme Yöntemi
                  </label>
                  <select
                    value={
                      editingExpense
                        ? editExpenseData.paymentMethod || "Kredi Kartı"
                        : newExpenseData.paymentMethod
                    }
                    onChange={(e) =>
                      editingExpense
                        ? setEditExpenseData({
                            ...editExpenseData,
                            paymentMethod: e.target.value as any,
                          })
                        : setNewExpenseData({
                            ...newExpenseData,
                            paymentMethod: e.target.value as any,
                          })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  >
                    <option value="Banka Transferi / EFT">
                      Banka Transferi / EFT
                    </option>
                    <option value="Kredi Kartı">Kredi Kartı</option>
                    <option value="Kasa / Nakit">Kasa / Nakit</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">
                    Fiş / Fatura No
                  </label>
                  <input
                    type="text"
                    placeholder="ör. FTR-2026-9921"
                    value={
                      editingExpense
                        ? editExpenseData.receiptNo || ""
                        : newExpenseData.receiptNo
                    }
                    onChange={(e) =>
                      editingExpense
                        ? setEditExpenseData({
                            ...editExpenseData,
                            receiptNo: e.target.value,
                          })
                        : setNewExpenseData({
                            ...newExpenseData,
                            receiptNo: e.target.value,
                          })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-300">
                  Acıklama / Notlar
                </label>
                <textarea
                  rows={2}
                  placeholder="Gider ile ilgili ek detaylar..."
                  value={
                    editingExpense
                      ? editExpenseData.notes || ""
                      : newExpenseData.notes
                  }
                  onChange={(e) =>
                    editingExpense
                      ? setEditExpenseData({
                          ...editExpenseData,
                          notes: e.target.value,
                        })
                      : setNewExpenseData({
                          ...newExpenseData,
                          notes: e.target.value,
                        })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsExpenseModalOpen(false);
                    setIsEditExpenseModalOpen(false);
                    setEditingExpense(null);
                  }}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-semibold hover:bg-slate-700 transition"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-rose-500 hover:bg-rose-400 text-white font-bold rounded-xl shadow-lg shadow-rose-500/20 transition"
                >
                  {editingExpense ? "Gideri Güncelle" : "Gideri Kaydet"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Üye Borç & Ödeme Geçmişi Modal Penceresi (Member Payment & Debt History Modal) */}
      {historyModalMember && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md p-2 sm:p-4 flex items-start sm:items-center justify-center">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-4xl w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative my-2 sm:my-6 max-h-[92vh] flex flex-col animate-in fade-in zoom-in duration-150">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-4 mb-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center overflow-hidden shrink-0">
                  {historyModalMember.photoUrl ? (
                    <img
                      src={historyModalMember.photoUrl}
                      alt={historyModalMember.fullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-6 h-6 text-emerald-400" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-black text-white">
                      {historyModalMember.fullName}
                    </h3>
                    <span className="text-[10px] bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold px-2 py-0.5 rounded-full">
                      {historyModalMember.branchType}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                        historyModalMember.membershipStatus === "active"
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                          : historyModalMember.membershipStatus === "frozen"
                            ? "bg-sky-500/20 text-sky-300 border-sky-500/30"
                            : "bg-rose-500/20 text-rose-300 border-rose-500/30"
                      }`}
                    >
                      {historyModalMember.membershipStatus === "active"
                        ? "Aktif Üye"
                        : historyModalMember.membershipStatus === "frozen"
                          ? "Donduruldu"
                          : "Süresi Doldu"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Tel: {historyModalMember.phone || "Girilmedi"} | TC:{" "}
                    {historyModalMember.tcNo || "-"} | Katılım:{" "}
                    {historyModalMember.joinDate}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setHistoryModalMember(null)}
                className="p-2 text-slate-400 hover:text-slate-100 rounded-xl hover:bg-slate-800 transition"
                title="Pencereyi Kapat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Financial Summary & Calculations */}
            {(() => {
              const memberPayments = data.payments.filter(
                (p) => p.memberId === historyModalMember.id,
              );
              const totalCreatedDebt = memberPayments.reduce(
                (sum, p) => sum + p.totalAmount,
                0,
              );

              let totalPaid = 0;
              let overdueSum = 0;
              let overdueCount = 0;

              memberPayments.forEach((p) => {
                if (p.history && p.history.length > 0) {
                  p.history.forEach((h) => {
                    if (h.status === "paid") totalPaid += h.amount;
                    if (h.status === "overdue") {
                      overdueSum += h.amount;
                      overdueCount++;
                    }
                  });
                } else if (p.status === "paid") {
                  totalPaid += p.totalAmount;
                } else if (p.status === "overdue") {
                  overdueSum += p.totalAmount;
                  overdueCount++;
                }
              });

              const remainingDebt = Math.max(0, totalCreatedDebt - totalPaid);
              const completionPercentage =
                totalCreatedDebt > 0
                  ? Math.min(
                      100,
                      Math.round((totalPaid / totalCreatedDebt) * 100),
                    )
                  : 100;

              // Filter history inside modal
              const filteredMemberPayments = memberPayments.filter((p) => {
                if (historyStatusFilter === "all") return true;
                if (historyStatusFilter === "paid")
                  return (
                    p.status === "paid" ||
                    p.paidInstallments === p.totalInstallments
                  );
                if (historyStatusFilter === "pending")
                  return p.status === "pending";
                if (historyStatusFilter === "overdue")
                  return p.status === "overdue";
                return true;
              });

              return (
                <div className="space-y-4 overflow-y-auto pr-1 sm:pr-2 flex-1">
                  {/* Stats Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="bg-slate-800/90 border border-slate-700/80 p-3 rounded-xl">
                      <span className="text-[11px] text-slate-400 font-semibold block">
                        Toplam Borçlandırma
                      </span>
                      <strong className="text-base sm:text-lg font-black text-white block mt-0.5">
                        {totalCreatedDebt.toLocaleString("tr-TR")} ₺
                      </strong>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        {memberPayments.length} Kayıtlı Paket
                      </span>
                    </div>

                    <div className="bg-emerald-950/30 border border-emerald-800/60 p-3 rounded-xl">
                      <span className="text-[11px] text-emerald-300 font-semibold block">
                        Tahsil Edilen Tutar
                      </span>
                      <strong className="text-base sm:text-lg font-black text-emerald-400 block mt-0.5">
                        +{totalPaid.toLocaleString("tr-TR")} ₺
                      </strong>
                      <span className="text-[10px] text-emerald-300/80 block mt-0.5">
                        Tamamlanan Ödemeler
                      </span>
                    </div>

                    <div
                      className={`p-3 rounded-xl border ${remainingDebt > 0 ? "bg-amber-950/30 border-amber-800/60" : "bg-slate-800/50 border-slate-700"}`}
                    >
                      <span className="text-[11px] text-amber-300 font-semibold block">
                        Güncel Kalan Borç
                      </span>
                      <strong
                        className={`text-base sm:text-lg font-black mt-0.5 block ${remainingDebt > 0 ? "text-amber-400" : "text-slate-400"}`}
                      >
                        {remainingDebt > 0
                          ? `${remainingDebt.toLocaleString("tr-TR")} ₺`
                          : "Borcu Yok ✅"}
                      </strong>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        {remainingDebt > 0
                          ? "Ödeme Bekleyen Bakiye"
                          : "Tüm Tahsilat Tamam"}
                      </span>
                    </div>

                    <div
                      className={`p-3 rounded-xl border ${overdueSum > 0 ? "bg-rose-950/40 border-rose-800/60" : "bg-slate-800/50 border-slate-700"}`}
                    >
                      <span className="text-[11px] text-rose-300 font-semibold block">
                        Gecikmiş Taksitler
                      </span>
                      <strong
                        className={`text-base sm:text-lg font-black mt-0.5 block ${overdueSum > 0 ? "text-rose-400" : "text-slate-400"}`}
                      >
                        {overdueSum > 0
                          ? `${overdueSum.toLocaleString("tr-TR")} ₺`
                          : "Gecikme Yok"}
                      </strong>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        {overdueCount > 0
                          ? `${overdueCount} Taksit Vadesi Geçti`
                          : "Geciken Borç Yok"}
                      </span>
                    </div>
                  </div>

                  {/* Payment Progress Bar */}
                  <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-300">
                        Ödeme Tamamlanma Oranı
                      </span>
                      <span className="font-black text-emerald-400">
                        %{completionPercentage}
                      </span>
                    </div>
                    <div className="w-full bg-slate-700 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-emerald-500 h-full transition-all duration-300 rounded-full"
                        style={{ width: `${completionPercentage}%` }}
                      />
                    </div>
                  </div>

                  {/* Actions & Filters Header - Redesigned to eliminate horizontal scrolling */}
                  <div className="bg-slate-800/90 p-3 rounded-xl border border-slate-700/80 space-y-3">
                    {/* Top Row: Action Buttons */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/60 pb-2.5">
                      <div className="flex items-center gap-1.5">
                        <Receipt className="w-4 h-4 text-emerald-400" />
                        <span className="text-xs font-bold text-slate-200">
                          Ödeme Kayıtları ({filteredMemberPayments.length})
                        </span>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() =>
                            exportMemberStatementToPdf(
                              historyModalMember,
                              memberPayments,
                            )
                          }
                          className="px-3 py-1.5 bg-slate-700/80 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                          title="Üye Ödeme ve Borç Ekstresini PDF İndir"
                        >
                          <Download className="w-3.5 h-3.5 text-sky-400" />
                          <span>PDF Ekstre</span>
                        </button>

                        {historyModalMember.phone && (
                          <button
                            type="button"
                            onClick={() => {
                              const cleanPhone =
                                historyModalMember.phone.replace(/[^0-9]/g, "");
                              const gymName =
                                data.settings.gymName || "BK Judo Academy";
                              const msg = `Sayın ${historyModalMember.fullName}, ${gymName} kulübümüzdeki toplam borçlandırmanız ${totalCreatedDebt.toLocaleString("tr-TR")} TL, toplam ödenen tutar ${totalPaid.toLocaleString("tr-TR")} TL, güncel kalan bakiyeniz ise ${remainingDebt.toLocaleString("tr-TR")} TL'dir. Detaylı bilgi için salondaki resepsiyonumuzla iletişime geçebilirsiniz. İyi günler dileriz!`;
                              window.open(
                                `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`,
                                "_blank",
                              );
                              showToast(
                                `💬 ${historyModalMember.fullName} üyesine WhatsApp hesap ekstresi yönlendirildi.`,
                              );
                            }}
                            className="px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/40 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                            title="WhatsApp İle Hesap Ekstresi Gönder"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>WhatsApp Ekstre</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setIsAddingDebtInModal(!isAddingDebtInModal)
                          }
                          className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs rounded-lg flex items-center gap-1.5 transition shadow cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>
                            {isAddingDebtInModal
                              ? "Formu Kapat"
                              : "Yeni Ödeme / Borç Ekle"}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Bottom Row: Status Filter Segmented Tabs */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setHistoryStatusFilter("all")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                          historyStatusFilter === "all"
                            ? "bg-emerald-500 text-slate-950 shadow-md"
                            : "bg-slate-700/60 text-slate-300 hover:bg-slate-700"
                        }`}
                      >
                        Tüm Kayıtlar ({memberPayments.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setHistoryStatusFilter("paid")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                          historyStatusFilter === "paid"
                            ? "bg-emerald-500 text-slate-950 shadow-md"
                            : "bg-slate-700/60 text-slate-300 hover:bg-slate-700"
                        }`}
                      >
                        ✅ Ödenenler
                      </button>
                      <button
                        type="button"
                        onClick={() => setHistoryStatusFilter("pending")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                          historyStatusFilter === "pending"
                            ? "bg-amber-500 text-slate-950 shadow-md"
                            : "bg-slate-700/60 text-slate-300 hover:bg-slate-700"
                        }`}
                      >
                        ⏳ Bekleyenler
                      </button>
                      <button
                        type="button"
                        onClick={() => setHistoryStatusFilter("overdue")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                          historyStatusFilter === "overdue"
                            ? "bg-rose-500 text-white shadow-md"
                            : "bg-slate-700/60 text-slate-300 hover:bg-slate-700"
                        }`}
                      >
                        🚨 Gecikenler
                      </button>
                    </div>
                  </div>

                  {/* Inline Creation Form inside Modal */}
                  {isAddingDebtInModal && (
                    <form
                      onSubmit={handleCreateMemberDebtInModal}
                      className="bg-slate-950 border border-emerald-500/40 p-4 rounded-xl space-y-3 text-xs animate-in fade-in duration-200"
                    >
                      <h4 className="font-bold text-emerald-400 flex items-center gap-1.5 text-sm">
                        <CreditCard className="w-4 h-4" />
                        <span>
                          {historyModalMember.fullName} İçin Yeni Borçlandırma /
                          Ödeme Ekle
                        </span>
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">
                            Durum / Kayıt Türü
                          </label>
                          <select
                            value={modalDebtForm.status}
                            onChange={(e) =>
                              setModalDebtForm({
                                ...modalDebtForm,
                                status: e.target.value as any,
                              })
                            }
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold"
                          >
                            <option value="pending">
                              🔴 Borçlandır (Ödeme Bekliyor)
                            </option>
                            <option value="paid">
                              🟢 Peşin Tahsil Et (Ödendi)
                            </option>
                            <option value="overdue">
                              🚨 Gecikmiş Borç Kaydı
                            </option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">
                            Toplam Tutar (₺)
                          </label>
                          <input
                            type="number"
                            required
                            placeholder="Örn: 4500"
                            value={
                              modalDebtForm.totalAmount === undefined ||
                              modalDebtForm.totalAmount === ""
                                ? ""
                                : modalDebtForm.totalAmount
                            }
                            onChange={(e) => {
                              const newTotal =
                                e.target.value === "" ? "" : Number(e.target.value);
                              const numTotal = Number(newTotal) || 0;
                              const numVal = Number(modalDebtForm.cardCommissionValue) || 0;
                              const calcTL =
                                (modalDebtForm.cardCommissionType || "percent") === "percent"
                                  ? numTotal > 0 && numVal > 0
                                    ? Math.round(((numTotal * numVal) / 100) * 100) / 100
                                    : 0
                                  : numVal > 0
                                    ? numVal
                                    : 0;
                              setModalDebtForm((prev) => ({
                                ...prev,
                                totalAmount: newTotal as any,
                                taxOrCardFee:
                                  prev.paymentMethod === "Kredi Kartı" && prev.status === "paid"
                                    ? calcTL
                                    : 0,
                              }));
                            }}
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold"
                          />
                        </div>

                        {modalDebtForm.status === "paid" && (
                          <div>
                            <label className="block text-slate-300 font-semibold mb-1">
                              Ödeme Yöntemi
                            </label>
                            <select
                              value={modalDebtForm.paymentMethod}
                              onChange={(e) => {
                                const newMethod = e.target.value as any;
                                const numTotal = Number(modalDebtForm.totalAmount) || 0;
                                const numVal = Number(modalDebtForm.cardCommissionValue) || 0;
                                const calcTL =
                                  newMethod === "Kredi Kartı"
                                    ? (modalDebtForm.cardCommissionType || "percent") === "percent"
                                      ? numTotal > 0 && numVal > 0
                                        ? Math.round(((numTotal * numVal) / 100) * 100) / 100
                                        : 0
                                      : numVal > 0
                                        ? numVal
                                        : 0
                                    : 0;
                                setModalDebtForm((prev) => ({
                                  ...prev,
                                  paymentMethod: newMethod,
                                  taxOrCardFee: calcTL,
                                }));
                              }}
                              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100"
                            >
                              <option value="Kredi Kartı">
                                💳 Kredi Kartı
                              </option>
                              <option value="Nakit">💵 Nakit</option>
                              <option value="Havale/EFT">🏦 Havale/EFT</option>
                            </select>
                          </div>
                        )}

                        {/* Kredi Kartı Seçildiğinde Açılan Dinamik Vergi / POS Kesintisi Kutusu (Yalnızca Peşin Tahsilatta) */}
                        {modalDebtForm.status === "paid" &&
                          modalDebtForm.paymentMethod === "Kredi Kartı" && (
                            <div className="col-span-1 md:col-span-2">
                              <CardCommissionSelector
                                baseAmount={Number(modalDebtForm.totalAmount) || 0}
                                commissionType={modalDebtForm.cardCommissionType || "percent"}
                                commissionValue={modalDebtForm.cardCommissionValue ?? 2.5}
                                onChangeType={(type) => {
                                  const total = Number(modalDebtForm.totalAmount) || 0;
                                  const val = Number(modalDebtForm.cardCommissionValue) || 0;
                                  const calcTL =
                                    type === "percent"
                                      ? total > 0 && val > 0
                                        ? Math.round(((total * val) / 100) * 100) / 100
                                        : 0
                                      : val > 0
                                        ? val
                                        : 0;
                                  setModalDebtForm((prev) => ({
                                    ...prev,
                                    cardCommissionType: type,
                                    taxOrCardFee: calcTL,
                                  }));
                                }}
                                onChangeValue={(val) => {
                                  const total = Number(modalDebtForm.totalAmount) || 0;
                                  const numVal = Number(val) || 0;
                                  const calcTL =
                                    (modalDebtForm.cardCommissionType || "percent") === "percent"
                                      ? total > 0 && numVal > 0
                                        ? Math.round(((total * numVal) / 100) * 100) / 100
                                        : 0
                                      : numVal > 0
                                        ? numVal
                                        : 0;
                                  setModalDebtForm((prev) => ({
                                    ...prev,
                                    cardCommissionValue: val,
                                    taxOrCardFee: calcTL,
                                  }));
                                }}
                              />
                            </div>
                          )}

                        {/* Üyenin Mevcut Açık Borcu Varsa Bilgilendirme ve Düşme Seçimi */}
                        {modalDebtForm.status === "paid" &&
                          (() => {
                            const openDebt = data.payments
                              .filter(
                                (p) => p.memberId === historyModalMember.id,
                              )
                              .reduce(
                                (sum, p) =>
                                  sum +
                                  (p.history || [])
                                    .filter((h) => h.status !== "paid")
                                    .reduce((s, h) => s + h.amount, 0),
                                0,
                              );

                            if (openDebt <= 0) return null;

                            return (
                              <div className="col-span-1 sm:col-span-2 md:col-span-3 bg-sky-950/40 border border-sky-500/40 rounded-xl p-3 space-y-2 animate-in fade-in duration-200">
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-sky-300 text-xs flex items-center gap-1">
                                    <span>⚡</span>{" "}
                                    {historyModalMember.fullName} İçin Açık
                                    Borçlar Mevcut
                                  </span>
                                  <span className="bg-sky-500/20 text-sky-300 px-2 py-0.5 rounded-full font-black text-[11px] border border-sky-500/30">
                                    Toplam Açık Borç:{" "}
                                    {openDebt.toLocaleString("tr-TR")} ₺
                                  </span>
                                </div>
                                <div className="space-y-1.5 pt-1">
                                  <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                                    <input
                                      type="radio"
                                      name="modalDeductOption"
                                      checked={
                                        modalDebtForm.deductFromExistingDebt
                                      }
                                      onChange={() =>
                                        setModalDebtForm({
                                          ...modalDebtForm,
                                          deductFromExistingDebt: true,
                                        })
                                      }
                                      className="text-emerald-500 focus:ring-emerald-500"
                                    />
                                    <span className="font-bold text-emerald-400 text-xs">
                                      Mevcut Açık Borçlardan Düş (Kısmi / Taksit
                                      Tahsilatı)
                                    </span>
                                  </label>
                                  <label className="flex items-center gap-2 cursor-pointer text-slate-400">
                                    <input
                                      type="radio"
                                      name="modalDeductOption"
                                      checked={
                                        !modalDebtForm.deductFromExistingDebt
                                      }
                                      onChange={() =>
                                        setModalDebtForm({
                                          ...modalDebtForm,
                                          deductFromExistingDebt: false,
                                        })
                                      }
                                      className="text-emerald-500 focus:ring-emerald-500"
                                    />
                                    <span className="text-xs">
                                      Yeni Bağımsız Paket / Hizmet Satışı Olarak
                                      Ekle
                                    </span>
                                  </label>
                                </div>
                                <p className="text-[10px] text-slate-400">
                                  {modalDebtForm.deductFromExistingDebt
                                    ? `💡 Girilen tutar (${(Number(modalDebtForm.totalAmount) || 0).toLocaleString()} ₺), üyenin en yakın vadedeki ödenmemiş taksitlerinden sırasıyla düşülecektir.`
                                    : "💡 Bu işlem üyenin eski borçlarını etkilemez, yeni bir peşin tahsilat kaydı ekler."}
                                </p>
                              </div>
                            );
                          })()}

                        {modalDebtForm.status !== "paid" && (
                          <>
                            <div>
                              <label className="block text-slate-300 font-semibold mb-1">
                                Taksit Sayısı
                              </label>
                              <select
                                value={modalDebtForm.totalInstallments}
                                onChange={(e) =>
                                  setModalDebtForm({
                                    ...modalDebtForm,
                                    totalInstallments: Number(e.target.value),
                                  })
                                }
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100"
                              >
                                <option value={1}>
                                  Tek Çekim / Peşin (1 Taksit)
                                </option>
                                <option value={2}>2 Taksit</option>
                                <option value={3}>3 Taksit</option>
                                <option value={6}>6 Taksit</option>
                                <option value={12}>12 Taksit</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-slate-300 font-semibold mb-1">
                                Sorumlu Eğitmen
                              </label>
                              <select
                                value={modalDebtForm.instructorId}
                                onChange={(e) => {
                                  const insId = e.target.value;
                                  const ins = data.instructors.find(
                                    (i) => i.id === insId,
                                  );
                                  setModalDebtForm({
                                    ...modalDebtForm,
                                    instructorId: insId,
                                    commissionType:
                                      ins?.commissionType || "percent",
                                    commissionValue: ins?.commissionRate ?? 15,
                                  });
                                }}
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-semibold"
                              >
                                {data.instructors.map((ins) => (
                                  <option key={ins.id} value={ins.id}>
                                    {ins.fullName}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <label className="block text-slate-300 font-semibold">
                                  Eğitmen Komisyonu
                                </label>
                                <div className="flex items-center gap-0.5 bg-slate-900 p-0.5 rounded-md border border-slate-700">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (
                                        modalDebtForm.commissionType === "fixed"
                                      ) {
                                        const total =
                                          Number(modalDebtForm.totalAmount) ||
                                          0;
                                        const pct =
                                          total > 0
                                            ? Math.round(
                                                (modalDebtForm.commissionValue /
                                                  total) *
                                                  100,
                                              )
                                            : 15;
                                        setModalDebtForm({
                                          ...modalDebtForm,
                                          commissionType: "percent",
                                          commissionValue: pct,
                                        });
                                      } else {
                                        setModalDebtForm({
                                          ...modalDebtForm,
                                          commissionType: "percent",
                                        });
                                      }
                                    }}
                                    className={`px-1.5 py-0.5 text-[9px] font-bold rounded transition ${
                                      modalDebtForm.commissionType === "percent"
                                        ? "bg-emerald-500 text-slate-950"
                                        : "text-slate-400 hover:text-slate-200"
                                    }`}
                                  >
                                    % Yüzde
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (
                                        modalDebtForm.commissionType ===
                                        "percent"
                                      ) {
                                        const total =
                                          Number(modalDebtForm.totalAmount) ||
                                          0;
                                        const fixedAmt = Math.round(
                                          total *
                                            (modalDebtForm.commissionValue /
                                              100),
                                        );
                                        setModalDebtForm({
                                          ...modalDebtForm,
                                          commissionType: "fixed",
                                          commissionValue: fixedAmt,
                                        });
                                      } else {
                                        setModalDebtForm({
                                          ...modalDebtForm,
                                          commissionType: "fixed",
                                        });
                                      }
                                    }}
                                    className={`px-1.5 py-0.5 text-[9px] font-bold rounded transition ${
                                      modalDebtForm.commissionType === "fixed"
                                        ? "bg-emerald-500 text-slate-950"
                                        : "text-slate-400 hover:text-slate-200"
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
                                  value={modalDebtForm.commissionValue}
                                  onChange={(e) =>
                                    setModalDebtForm({
                                      ...modalDebtForm,
                                      commissionValue: Number(e.target.value),
                                    })
                                  }
                                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100 font-bold pr-8"
                                  placeholder={
                                    modalDebtForm.commissionType === "percent"
                                      ? "Oran (%)"
                                      : "Tutar (TL)"
                                  }
                                />
                                <span className="absolute right-2.5 top-2 text-slate-400 font-bold text-xs pointer-events-none">
                                  {modalDebtForm.commissionType === "percent"
                                    ? "%"
                                    : "₺"}
                                </span>
                              </div>
                            </div>
                          </>
                        )}

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">
                            {modalDebtForm.status === "paid"
                              ? "Tahsilat Tarihi"
                              : "İlk Vade Tarihi"}
                          </label>
                          <input
                            type="date"
                            value={modalDebtForm.dueDate}
                            onChange={(e) =>
                              setModalDebtForm({
                                ...modalDebtForm,
                                dueDate: e.target.value,
                              })
                            }
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-300 font-semibold mb-1">
                            Açıklama / Not
                          </label>
                          <input
                            type="text"
                            placeholder="Örn: Yıllık üyelik aidatı, Ek ders ücreti..."
                            value={modalDebtForm.notes}
                            onChange={(e) =>
                              setModalDebtForm({
                                ...modalDebtForm,
                                notes: e.target.value,
                              })
                            }
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-slate-100"
                          />
                        </div>
                      </div>

                      {/* Live Calculation Summary ONLY FOR BORÇLANDIRMA */}
                      {modalDebtForm.status !== "paid" && (
                        <div className="bg-slate-900 border border-slate-800 p-2.5 rounded-lg flex items-center justify-between text-xs">
                          <div>
                            <span className="text-slate-400">
                              Hoca Hakedişi:{" "}
                            </span>
                            <strong className="text-amber-400 font-bold">
                              {modalPreviewInstructorComm.toLocaleString(
                                "tr-TR",
                              )}{" "}
                              ₺
                            </strong>
                            <span className="text-[10px] text-slate-400 font-normal ml-1">
                              (%{modalPreviewCommPct.toFixed(1)})
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400">
                              Net Salon Hissesi:{" "}
                            </span>
                            <strong className="text-emerald-400 font-bold">
                              {modalPreviewNetGymRev.toLocaleString("tr-TR")} ₺
                            </strong>
                          </div>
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
                          className="px-5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg shadow font-bold"
                        >
                          {modalDebtForm.status === "paid"
                            ? "Tahsilatı Kaydet"
                            : "Kaydet ve Borçlandır"}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Payment & Installment Breakdown List */}
                  <div className="space-y-3">
                    {filteredMemberPayments.length === 0 ? (
                      <div className="text-center py-8 bg-slate-800/40 border border-slate-800 rounded-xl text-slate-400 text-xs">
                        Bu kriterlere uygun ödeme veya borç kaydı bulunamadı.
                      </div>
                    ) : (
                      filteredMemberPayments.map((p) => {
                        const isAllPaid =
                          p.status === "paid" ||
                          p.paidInstallments === p.totalInstallments;

                        return (
                          <div
                            key={p.id}
                            className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-3.5 space-y-2 text-xs"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-700/60 pb-2.5">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-black text-white text-base">
                                    {p.totalAmount.toLocaleString("tr-TR")} ₺
                                  </span>
                                  <span className="text-[11px] text-slate-400 font-semibold">
                                    • {p.paymentMethod} • Vade: {p.dueDate}
                                  </span>
                                </div>
                                <span className="text-[10px] text-slate-400 block mt-0.5">
                                  {p.totalInstallments} Taksit Planı (
                                  {p.paidInstallments} Ödendi)
                                </span>
                              </div>

                              <div className="flex items-center gap-2 flex-wrap">
                                {p.status === "paid" && (
                                  <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 inline-block whitespace-nowrap">
                                    Ödendi
                                  </span>
                                )}
                                {p.status === "pending" && (
                                  <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 inline-block whitespace-nowrap">
                                    Borçlu (Bekliyor)
                                  </span>
                                )}
                                {p.status === "overdue" && (
                                  <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse inline-block whitespace-nowrap">
                                    Gecikmede
                                  </span>
                                )}

                                {!isAllPaid && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handlePayOffWholePaymentInModal(p.id)
                                    }
                                    className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-[10px] shadow transition"
                                  >
                                    💵 Hepsini Tahsil Et (Ödendi)
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDeletePaymentInModal(p.id)
                                  }
                                  className="p-1.5 text-slate-400 hover:text-rose-400 bg-slate-900 rounded-lg border border-slate-700 transition"
                                  title="Kaydı Sil"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {p.notes && (
                              <p className="text-[11px] text-slate-300 italic bg-slate-900/60 p-2 rounded-lg border border-slate-800">
                                Not: {p.notes}
                              </p>
                            )}

                            {/* Installments Items Grid */}
                            {p.history && p.history.length > 0 && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                {p.history.map((h) => (
                                  <div
                                    key={h.id}
                                    className={`p-2.5 rounded-lg border flex items-center justify-between text-[11px] ${
                                      h.status === "paid"
                                        ? "bg-emerald-950/20 border-emerald-800/40 text-emerald-300"
                                        : h.status === "overdue"
                                          ? "bg-rose-950/30 border-rose-800/40 text-rose-300"
                                          : "bg-slate-900 border-slate-700 text-slate-300"
                                    }`}
                                  >
                                    <div>
                                      <span className="font-bold text-white">
                                        {h.installmentNo}. Taksit:{" "}
                                      </span>
                                      <span className="font-black">
                                        {h.amount.toLocaleString("tr-TR")} ₺
                                      </span>
                                      <span className="text-[10px] text-slate-400 block">
                                        Vade: {h.dueDate}
                                      </span>
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                      {h.status === "paid" ? (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleToggleInstallmentInModal(
                                              p.id,
                                              h.id,
                                            )
                                          }
                                          className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded font-bold hover:bg-rose-500/20 hover:text-rose-300 transition"
                                          title="İptal et (Ödenmedi yap)"
                                        >
                                          ✓ Ödendi ({h.paidDate})
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleOpenPartialPayModal(
                                              p,
                                              h,
                                            )
                                          }
                                          className="px-2.5 py-1 bg-emerald-500 text-slate-950 hover:bg-emerald-400 rounded font-bold text-[10px] shadow transition flex items-center gap-1"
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
                      })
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
        <div className="fixed inset-0 z-[55] overflow-y-auto bg-slate-950/85 backdrop-blur-md p-3 sm:p-4 flex items-start sm:items-center justify-center">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative my-auto max-h-[92vh] flex flex-col animate-in fade-in zoom-in duration-150">
            <button
              type="button"
              onClick={() =>
                setPartialPayModal((prev) => ({ ...prev, isOpen: false }))
              }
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
                  <h3 className="text-lg font-black text-white">
                    Taksit Tahsilatı (Kısmi / Tam Ödeme)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {partialPayModal.memberName} • {partialPayModal.installmentNo}. Taksit
                  </p>
                </div>
              </div>
            </div>

            <form
              onSubmit={handleSavePartialPayment}
              className="space-y-4 text-xs overflow-y-auto pr-1 flex-1"
            >
              {/* Taksit Bilgisi & Tutarı */}
              <div className="bg-slate-800/80 border border-slate-700/80 p-3.5 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-slate-400 font-semibold block text-[11px]">
                    Mevcut Taksit Tutarı
                  </span>
                  <span className="text-base font-black text-white">
                    {partialPayModal.totalInstallmentAmount.toLocaleString(
                      "tr-TR",
                    )}{" "}
                    ₺
                  </span>
                </div>
                <span className="px-2.5 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg font-bold text-[10px]">
                  Bekleyen Taksit
                </span>
              </div>

              {/* Tahsil Edilecek Tutar Girişi */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-bold text-slate-200">
                    Tahsil Edilecek Tutar (₺) *
                  </label>
                  <span className="text-[10px] text-slate-400">
                    İstenilen ara/kısmi miktarı girin
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    required
                    min="1"
                    max={partialPayModal.totalInstallmentAmount}
                    value={
                      partialPayModal.payAmount === ""
                        ? ""
                        : partialPayModal.payAmount
                    }
                    onChange={(e) => {
                      const newPayAmt =
                        e.target.value === "" ? "" : Number(e.target.value);
                      const numPay = Number(newPayAmt) || 0;
                      const numVal = Number(partialPayModal.cardCommissionValue) || 0;
                      const calcTL =
                        (partialPayModal.cardCommissionType || "percent") === "percent"
                          ? numPay > 0 && numVal > 0
                            ? Math.round(((numPay * numVal) / 100) * 100) / 100
                            : 0
                          : numVal > 0
                            ? numVal
                            : 0;
                      setPartialPayModal((prev) => ({
                        ...prev,
                        payAmount: newPayAmt as any,
                        taxOrCardFee:
                          prev.paymentMethod === "Kredi Kartı" ? calcTL : 0,
                      }));
                    }}
                    className="w-full bg-slate-800 border border-emerald-500/50 rounded-xl p-3 text-emerald-300 font-black text-base focus:ring-2 focus:ring-emerald-500 pr-10"
                    placeholder="Örn: 5000"
                  />
                  <span className="absolute right-3.5 top-3.5 text-slate-400 font-bold text-sm pointer-events-none">
                    ₺
                  </span>
                </div>

                {/* Hızlı Tutar Seçim Butonları */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const numPay = partialPayModal.totalInstallmentAmount;
                      const numVal = Number(partialPayModal.cardCommissionValue) || 0;
                      const calcTL =
                        (partialPayModal.cardCommissionType || "percent") === "percent"
                          ? numPay > 0 && numVal > 0
                            ? Math.round(((numPay * numVal) / 100) * 100) / 100
                            : 0
                          : numVal > 0
                            ? numVal
                            : 0;
                      setPartialPayModal((prev) => ({
                        ...prev,
                        payAmount: numPay,
                        taxOrCardFee:
                          prev.paymentMethod === "Kredi Kartı" ? calcTL : 0,
                      }));
                    }}
                    className="px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded-lg text-[11px] font-bold transition"
                  >
                    Tamamı (
                    {partialPayModal.totalInstallmentAmount.toLocaleString(
                      "tr-TR",
                    )}{" "}
                    ₺)
                  </button>
                  {partialPayModal.totalInstallmentAmount > 2000 && (
                    <button
                      type="button"
                      onClick={() => {
                        const numPay = Math.round(
                          partialPayModal.totalInstallmentAmount / 2,
                        );
                        const numVal = Number(partialPayModal.cardCommissionValue) || 0;
                        const calcTL =
                          (partialPayModal.cardCommissionType || "percent") === "percent"
                            ? numPay > 0 && numVal > 0
                              ? Math.round(((numPay * numVal) / 100) * 100) / 100
                              : 0
                            : numVal > 0
                              ? numVal
                              : 0;
                        setPartialPayModal((prev) => ({
                          ...prev,
                          payAmount: numPay,
                          taxOrCardFee:
                            prev.paymentMethod === "Kredi Kartı" ? calcTL : 0,
                        }));
                      }}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-[11px] font-semibold transition"
                    >
                      Yarısı (
                      {Math.round(
                        partialPayModal.totalInstallmentAmount / 2,
                      ).toLocaleString("tr-TR")}{" "}
                      ₺)
                    </button>
                  )}
                  {partialPayModal.totalInstallmentAmount > 5000 && (
                    <button
                      type="button"
                      onClick={() => {
                        const numPay = 5000;
                        const numVal = Number(partialPayModal.cardCommissionValue) || 0;
                        const calcTL =
                          (partialPayModal.cardCommissionType || "percent") === "percent"
                            ? numPay > 0 && numVal > 0
                              ? Math.round(((numPay * numVal) / 100) * 100) / 100
                              : 0
                            : numVal > 0
                              ? numVal
                              : 0;
                        setPartialPayModal((prev) => ({
                          ...prev,
                          payAmount: numPay,
                          taxOrCardFee:
                            prev.paymentMethod === "Kredi Kartı" ? calcTL : 0,
                        }));
                      }}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-[11px] font-semibold transition"
                    >
                      5.000 ₺
                    </button>
                  )}
                  {partialPayModal.totalInstallmentAmount > 10000 && (
                    <button
                      type="button"
                      onClick={() => {
                        const numPay = 10000;
                        const numVal = Number(partialPayModal.cardCommissionValue) || 0;
                        const calcTL =
                          (partialPayModal.cardCommissionType || "percent") === "percent"
                            ? numPay > 0 && numVal > 0
                              ? Math.round(((numPay * numVal) / 100) * 100) / 100
                              : 0
                            : numVal > 0
                              ? numVal
                              : 0;
                        setPartialPayModal((prev) => ({
                          ...prev,
                          payAmount: numPay,
                          taxOrCardFee:
                            prev.paymentMethod === "Kredi Kartı" ? calcTL : 0,
                        }));
                      }}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-[11px] font-semibold transition"
                    >
                      10.000 ₺
                    </button>
                  )}
                </div>
              </div>

              {/* Canlı Kalan Hesaplama Özeti */}
              {Number(partialPayModal.payAmount) > 0 && (
                <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-xl space-y-1 text-xs">
                  <div className="flex items-center justify-between text-emerald-400 font-bold">
                    <span>Şimdi Tahsil Edilen:</span>
                    <span>
                      +
                      {Number(
                        partialPayModal.payAmount,
                      ).toLocaleString("tr-TR")}{" "}
                      ₺
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-amber-400 font-bold">
                    <span>Taksitte Kalan Açık Borç:</span>
                    <span>
                      {Math.max(
                        0,
                        partialPayModal.totalInstallmentAmount -
                          Number(partialPayModal.payAmount),
                      ).toLocaleString("tr-TR")}{" "}
                      ₺
                      {Number(partialPayModal.payAmount) >=
                      partialPayModal.totalInstallmentAmount
                        ? " (Taksit Kapanıyor 🎉)"
                        : " (Kalan Taksit Olarak Kalır)"}
                    </span>
                  </div>
                </div>
              )}

              {/* Ödeme Yöntemi & Tarih */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Ödeme Yöntemi *
                  </label>
                  <select
                    value={partialPayModal.paymentMethod}
                    onChange={(e) => {
                      const newMethod = e.target.value as any;
                      const numPay = Number(partialPayModal.payAmount) || 0;
                      const numVal = Number(partialPayModal.cardCommissionValue) || 0;
                      const calcTL =
                        newMethod === "Kredi Kartı"
                          ? (partialPayModal.cardCommissionType || "percent") === "percent"
                            ? numPay > 0 && numVal > 0
                              ? Math.round(((numPay * numVal) / 100) * 100) / 100
                              : 0
                            : numVal > 0
                              ? numVal
                              : 0
                          : 0;
                      setPartialPayModal((prev) => ({
                        ...prev,
                        paymentMethod: newMethod,
                        taxOrCardFee: calcTL,
                      }));
                    }}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-bold"
                  >
                    <option value="Kredi Kartı">💳 Kredi Kartı</option>
                    <option value="Nakit">💵 Kasa / Nakit</option>
                    <option value="Havale/EFT">🏦 Banka Havale / EFT</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Tahsilat Tarihi *
                  </label>
                  <input
                    type="date"
                    required
                    value={partialPayModal.paidDate}
                    onChange={(e) =>
                      setPartialPayModal({
                        ...partialPayModal,
                        paidDate: e.target.value,
                      })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100 font-semibold"
                  />
                </div>
              </div>

              {/* Kredi Kartı POS Vergi / Komisyon Kesintisi */}
              {partialPayModal.paymentMethod === "Kredi Kartı" && (
                <div>
                  <CardCommissionSelector
                    baseAmount={Number(partialPayModal.payAmount) || 0}
                    commissionType={partialPayModal.cardCommissionType || "percent"}
                    commissionValue={partialPayModal.cardCommissionValue ?? 2.5}
                    onChangeType={(type) => {
                      const total = Number(partialPayModal.payAmount) || 0;
                      const val = Number(partialPayModal.cardCommissionValue) || 0;
                      const calcTL =
                        type === "percent"
                          ? total > 0 && val > 0
                            ? Math.round(((total * val) / 100) * 100) / 100
                            : 0
                          : val > 0
                            ? val
                            : 0;
                      setPartialPayModal((prev) => ({
                        ...prev,
                        cardCommissionType: type,
                        taxOrCardFee: calcTL,
                      }));
                    }}
                    onChangeValue={(val) => {
                      const total = Number(partialPayModal.payAmount) || 0;
                      const numVal = Number(val) || 0;
                      const calcTL =
                        (partialPayModal.cardCommissionType || "percent") === "percent"
                          ? total > 0 && numVal > 0
                            ? Math.round(((total * numVal) / 100) * 100) / 100
                            : 0
                          : numVal > 0
                            ? numVal
                            : 0;
                      setPartialPayModal((prev) => ({
                        ...prev,
                        cardCommissionValue: val,
                        taxOrCardFee: calcTL,
                      }));
                    }}
                  />
                </div>
              )}

              {/* Not / Açıklama */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Açıklama / Makbuz Notu
                </label>
                <input
                  type="text"
                  placeholder="Örn: Resepsiyondan 5.000 TL nakit ara tahsilat alındı."
                  value={partialPayModal.notes}
                  onChange={(e) =>
                    setPartialPayModal({
                      ...partialPayModal,
                      notes: e.target.value,
                    })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-slate-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() =>
                    setPartialPayModal((prev) => ({
                      ...prev,
                      isOpen: false,
                    }))
                  }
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
                    Tahsilatı Kaydet (
                    {(
                      Number(partialPayModal.payAmount) || 0
                    ).toLocaleString("tr-TR")}{" "}
                    ₺)
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Onay Modal Penceresi (Confirmation Modal Window) */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-slate-950/80 backdrop-blur-md p-3 sm:p-4 flex items-start sm:items-center justify-center">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-4 sm:p-6 text-slate-100 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in duration-150">
            <div className="flex items-center gap-3 mb-4">
              <div
                className={`p-3 rounded-xl ${
                  confirmModal.type === "danger"
                    ? "bg-rose-500/20 text-rose-400"
                    : "bg-emerald-500/20 text-emerald-400"
                }`}
              >
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  {confirmModal.title}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Lütfen işlemi onaylayın
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-6 bg-slate-800/80 p-3.5 rounded-xl border border-slate-700/60">
              {confirmModal.message}
            </p>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  setConfirmModal({ ...confirmModal, isOpen: false })
                }
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmModal.onConfirm();
                  setConfirmModal({ ...confirmModal, isOpen: false });
                }}
                className={`px-5 py-2 font-bold rounded-xl text-xs transition shadow-lg ${
                  confirmModal.type === "danger"
                    ? "bg-rose-500 hover:bg-rose-400 text-white shadow-rose-500/20"
                    : "bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20"
                }`}
              >
                {confirmModal.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
