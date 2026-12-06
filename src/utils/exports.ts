import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import QRCode from 'qrcode';
import { Member, Payment, Expense, Branch } from '../types';
import { getPaymentPaidAmount, getPaymentRemainingAmount, getPaymentNetGymRevenue } from './financials';
import { LIBERATION_SANS_REGULAR, LIBERATION_SANS_BOLD } from './pdfFonts';

// Generate QR Code data URL
export async function generateQrCodeDataUrl(text: string): Promise<string> {
  try {
    return await QRCode.toDataURL(text, {
      width: 250,
      margin: 1,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    });
  } catch (err) {
    console.error('QR Code generation error:', err);
    return '';
  }
}

/**
 * Configure jsPDF document with embedded LiberationSans font for full Turkish character support:
 * ğ, Ğ, ş, Ş, ı, İ, ö, Ö, ü, Ü, ç, Ç
 */
function createTurkishPdfDoc(orientation: 'portrait' | 'landscape' = 'portrait'): jsPDF {
  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
  });

  // Embed UTF-8 / Turkish compatible font (Liberation Sans)
  try {
    doc.addFileToVFS('LiberationSans-Regular.ttf', LIBERATION_SANS_REGULAR);
    doc.addFont('LiberationSans-Regular.ttf', 'LiberationSans', 'normal');

    doc.addFileToVFS('LiberationSans-Bold.ttf', LIBERATION_SANS_BOLD);
    doc.addFont('LiberationSans-Bold.ttf', 'LiberationSans', 'bold');

    doc.setFont('LiberationSans', 'normal');
  } catch (err) {
    console.warn('Could not register custom Turkish font, fallback to standard font:', err);
  }

  return doc;
}

/**
 * Helper to resolve branch name from string, Branch, or Branch array
 */
function resolveBranchName(branchInfo?: string | Branch | Branch[]): string {
  if (!branchInfo) return 'Tüm Şubeler';
  if (typeof branchInfo === 'string') return branchInfo;
  if (Array.isArray(branchInfo)) {
    if (branchInfo.length === 0) return 'Tüm Şubeler';
    if (branchInfo.length === 1) return branchInfo[0].name;
    return 'Tüm Şubeler';
  }
  if (typeof branchInfo === 'object' && 'name' in branchInfo) {
    return (branchInfo as Branch).name;
  }
  return 'Tüm Şubeler';
}

// ============================================================================
// EXCEL EXPORTS
// ============================================================================

export function exportMembersToExcel(members: Member[], filename = 'bk_judo_uyeler.xlsx') {
  const data = members.map((m, idx) => ({
    'Sıra': idx + 1,
    'Üye Adı Soyadı': m.fullName,
    'T.C. Kimlik No': m.tcNo,
    'Doğum Tarihi': m.birthDate ? m.birthDate.split('-').reverse().join('.') : '',
    'Telefon': m.phone,
    'E-posta': m.email,
    'Kayıt Ücreti (TL)': m.membershipFee,
    'Alınan Peşinat (TL)': m.downPayment || 0,
    'Kalan Bakiye (TL)': Math.max(0, (m.membershipFee || 0) - (m.downPayment || 0)),
    'Branş': m.branchType,
    'Üyelik Türü': m.membershipType,
    'Kayıt Tarihi': m.joinDate,
    'Son Giriş Tarihi': m.lastVisitDate,
    'Durum': m.membershipStatus === 'active' ? 'Aktif' : m.membershipStatus === 'frozen' ? 'Donduruldu' : 'Süresi Bitti',
    'Kan Grubu': m.bloodGroup,
    'Acil Durum Yakını': m.emergencyContactName ? `${m.emergencyContactName}${m.emergencyContactRelationship ? ` (${m.emergencyContactRelationship})` : ''}` : '-',
    'Yakını T.C. No': m.emergencyContactTcNo || '-',
    'Yakını Doğum Tarihi': m.emergencyContactBirthDate ? m.emergencyContactBirthDate.split('-').reverse().join('.') : '-',
    'Yakını Telefonu': m.emergencyContactPhone || '-',
    'Sağlık Sınırlaması': m.healthRestrictions || 'Yok',
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Üyeler');
  XLSX.writeFile(workbook, filename);
}

// ============================================================================
// 1. PDF: ÜYE LİSTESİ RAPORU
// ============================================================================

export function exportMembersToPdf(members: Member[], title = 'BK Judo Academy - Üye Listesi') {
  const doc = createTurkishPdfDoc('landscape');
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Top header banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 24, 'F');

  // Accent line
  doc.setFillColor(16, 185, 129); // emerald-500
  doc.rect(0, 24, pageWidth, 1.5, 'F');

  // Brand / Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('LiberationSans', 'bold');
  doc.setFontSize(14);
  doc.text(title, 14, 11);

  // Subtitle / Date
  doc.setTextColor(148, 163, 184); // slate-400
  doc.setFont('LiberationSans', 'normal');
  doc.setFontSize(9);
  doc.text(`Rapor Tarihi: ${new Date().toLocaleDateString('tr-TR')} | Toplam Kayıtlı Üye: ${members.length} Kişi`, 14, 18);

  // Active / Passive counts badge info
  const activeCount = members.filter((m) => m.membershipStatus === 'active').length;
  const passiveCount = members.length - activeCount;
  doc.text(`Aktif: ${activeCount}  •  Pasif/Donduruldu: ${passiveCount}`, pageWidth - 14, 18, { align: 'right' });

  const tableData = members.map((m, i) => [
    i + 1,
    m.fullName,
    m.phone,
    `${m.membershipFee?.toLocaleString('tr-TR') || 0} ₺`,
    m.branchType || '-',
    m.membershipType || '-',
    m.joinDate || '-',
    m.lastVisitDate || '-',
    m.membershipStatus === 'active' ? 'Aktif' : m.membershipStatus === 'frozen' ? 'Donduruldu' : 'Pasif',
  ]);

  autoTable(doc, {
    startY: 30,
    head: [['#', 'Ad Soyad', 'Telefon', 'Aylık Ücret', 'Branş', 'Tür', 'Kayıt Tarihi', 'Son Giriş', 'Durum']],
    body: tableData,
    theme: 'grid',
    styles: {
      font: 'LiberationSans',
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      font: 'LiberationSans',
      fontStyle: 'bold',
      fillColor: [16, 185, 129], // emerald-500
      textColor: [255, 255, 255],
      fontSize: 9,
      halign: 'left',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252], // slate-50
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      1: { fontStyle: 'bold', cellWidth: 45 },
      2: { cellWidth: 32 },
      3: { halign: 'right', cellWidth: 26, fontStyle: 'bold' },
      4: { cellWidth: 32 },
      5: { cellWidth: 26 },
      6: { halign: 'center', cellWidth: 28 },
      7: { halign: 'center', cellWidth: 28 },
      8: { halign: 'center', cellWidth: 26 },
    },
    didDrawPage: (dataHook) => {
      // Footer page number
      doc.setFont('LiberationSans', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `Büşra Katipoğlu Judo Academy — Sayfa ${dataHook.pageNumber}`,
        pageWidth / 2,
        pageHeight - 8,
        { align: 'center' }
      );
    },
  });

  doc.save('bk_judo_uye_listesi.pdf');
}

// ============================================================================
// 2. PDF: FİNANSAL RAPOR (GELİRLER / AİDATLAR)
// ============================================================================

export function exportFinancialReportToPdf(payments: Payment[], branchName: string | Branch | Branch[] = 'Tüm Şubeler') {
  const doc = createTurkishPdfDoc('portrait');
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const resolvedBranch = resolveBranchName(branchName);

  // Top header banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Accent line (Emerald)
  doc.setFillColor(16, 185, 129);
  doc.rect(0, 28, pageWidth, 1.5, 'F');

  // Brand / Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('LiberationSans', 'bold');
  doc.setFontSize(13);
  doc.text(`BK Judo Academy — Finansal Rapor (${resolvedBranch})`, 14, 12);

  doc.setTextColor(148, 163, 184);
  doc.setFont('LiberationSans', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Oluşturulma Tarihi: ${new Date().toLocaleDateString('tr-TR')} | Toplam Kayıt: ${payments.length}`, 14, 19);

  let totalCollected = 0;
  let totalPending = 0;
  let totalNetRevenue = 0;

  payments.forEach((p) => {
    const paid = getPaymentPaidAmount(p);
    totalCollected += paid;
    totalPending += getPaymentRemainingAmount(p);
    totalNetRevenue += getPaymentNetGymRevenue(p);
  });

  // KPI Summary box below header
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, 34, pageWidth - 28, 16, 2, 2, 'FD');

  doc.setFont('LiberationSans', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(16, 185, 129); // emerald
  doc.text(`Tahsil Edilen: ${totalCollected.toLocaleString('tr-TR')} ₺`, 20, 43);

  doc.setTextColor(225, 29, 72); // rose
  doc.text(`Bekleyen / Kalan: ${totalPending.toLocaleString('tr-TR')} ₺`, 85, 43);

  doc.setTextColor(14, 165, 233); // sky
  doc.text(`Net Salon Hissesi: ${totalNetRevenue.toLocaleString('tr-TR')} ₺`, 145, 43);

  const tableData = payments.map((p, i) => {
    const paid = getPaymentPaidAmount(p);
    const remaining = getPaymentRemainingAmount(p);
    const statusText = p.status === 'paid' ? 'Ödendi' : p.status === 'overdue' ? 'Gecikmede' : 'Kısmi / Bekliyor';
    return [
      i + 1,
      p.memberName,
      `${p.totalAmount?.toLocaleString('tr-TR') || 0} ₺`,
      `${paid.toLocaleString('tr-TR')} ₺`,
      `${remaining.toLocaleString('tr-TR')} ₺`,
      p.paymentMethod || 'Kredi Kartı',
      p.dueDate || '-',
      statusText,
    ];
  });

  autoTable(doc, {
    startY: 55,
    head: [['#', 'Üye Adı', 'Toplam', 'Ödenen', 'Kalan', 'Ödeme Yöntemi', 'Vade', 'Durum']],
    body: tableData,
    theme: 'grid',
    styles: {
      font: 'LiberationSans',
      fontSize: 8,
      cellPadding: 2.2,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      font: 'LiberationSans',
      fontStyle: 'bold',
      fillColor: [15, 23, 42], // slate-900
      textColor: [255, 255, 255],
      fontSize: 8.5,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 8 },
      1: { fontStyle: 'bold', cellWidth: 42 },
      2: { halign: 'right', cellWidth: 22 },
      3: { halign: 'right', cellWidth: 22, textColor: [16, 185, 129] },
      4: { halign: 'right', cellWidth: 22, textColor: [225, 29, 72] },
      5: { cellWidth: 26 },
      6: { halign: 'center', cellWidth: 20 },
      7: { halign: 'center', cellWidth: 20 },
    },
    didDrawPage: (dataHook) => {
      doc.setFont('LiberationSans', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `Büşra Katipoğlu Judo Academy — Sayfa ${dataHook.pageNumber}`,
        pageWidth / 2,
        pageHeight - 8,
        { align: 'center' }
      );
    },
  });

  doc.save('bk_judo_finans_raporu.pdf');
}

// ============================================================================
// 3. PDF: OPERASYONEL GİDER RAPORU
// ============================================================================

export function exportExpensesToPdf(expenses: Expense[], branchName: string | Branch | Branch[] = 'Tüm Şubeler') {
  const doc = createTurkishPdfDoc('portrait');
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const resolvedBranch = resolveBranchName(branchName);

  // Top header banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Accent line (Rose)
  doc.setFillColor(225, 29, 72); // rose-600
  doc.rect(0, 28, pageWidth, 1.5, 'F');

  // Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('LiberationSans', 'bold');
  doc.setFontSize(13);
  doc.text(`BK Judo Academy — Operasyonel Gider Raporu (${resolvedBranch})`, 14, 12);

  // Subtitle
  doc.setTextColor(148, 163, 184);
  doc.setFont('LiberationSans', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Oluşturulma Tarihi: ${new Date().toLocaleDateString('tr-TR')} | Toplam Kalem: ${expenses.length} Adet`, 14, 19);

  const totalExpenseAmount = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

  // Summary box
  doc.setFillColor(255, 241, 242); // rose-50
  doc.setDrawColor(254, 205, 211); // rose-200
  doc.roundedRect(14, 34, pageWidth - 28, 14, 2, 2, 'FD');

  doc.setFont('LiberationSans', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(225, 29, 72); // rose-600
  doc.text(`Toplam Operasyonel Gider: ${totalExpenseAmount.toLocaleString('tr-TR')} ₺`, 20, 42.5);

  const tableData = expenses.map((e, i) => [
    i + 1,
    e.title,
    e.category || '-',
    `${(Number(e.amount) || 0).toLocaleString('tr-TR')} ₺`,
    e.paymentMethod || '-',
    e.date || '-',
    e.receiptNo || '-',
  ]);

  autoTable(doc, {
    startY: 53,
    head: [['#', 'Gider Başlığı', 'Kategori', 'Tutar', 'Ödeme Şekli', 'Tarih', 'Fiş/Fatura No']],
    body: tableData,
    theme: 'grid',
    styles: {
      font: 'LiberationSans',
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      font: 'LiberationSans',
      fontStyle: 'bold',
      fillColor: [225, 29, 72], // rose-600
      textColor: [255, 255, 255],
      fontSize: 8.5,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 8 },
      1: { fontStyle: 'bold', cellWidth: 44 },
      2: { cellWidth: 32 },
      3: { halign: 'right', cellWidth: 26, fontStyle: 'bold', textColor: [225, 29, 72] },
      4: { cellWidth: 30 },
      5: { halign: 'center', cellWidth: 22 },
      6: { halign: 'center', cellWidth: 20 },
    },
    didDrawPage: (dataHook) => {
      doc.setFont('LiberationSans', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `Büşra Katipoğlu Judo Academy — Sayfa ${dataHook.pageNumber}`,
        pageWidth / 2,
        pageHeight - 8,
        { align: 'center' }
      );
    },
  });

  doc.save('bk_judo_gider_raporu.pdf');
}

// ============================================================================
// 4. PDF: BİREYSEL ÜYE HESAP & BORÇ EKSTRESİ
// ============================================================================

export function exportMemberStatementToPdf(member: Member, payments: Payment[]) {
  const doc = createTurkishPdfDoc('portrait');
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Top header banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Accent line (Sky)
  doc.setFillColor(14, 165, 233); // sky-500
  doc.rect(0, 28, pageWidth, 1.5, 'F');

  // Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('LiberationSans', 'bold');
  doc.setFontSize(13);
  doc.text(`BK Judo Academy — Üye Ödeme & Borç Ekstresi`, 14, 12);

  // Subtitle
  doc.setTextColor(148, 163, 184);
  doc.setFont('LiberationSans', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Üye: ${member.fullName}  |  Tel: ${member.phone || '-'}  |  Branş: ${member.branchType || '-'}`, 14, 19);

  // Calculate totals
  const totalCreatedDebt = payments.reduce((sum, p) => sum + (Number(p.totalAmount) || 0), 0);
  let totalPaid = 0;
  payments.forEach((p) => {
    totalPaid += getPaymentPaidAmount(p);
  });
  const remainingDebt = Math.max(0, totalCreatedDebt - totalPaid);

  // Summary box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, 34, pageWidth - 28, 16, 2, 2, 'FD');

  doc.setFont('LiberationSans', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Toplam Borç: ${totalCreatedDebt.toLocaleString('tr-TR')} ₺`, 20, 43);

  doc.setTextColor(16, 185, 129);
  doc.text(`Ödenen: ${totalPaid.toLocaleString('tr-TR')} ₺`, 80, 43);

  if (remainingDebt > 0) {
    doc.setTextColor(225, 29, 72);
  } else {
    doc.setTextColor(16, 185, 129);
  }
  doc.text(`Kalan Bakiye: ${remainingDebt.toLocaleString('tr-TR')} ₺`, 135, 43);

  const tableData: any[] = [];
  payments.forEach((p) => {
    if (p.history && p.history.length > 0) {
      p.history.forEach((h) => {
        tableData.push([
          h.dueDate || '-',
          p.notes || `Ödeme Paketi (${p.totalInstallments} Taksit)`,
          `${h.installmentNo}. Taksit`,
          `${(Number(h.amount) || 0).toLocaleString('tr-TR')} ₺`,
          p.paymentMethod || 'Kredi Kartı',
          h.status === 'paid'
            ? `Ödendi (${h.paidDate || 'Tamamlandı'})`
            : h.status === 'overdue'
            ? 'Gecikmede'
            : 'Bekliyor',
        ]);
      });
    } else {
      tableData.push([
        p.dueDate || '-',
        p.notes || 'Üyelik / Ders Paketi',
        'Tek Çekim',
        `${(Number(p.totalAmount) || 0).toLocaleString('tr-TR')} ₺`,
        p.paymentMethod || 'Kredi Kartı',
        p.status === 'paid' ? 'Ödendi' : p.status === 'overdue' ? 'Gecikmede' : 'Bekliyor',
      ]);
    }
  });

  autoTable(doc, {
    startY: 55,
    head: [['Tarih / Vade', 'Açıklama', 'Taksit / Tür', 'Tutar', 'Yöntem', 'Durum']],
    body: tableData,
    theme: 'grid',
    styles: {
      font: 'LiberationSans',
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      font: 'LiberationSans',
      fontStyle: 'bold',
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontSize: 8.5,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 26 },
      1: { fontStyle: 'bold', cellWidth: 50 },
      2: { cellWidth: 26 },
      3: { halign: 'right', cellWidth: 26, fontStyle: 'bold' },
      4: { cellWidth: 26 },
      5: { halign: 'center', cellWidth: 28 },
    },
    didDrawPage: (dataHook) => {
      doc.setFont('LiberationSans', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `Büşra Katipoğlu Judo Academy — Sayfa ${dataHook.pageNumber}`,
        pageWidth / 2,
        pageHeight - 8,
        { align: 'center' }
      );
    },
  });

  const safeFileName = member.fullName.replace(/\s+/g, '_').toLowerCase();
  doc.save(`bk_judo_${safeFileName}_ekstre.pdf`);
}
