import { Payment, PaymentHistoryItem } from '../types';

/**
 * Calculates actual collected (paid) amount for a Payment record.
 * Handles installment history, full status, and partial installment counts.
 */
export function getPaymentPaidAmount(p: Payment, startDate?: string, endDate?: string): number {
  if (p.history && p.history.length > 0) {
    return p.history
      .filter((h) => {
        if (h.status !== 'paid') return false;
        if (startDate || endDate) {
          const d = h.paidDate || p.paymentDate || p.dueDate;
          if (startDate && d < startDate) return false;
          if (endDate && d > endDate) return false;
        }
        return true;
      })
      .reduce((sum, h) => sum + (Number(h.amount) || 0), 0);
  }

  if (p.status === 'paid') {
    if (startDate || endDate) {
      const d = p.paymentDate || p.dueDate;
      if (startDate && d < startDate) return 0;
      if (endDate && d > endDate) return 0;
    }
    return Number(p.totalAmount) || 0;
  }

  if (p.paidInstallments > 0 && p.totalInstallments > 0) {
    const ratio = p.paidInstallments / p.totalInstallments;
    return Math.round(ratio * (Number(p.totalAmount) || 0));
  }

  return 0;
}

/**
 * Calculates remaining unpaid balance for a Payment record.
 */
export function getPaymentRemainingAmount(p: Payment): number {
  const total = Number(p.totalAmount) || 0;
  const paid = getPaymentPaidAmount(p);
  return Math.max(0, total - paid);
}

/**
 * Calculates net salon share and instructor commission according to the rule:
 * First deduct any card commission (taxOrCardFee) from the total amount to get netBase,
 * then calculate instructor commission on this remaining amount (netBase),
 * and finally net gym revenue is the remaining portion (netBase - instructorCommission).
 */
export function calculateCommissionAndNetRevenue(
  totalAmount: number,
  cardFee: number = 0,
  commissionPercentage?: number,
  commissionType?: 'percent' | 'fixed',
  commissionValue?: number,
  existingNetGymRevenue?: number
): {
  netBase: number;
  instructorCommission: number;
  netGymRevenue: number;
  commissionPercentage: number;
} {
  const safeTotal = Math.max(0, Number(totalAmount) || 0);
  const safeCardFee = Math.max(0, Number(cardFee) || 0);
  const netBase = Math.max(0, safeTotal - safeCardFee);

  let instructorCommission = 0;
  let commPct = 0;

  if (commissionType === 'fixed' && commissionValue !== undefined) {
    instructorCommission = Math.min(Number(commissionValue) || 0, netBase);
    commPct = netBase > 0 ? Math.round((instructorCommission / netBase) * 100 * 10) / 10 : 0;
  } else if (commissionPercentage !== undefined && commissionPercentage !== null && !isNaN(Number(commissionPercentage))) {
    commPct = Number(commissionPercentage);
    instructorCommission = Math.round(netBase * (commPct / 100));
  } else if (commissionValue !== undefined && commissionValue !== null && !isNaN(Number(commissionValue))) {
    commPct = Number(commissionValue);
    instructorCommission = Math.round(netBase * (commPct / 100));
  } else if (existingNetGymRevenue !== undefined && existingNetGymRevenue !== null) {
    instructorCommission = Math.max(0, netBase - Number(existingNetGymRevenue));
    commPct = netBase > 0 ? Math.round((instructorCommission / netBase) * 100 * 10) / 10 : 0;
  } else {
    commPct = 15;
    instructorCommission = Math.round(netBase * 0.15);
  }

  const netGymRevenue = Math.max(0, netBase - instructorCommission);

  return {
    netBase,
    instructorCommission,
    netGymRevenue,
    commissionPercentage: commPct,
  };
}

/**
 * Calculates card fee/POS expense attributable to the paid amount (optionally filtered by date range).
 */
export function getPaymentPaidCardFee(p: Payment, startDate?: string, endDate?: string): number {
  if (!p) return 0;
  const paid = getPaymentPaidAmount(p, startDate, endDate);
  if (paid <= 0) return 0;

  // If history items have specific taxOrCardFee defined
  if (p.history && p.history.length > 0) {
    const hasItemFees = p.history.some((h) => h.taxOrCardFee !== undefined && h.taxOrCardFee > 0);
    if (hasItemFees) {
      const paidHistory = p.history.filter((h) => {
        if (h.status !== 'paid') return false;
        if (startDate || endDate) {
          const d = h.paidDate || h.dueDate;
          if (startDate && d < startDate) return false;
          if (endDate && d > endDate) return false;
        }
        return true;
      });
      return paidHistory.reduce((sum, h) => sum + (h.taxOrCardFee || 0), 0);
    }
  }

  // Fallback when taxOrCardFee is stored on the Payment record:
  // Card fee is incurred on collected/paid funds (e.g. down payment or card swipe)
  const totalPaid = getPaymentPaidAmount(p); // all-time paid amount
  const totalCardFee = Number(p.taxOrCardFee) || 0;
  if (totalCardFee <= 0) return 0;

  if (totalPaid <= 0) return 0;
  if (paid >= totalPaid) {
    return Math.min(paid, totalCardFee);
  }
  // If filtered by date range to a subset of all paid funds
  const allocated = Math.round(totalCardFee * (paid / totalPaid));
  return Math.min(paid, allocated);
}

/**
 * Calculates net gym revenue earned on collected funds.
 * Deducts the actual card fee/POS expense incurred on collected funds to obtain net cash collected (Net Kar),
 * and attributes the gym's remaining share after instructor commission.
 */
export function getPaymentNetGymRevenue(p: Payment, startDate?: string, endDate?: string): number {
  const paid = getPaymentPaidAmount(p, startDate, endDate);
  if (paid <= 0) return 0;

  const cardFee = getPaymentPaidCardFee(p, startDate, endDate);
  const netPaid = Math.max(0, paid - cardFee);
  if (netPaid <= 0) return 0;

  const commPct = p.commissionPercentage !== undefined ? p.commissionPercentage : 15;
  const instructorCommission = Math.round(netPaid * (commPct / 100));
  return Math.max(0, netPaid - instructorCommission);
}

/**
 * Calculates instructor commission earned on collected funds.
 * Deducts the actual card fee/POS expense incurred on collected funds to obtain net cash collected (Net Kar),
 * and calculates instructor commission based on their agreed commission percentage.
 */
export function getPaymentCommissionAmount(p: Payment, startDate?: string, endDate?: string): number {
  const paid = getPaymentPaidAmount(p, startDate, endDate);
  if (paid <= 0) return 0;

  const cardFee = getPaymentPaidCardFee(p, startDate, endDate);
  const netPaid = Math.max(0, paid - cardFee);
  if (netPaid <= 0) return 0;

  const commPct = p.commissionPercentage !== undefined ? p.commissionPercentage : 15;
  return Math.round(netPaid * (commPct / 100));
}

/**
 * Calculates overdue amount for a Payment record.
 */
export function getPaymentOverdueAmount(p: Payment, startDate?: string, endDate?: string): number {
  if (p.history && p.history.length > 0) {
    return p.history
      .filter((h) => {
        if (h.status !== 'overdue') return false;
        if (startDate || endDate) {
          const d = h.dueDate;
          if (startDate && d < startDate) return false;
          if (endDate && d > endDate) return false;
        }
        return true;
      })
      .reduce((sum, h) => sum + (Number(h.amount) || 0), 0);
  }

  if (p.status === 'overdue') {
    if (startDate || endDate) {
      const d = p.dueDate;
      if (startDate && d < startDate) return 0;
      if (endDate && d > endDate) return 0;
    }
    return getPaymentRemainingAmount(p);
  }

  return 0;
}

/**
 * Sequentially applies an incoming payment amount to a member's oldest unpaid installments (FIFO).
 * Splits installments if payment amount only partially covers an installment.
 */
export function applyPaymentToMemberDebts(
  allPayments: Payment[],
  memberId: string,
  paymentAmount: number,
  paidDate: string,
  paymentMethod: string,
  taxOrCardFee: number = 0,
  notes?: string
): {
  updatedPayments: Payment[];
  amountDeducted: number;
  excessAmount: number;
  affectedCount: number;
  deductedCardFee: number;
  excessCardFee: number;
} {
  let remainingPay = paymentAmount;
  let affectedCount = 0;

  let updatedPayments = allPayments.map((p) => ({
    ...p,
    history: (p.history || []).map((h) => ({ ...h })),
  }));

  type UnpaidRef = {
    paymentId: string;
    installment: PaymentHistoryItem;
    dueDate: string;
  };

  const unpaidList: UnpaidRef[] = [];

  updatedPayments.forEach((p) => {
    if (p.memberId === memberId) {
      p.history.forEach((h) => {
        if (h.status !== 'paid') {
          unpaidList.push({
            paymentId: p.id,
            installment: h,
            dueDate: h.dueDate || '9999-12-31',
          });
        }
      });
    }
  });

  // Sort unpaid installments chronologically by dueDate
  unpaidList.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const affectedPaymentsDeductions = new Map<string, number>();
  const newlyPaidInstallmentIds = new Map<string, { installmentId: string; paidAmount: number }[]>();

  for (const item of unpaidList) {
    if (remainingPay <= 0) break;

    const targetPayment = updatedPayments.find((p) => p.id === item.paymentId);
    if (!targetPayment) continue;

    const h = targetPayment.history.find((hist) => hist.id === item.installment.id);
    if (!h || h.status === 'paid') continue;

    if (remainingPay >= h.amount) {
      const deduction = h.amount;
      remainingPay -= deduction;
      h.status = 'paid';
      h.paidDate = paidDate;
      h.paymentMethod = (paymentMethod as any) || h.paymentMethod || 'Kredi Kartı';
      affectedCount++;
      affectedPaymentsDeductions.set(
        targetPayment.id,
        (affectedPaymentsDeductions.get(targetPayment.id) || 0) + deduction
      );
      if (!newlyPaidInstallmentIds.has(targetPayment.id)) {
        newlyPaidInstallmentIds.set(targetPayment.id, []);
      }
      newlyPaidInstallmentIds.get(targetPayment.id)!.push({ installmentId: h.id, paidAmount: deduction });
    } else {
      const paidPortion = remainingPay;
      const remainingPortion = h.amount - paidPortion;
      remainingPay = 0;
      affectedCount++;
      affectedPaymentsDeductions.set(
        targetPayment.id,
        (affectedPaymentsDeductions.get(targetPayment.id) || 0) + paidPortion
      );

      h.amount = paidPortion;
      h.status = 'paid';
      h.paidDate = paidDate;
      h.paymentMethod = (paymentMethod as any) || h.paymentMethod || 'Kredi Kartı';

      const currentIdx = targetPayment.history.findIndex((hist) => hist.id === h.id);
      const splitItem: PaymentHistoryItem = {
        id: `hist-split-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        installmentNo: h.installmentNo + 1,
        dueDate: h.dueDate,
        amount: remainingPortion,
        status: 'pending',
        taxOrCardFee: 0,
      };

      targetPayment.history.splice(currentIdx + 1, 0, splitItem);
      if (!newlyPaidInstallmentIds.has(targetPayment.id)) {
        newlyPaidInstallmentIds.set(targetPayment.id, []);
      }
      newlyPaidInstallmentIds.get(targetPayment.id)!.push({ installmentId: h.id, paidAmount: paidPortion });
    }
  }

  const amountDeducted = paymentAmount - remainingPay;
  const excessAmount = remainingPay;

  // Split card fee between deducted debts and excess amount (if any)
  const safeCardFee = Math.max(0, Number(taxOrCardFee) || 0);
  const cardFeeForDeductions =
    paymentAmount > 0 && amountDeducted > 0
      ? Math.round((safeCardFee * (amountDeducted / paymentAmount)) * 100) / 100
      : 0;
  const excessCardFee = Math.max(0, Math.round((safeCardFee - cardFeeForDeductions) * 100) / 100);

  updatedPayments = updatedPayments.map((p) => {
    if (!affectedPaymentsDeductions.has(p.id)) return p;

    const paymentDeduction = affectedPaymentsDeductions.get(p.id) || 0;
    const allocatedCardTax =
      amountDeducted > 0
        ? Math.round((cardFeeForDeductions * (paymentDeduction / amountDeducted)) * 100) / 100
        : 0;

    const thisPaymentNewItems = newlyPaidInstallmentIds.get(p.id) || [];
    const thisPaymentNewTotal = thisPaymentNewItems.reduce((sum, it) => sum + it.paidAmount, 0);

    const renumberedHistory = p.history.map((h, idx) => {
      const matchJustPaid = thisPaymentNewItems.find((it) => it.installmentId === h.id);
      const itemAllocatedFee =
        matchJustPaid && thisPaymentNewTotal > 0
          ? Math.round((allocatedCardTax * (matchJustPaid.paidAmount / thisPaymentNewTotal)) * 100) / 100
          : 0;

      return {
        ...h,
        installmentNo: idx + 1,
        taxOrCardFee: matchJustPaid
          ? itemAllocatedFee
          : h.status === 'paid'
            ? (h.taxOrCardFee || 0)
            : 0,
      };
    });

    const newTotalAmount = renumberedHistory.reduce((sum, h) => sum + h.amount, 0);
    const paidCount = renumberedHistory.filter((h) => h.status === 'paid').length;
    const allPaid = renumberedHistory.length > 0 && paidCount === renumberedHistory.length;
    const anyOverdue = renumberedHistory.some((h) => h.status === 'overdue');
    const newStatus: 'paid' | 'pending' | 'overdue' =
      renumberedHistory.length === 0 ? 'paid' : allPaid ? 'paid' : anyOverdue ? 'overdue' : 'pending';

    const totalHistoryCardFees = renumberedHistory.reduce((sum, h) => sum + (h.taxOrCardFee || 0), 0);

    const { netGymRevenue } = calculateCommissionAndNetRevenue(
      newTotalAmount,
      totalHistoryCardFees,
      p.commissionPercentage,
      undefined,
      undefined,
      p.netGymRevenue
    );

    return {
      ...p,
      history: renumberedHistory,
      totalAmount: newTotalAmount,
      totalInstallments: renumberedHistory.length,
      paidInstallments: paidCount,
      status: newStatus,
      netGymRevenue,
      taxOrCardFee: totalHistoryCardFees,
      paymentMethod: (paymentMethod as 'Nakit' | 'Kredi Kartı' | 'Havale/EFT') || p.paymentMethod,
      notes: notes ? `${p.notes ? p.notes + ' | ' : ''}${notes}` : p.notes,
    };
  });

  return {
    updatedPayments,
    amountDeducted,
    excessAmount,
    affectedCount,
    deductedCardFee: cardFeeForDeductions,
    excessCardFee,
  };
}

/**
 * Applies a custom/partial payment directly to a single installment, splitting it if partial.
 */
export function applyPartialPaymentToInstallment(
  allPayments: Payment[],
  paymentId: string,
  installmentId: string,
  payAmt: number,
  paidDate: string,
  paymentMethod: string,
  taxOrCardFee: number = 0,
  notes?: string
): Payment[] {
  return allPayments.map((p) => {
    if (p.id !== paymentId) return p;

    const currentIdx = (p.history || []).findIndex((h) => h.id === installmentId);
    if (currentIdx === -1) return p;

    const h = p.history[currentIdx];
    const newHistory = [...p.history];

    if (payAmt >= h.amount) {
      newHistory[currentIdx] = {
        ...h,
        status: 'paid',
        paidDate: paidDate || new Date().toISOString().substring(0, 10),
        taxOrCardFee: (h.taxOrCardFee || 0) + (taxOrCardFee || 0),
        paymentMethod: paymentMethod || h.paymentMethod,
      };
    } else {
      const remainingPortion = h.amount - payAmt;
      newHistory[currentIdx] = {
        ...h,
        amount: payAmt,
        status: 'paid',
        paidDate: paidDate || new Date().toISOString().substring(0, 10),
        taxOrCardFee: (h.taxOrCardFee || 0) + (taxOrCardFee || 0),
        paymentMethod: paymentMethod || h.paymentMethod,
      };

      const splitItem: PaymentHistoryItem = {
        id: `hist-split-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        installmentNo: h.installmentNo + 1,
        dueDate: h.dueDate,
        amount: remainingPortion,
        status: 'pending',
        taxOrCardFee: 0,
      };

      newHistory.splice(currentIdx + 1, 0, splitItem);
    }

    const renumbered = newHistory.map((item, idx) => ({
      ...item,
      installmentNo: idx + 1,
    }));

    const newTotalAmount = renumbered.reduce((sum, item) => sum + item.amount, 0);
    const paidCount = renumbered.filter((item) => item.status === 'paid').length;
    const allPaid = renumbered.length > 0 && paidCount === renumbered.length;
    const anyOverdue = renumbered.some((item) => item.status === 'overdue');
    const newStatus: 'paid' | 'pending' | 'overdue' =
      renumbered.length === 0 ? 'paid' : allPaid ? 'paid' : anyOverdue ? 'overdue' : 'pending';

    const updatedCardTax = (p.taxOrCardFee || 0) + (taxOrCardFee || 0);
    const { netGymRevenue } = calculateCommissionAndNetRevenue(
      newTotalAmount,
      updatedCardTax,
      p.commissionPercentage,
      undefined,
      undefined,
      p.netGymRevenue
    );

    return {
      ...p,
      history: renumbered,
      totalAmount: newTotalAmount,
      totalInstallments: renumbered.length,
      paidInstallments: paidCount,
      status: newStatus,
      netGymRevenue,
      taxOrCardFee: updatedCardTax,
      paymentMethod: (paymentMethod as 'Nakit' | 'Kredi Kartı' | 'Havale/EFT') || p.paymentMethod,
      notes: notes
        ? `${p.notes ? p.notes + ' | ' : ''}Tahsilat: ${payAmt.toLocaleString()} ₺ (${paymentMethod})`
        : p.notes,
    };
  });
}

