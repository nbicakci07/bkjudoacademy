export type Role = 'super_admin' | 'branch_admin' | 'instructor';

export interface Branch {
  id: string;
  name: string;
  code: string;
  city: string;
  address: string;
  phone: string;
  managerName: string;
  managerPassword?: string;
  activeMembersCount?: number;
  imageUrl?: string;
  notes?: string;
  statusBadge?: string;
  groqApiKey?: string; // Şubeye özel Groq API Key
  groqModel?: string; // Tercih edilen Groq modeli (örn: llama-3.3-70b-versatile)
  geminiApiKey?: string; // Geriye dönük uyumluluk
  aiProvider?: 'groq' | 'gemini';
}

export interface UserSession {
  role: Role;
  branchId: string; // 'all' for super_admin
  name: string;
  instructorId?: string;
}

export type BranchType = 'Judo' | 'Fitness' | 'Pilates' | 'CrossFit' | 'PT (Özel Ders)' | 'Grup Dersi' | 'Yoga & Flex';

export interface BodyMeasurement {
  id: string;
  memberId: string;
  date: string;
  weight: number; // kg
  height: number; // cm
  bodyFatPercentage: number; // %
  muscleMassKg: number; // kg
  armCm: number;
  chestCm: number;
  waistCm: number;
  hipsCm: number;
  thighCm: number;
  notes?: string;
}

export interface Member {
  id: string;
  branchId: string;
  fullName: string;
  tcNo: string;
  phone: string;
  email: string;
  birthDate: string;
  joinDate: string;
  membershipStartDate?: string; // Üyelik başlangıç tarihi
  membershipDurationMonths?: number; // Üyelik süresi (ay cinsinden)
  membershipEndDate?: string; // Otomatik hesaplanan bitiş tarihi / yenileme tarihi
  lastVisitDate: string; // for churn analysis
  membershipStatus: 'active' | 'frozen' | 'expired';
  membershipFee: number;
  downPayment?: number; // Kayıt anında alınan peşinat tutarı
  downPaymentMethod?: 'Nakit' | 'Kredi Kartı' | 'Havale/EFT';
  downPaymentTaxOrFee?: number; // Kredi kartı ek vergi / pos kesintisi
  branchType: BranchType;
  membershipType: 'Grup' | 'PT' | 'Her İkisi';
  photoUrl: string;
  qrCodeId: string;
  instructorId: string; // Assigned PT / Trainer
  instructorCommissionType?: 'percent' | 'fixed';
  instructorCommissionRate?: number;
  // Health & Emergency
  allergiesAndConditions: string;
  healthRestrictions: string; // e.g. "Bel fıtığı, diz menisküs"
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactTcNo?: string;
  emergencyContactBirthDate?: string;
  emergencyContactRelationship?: string;
  bloodGroup: string;
}

export interface PaymentHistoryItem {
  id: string;
  installmentNo: number;
  dueDate: string;
  paidDate?: string;
  amount: number;
  status: 'paid' | 'pending' | 'overdue';
  taxOrCardFee?: number;
  paymentMethod?: string;
}

export interface Payment {
  id: string;
  branchId: string;
  memberId: string;
  memberName: string;
  totalAmount: number;
  totalInstallments: number;
  paidInstallments: number;
  dueDate: string;
  paymentDate?: string;
  paymentMethod: 'Nakit' | 'Kredi Kartı' | 'Havale/EFT';
  taxOrCardFee?: number; // Kredi kartı ek vergi / POS kesintisi tutarı
  status: 'paid' | 'pending' | 'overdue';
  instructorId?: string;
  instructorName?: string;
  commissionPercentage: number; // e.g. 15%
  netGymRevenue: number;
  history: PaymentHistoryItem[];
  notes?: string;
  instructorCommissionStatus?: 'paid' | 'pending';
  instructorCommissionPaidDate?: string;
}

export interface ClassSlot {
  id: string;
  branchId: string;
  day: 'Pazartesi' | 'Salı' | 'Çarşamba' | 'Perşembe' | 'Cuma' | 'Cumartesi' | 'Pazar';
  timeSlot: string; // e.g. "09:00 - 10:00"
  title: string;
  category: BranchType;
  instructorId: string;
  instructorName: string;
  capacity: number;
  enrolledMemberIds: string[];
}

export interface InstructorAchievement {
  id: string;
  competitionName: string; // Yarışma Adı (örn: Türkiye Büyükler Judo Şampiyonası)
  year: string; // Yılı (örn: 2024, 2023)
  rank: '1' | '2' | '3' | 'champion' | 'finalist' | 'semi_finalist' | 'participant' | string; // Derecesi
  category?: string; // Kategori / Sıklet (örn: "-63 kg Büyükler")
  location?: string; // Yer / Ülke (örn: "Antalya / Türkiye")
  notes?: string; // Ek açıklama
}

export interface Instructor {
  id: string;
  branchId: string; // 'all' if works across branches
  fullName: string;
  title: string;
  specialty: string;
  danDegree?: string; // Kuşak/Dan Derecesi (örn: "5. Dan Siyah Kuşak")
  bio?: string; // Biyografi / Açıklama
  phone: string;
  email: string;
  showPhoneInVisitorView?: boolean; // Ziyaretçi Sayfasında Telefonu Göster
  showEmailInVisitorView?: boolean; // Ziyaretçi Sayfasında E-postayı Göster
  photoUrl: string;
  passwordHash: string;
  commissionType?: 'percent' | 'fixed';
  commissionRate: number; // % or ₺ fixed
  activeStudentCount: number;
  commissionStatus?: 'paid' | 'pending';
  lastCommissionPaidDate?: string;
  achievements?: InstructorAchievement[]; // Yarışma Başarıları Listesi
  adminNotes?: string; // Sadece Yönetici Panelinde Görünen Özel Yönetici Notları
}

export interface BackupSnapshot {
  id: string;
  timestamp: string;
  createdBy: string;
  sizeKb: number;
  notes: string;
  dataJson?: string;
}

export interface AppNotification {
  id: string;
  branchId: string;
  title: string;
  message: string;
  type: 'churn_alert' | 'payment_overdue' | 'class_full' | 'backup_info' | 'general';
  createdAt: string;
  isRead: boolean;
  targetId?: string; // e.g. memberId
}

export interface VisitorFaqItem {
  id: string;
  q: string;
  a: string;
}

export interface AboutModalHighlight {
  id: string;
  title: string;
  description: string;
  icon?: string;
}

export interface AboutModalSettings {
  badge?: string;
  title?: string;
  subtitle?: string;
  imageUrl?: string;
  content?: string;
  showMissionVision?: boolean;
  showWhyUs?: boolean;
  whyUsTitle?: string;
  missionTitle?: string;
  missionText?: string;
  visionTitle?: string;
  visionText?: string;
  highlights?: AboutModalHighlight[];
}

export interface VisitorLandingPageSettings {
  showHeroStats?: boolean;
  showBranches?: boolean;
  showSchedule?: boolean;
  showInstructors?: boolean;
  showInquiryForm?: boolean;
  showFaq?: boolean;
  heroBadgeText?: string;
  heroTitle?: string;
  heroHighlightTitle?: string;
  heroDescription?: string;
  heroPrimaryCtaText?: string;
  heroSecondaryCtaText?: string;
  stat1Value?: string;
  stat1Label?: string;
  stat2Value?: string;
  stat2Label?: string;
  stat3Value?: string;
  stat3Label?: string;
  stat4Value?: string;
  stat4Label?: string;
  branchesSectionTitle?: string;
  branchesSectionSub?: string;
  scheduleSectionTitle?: string;
  scheduleSectionSub?: string;
  instructorsSectionTitle?: string;
  instructorsSectionSub?: string;
  inquiryTitle?: string;
  inquirySub?: string;
  inquiryBadge?: string;
  faqs?: VisitorFaqItem[];
  aboutModal?: AboutModalSettings;
  aboutTitle?: string;
  aboutContent?: string;
  aboutImageUrl?: string;
}

export interface GymSettings {
  gymName: string;
  logoUrl?: string;
  faviconUrl?: string;
  authEnabled: boolean;
  gymMode: 'multi_trainer' | 'single_pt';
  singlePtName: string;
  superAdminPassword: string;
  branchAdminPassword: string;
  instructorPassword: string;
  phone: string;
  whatsappPhone?: string;
  instagramUrl?: string;
  email: string;
  address: string;
  promoVideoUrl: string;
  heroMediaMode?: 'video' | 'image';
  heroImageUrl?: string;
  visitorContent?: VisitorLandingPageSettings;
  lastBackupTime: string;
  autoBackupIntervalHours: number;
  aiProvider?: 'groq' | 'gemini';
  geminiApiKey?: string;
  groqApiKey?: string;
  groqModel?: string;
}

export interface ContactMessage {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  branchId: string;
  message?: string;
  date: string;
  isRead: boolean;
  isArchived: boolean;
  notes?: string;
}

export type ExpenseCategory =
  | 'Kira & İşletme'
  | 'Maaş & Personel'
  | 'Elektrik, Su & Yakıt'
  | 'Ekipman & Bakım'
  | 'Yazılım & Bilişim'
  | 'Pazarlama & Reklam'
  | 'Temizlik & Hijyen'
  | 'Vergi & Harçlar'
  | 'Banka & POS Komisyonu'
  | 'Diğer Giderler';

export interface Expense {
  id: string;
  branchId: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  paymentMethod: 'Kasa / Nakit' | 'Kredi Kartı' | 'Banka Transferi / EFT';
  receiptNo?: string;
  notes?: string;
  createdBy?: string;
}

export interface GymData {
  branches: Branch[];
  members: Member[];
  payments: Payment[];
  schedule: ClassSlot[];
  instructors: Instructor[];
  bodyMeasurements: BodyMeasurement[];
  backups: BackupSnapshot[];
  notifications: AppNotification[];
  contactMessages?: ContactMessage[];
  expenses?: Expense[];
  sportsCategories?: string[];
  settings: GymSettings;
}
