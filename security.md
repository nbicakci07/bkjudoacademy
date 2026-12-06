# 🛡️ SENTINEL GÜVENLİK DENETİM VE İYİLEŞTİRME RAPORU (SECURITY.MD)

**Proje:** BK Judo Academy Yönetim & Dojo Bilgi Sistemi  
**Tarih:** 31 Ağustos 2026  
**Denetçi:** Sentinel 🛡️ (Güvenlik Odaklı Kod Koruma ve Denetim Ajanı)  
**Durum:** Kapsamlı Güvenlik Taraması Tamamlandı — İnceleme & Eylem Planı Hazırlandı

---

## 📊 1. Yönetici Özeti (Executive Summary)

BK Judo Academy kod tabanı, modern TypeScript, Express, React, PostgreSQL ve AES-256-GCM şifreleme altyapısıyla zengin özelliklere sahip tam teşekküllü bir spor kulübü yönetim sistemidir. Yapılan statik kod analizi ve mimari güvenlik taramasında; istemci tarafında uygulanan bazı güvenlik kontrollerinin (örneğin localStorage kilit mekanizması ve istemci tarafı parola doğrulaması) sunucu tarafında tam olarak enforce edilmediği, hassas API uç noktalarının kimlik doğrulaması olmaksızın açık olduğu ve şifrelenmemiş uzak veritabanı bağlantısı gibi kritik/yüksek öncelikli bulgular tespit edilmiştir.

### Risk Matrisi Özeti:
| Şiddet | Adet | Anahtar Etki Alanları |
| :--- | :---: | :--- |
| 🚨 **CRITICAL** | 4 | Açık API Uç Noktaları, İstemci Tarafı Auth Bypass, Kod İçi Sabit Sırlar, SSL'siz Uzak DB |
| ⚠️ **HIGH** | 4 | Sunucu Taraflı Rate-Limiting Eksikliği, KVKK / PII Maskeleme, Güvenlik Başlıkları, Dosya MIME Kontrolü |
| 🔒 **MEDIUM** | 3 | Ayrıntılı Hata Mesajı Sızıntısı, Zayıf Key Derivation (SHA-256 vs Argon2/Bcrypt), CORS/CSRF |
| ✨ **ENHANCEMENT**| 3 | Audit Log Güçlendirme, Input Sanitization, Token Tabanlı Session Yönetimi |

---

## 🚨 2. Kritik Güvenlik Açıkları (Critical Vulnerabilities)

### 1. Korunmasız Backend API Uç Noktaları (Missing Server-Side Authentication & Authorization)
* **Konum:** `/server.ts` (Tüm `/api/*` rotaları: `/api/data`, `/api/logs`, `/api/backup/*`, `/api/media/*`, `/api/db/*`)
* **Açıklama:** Express sunucusundaki veri okuma, veri yazma, yedek alma, yedek silme ve dosya silme/yükleme uç noktalarında hiçbir JWT, API anahtarı veya oturum kontrolü (middleware) bulunmamaktadır.
* **Etki:** Kimliği doğrulanmamış herhangi bir dış istek (`curl`, Postman veya saldırgan betiği), doğrudan `GET /api/data` veya `POST /api/data` çağrısı yaparak tüm kulüp veritabanını indirebilir veya silebilir/üzerine yazabilir.
* **Çözüm Planı:**
  - Express middleware katmanında `authMiddleware` tanımlanmalı.
  - İstemci giriş yaptığında sunucu tarafından imzalı bir Session Token / JWT üretilmeli.
  - Hassas rotalar (`/api/data`, `/api/backup/*`, `/api/logs/clear`) `requireAuth` ve `requireRole('super_admin')` kontrolleri ile korunmalı.

---

### 2. İstemci Tarafı Kimlik Doğrulama ve Hassas Parola Sızıntısı (Client-Side Auth Bypass & Password Exposure)
* **Konum:** `/src/components/RoleLoginModal.tsx`, `/server.ts`, `/src/types.ts`
* **Açıklama:** Parola doğrulaması React bileşeni içerisinde (`RoleLoginModal.tsx` 84-114. satırlar) `data.settings.superAdminPassword`, `branch.managerPassword` veya `ins.passwordHash` verileriyle karşılaştırılarak yapılmaktadır. Ancak `data` nesnesi istemciye `GET /api/data` ile ham olarak gönderilmektedir.
* **Etki:** Tarayıcı Geliştirici Araçları (DevTools Network / Console) açıldığında, `superAdminPassword` ve şube şifreleri istemci belleğinde açıkça okunabilir. Kullanıcı formu doğrulamadan doğrudan React state'ini `isAuthenticated: true` yapabilir.
* **Çözüm Planı:**
  - Parola doğrulama sunucu tarafında `/api/auth/login` uç noktasına taşınmalı.
  - `GET /api/data` yanıtı döndürülürken `superAdminPassword`, `branchAdminPassword`, `managerPassword` ve API anahtarları istemciye ASLA gönderilmemeli (sanitize / omit edilmeli).

---

### 3. Kod Tabanında ve Betiklerde Sabit Kimlik Bilgileri (Hardcoded Secrets & Fallback Credentials)
* **Konum:**
  - `/scripts/migrate_to_pg.ts` (Satır 6: `'postgres://bkjudoacademy:BkJudo34.Ist@85.95.251.234:5432/bkjudoacademy'`)
  - `/src/lib/db.ts` (Satır 6 & 20: `'BkJudo34.Ist'` ve `'postgres://...'` fallback)
  - `/src/lib/encryption.ts` (Satır 5: `'bk-judo-academy-aes-256-gcm-master-encryption-key-2026'`)
  - `/src/utils/security.ts` (Satır 6: `'BK_JUDO_ACADEMY_SECURE_SALT_2026'`)
* **Açıklama:** Kod içine gömülü varsayılan şifreler, veritabanı bağlantı adresleri ve şifreleme anahtarları bulunmaktadır.
* **Etki:** Kod tabanına erişimi olan herhangi biri veya açık kaynak/git geçmişi incelemesinde veritabanı ve şifrelenmiş `.enc` dosyalarının anahtarı ele geçirilebilir.
* **Çözüm Planı:**
  - Tüm sırlar yalnızca `.env` ortam değişkenlerinden okunmalı.
  - Ortam değişkeni tanımlı değilse sunucu açılışta güvenli şekilde hata vermeli (`throw new Error('DATA_ENCRYPTION_KEY is required')`), kod içine sabit anahtar yazılmamalı.

---

### 4. Şifrelenmemiş Uzak Veritabanı Trafiği (`ssl: false` Over Public Internet)
* **Konum:** `/src/lib/db.ts` (Satır 12, 22), `/scripts/migrate_to_pg.ts` (Satır 11)
* **Açıklama:** Veritabanı bağlantısı `141.148.237.21` (veya `85.95.251.234`) genel IP adresine `ssl: false` ile bağlanmaktadır.
* **Etki:** Sunucu ile PostgreSQL arasındaki tüm üye TC kimlik numaraları, ödemeler ve parolalar ağ üzerinde düz metin (plaintext) olarak iletilir. Ortadaki Adam (MitM) saldırılarına açıktır.
* **Çözüm Planı:**
  - PostgreSQL sunucusunda SSL sertifikası aktifleştirilmeli ve Node `pg` havuzunda `ssl: { rejectUnauthorized: false }` veya doğrulanmış CA sertifikası kullanılmalı.

---

## ⚠️ 3. Yüksek Öncelikli Güvenlik Riskleri (High Priority Issues)

### 5. Yalnızca İstemci Tarafında Olan Brute-Force Koruması (Missing Server-Side Rate Limiting)
* **Konum:** `/src/utils/security.ts` (`localStorage.getItem(STORAGE_KEY)`), `/server.ts`
* **Açıklama:** 3 hatalı denemede uygulanan 30sn - 300sn kilit mekanizması tarayıcının `localStorage` alanında saklanmaktadır.
* **Etki:** Saldırgan tarayıcı çerezlerini/localStorage'ı temizleyerek veya doğrudan Node/Python betiği ile brute-force denemeleri yaparak kilit süresini anında aşabilir.
* **Çözüm Planı:**
  - Sunucu tarafında `express-rate-limit` veya memory/Redis tabanlı IP/hesap bazlı deneme takipçisi uygulanmalı.
  - `/api/auth/login` rotasına dakikada en fazla 5 deneme sınırı getirilmeli.

---

### 6. KVKK / Kişisel Veri (PII) Korunması ve Maskeleme Eksikliği
* **Konum:** `/src/tabs/MembersTab.tsx`, `/server.ts`, `/src/lib/db.ts`
* **Açıklama:** Üyelerin TC Kimlik No, acil durum irtibat TC No, telefon, adres ve ödeme geçmişi verileri tam metin olarak saklanmakta ve listelenmektedir. Rol bazlı veri filtreleme sunucu tarafında yapılmamaktadır.
* **Etki:** `instructor` veya `branch_admin` rolündeki bir kullanıcı diğer şubelerin veya tüm üyelerin TC No bilgilerine erişebilir.
* **Çözüm Planı:**
  - Eğitmen ve Şube Yöneticisi yetkilerinde TC Kimlik No `123*****89` şeklinde maskelenmeli.
  - Sunucu `/api/data` çağrısında kullanıcının rolüne göre sadece yetkili olduğu şubenin verilerini döndürmeli.

---

### 7. Eksik Güvenlik HTTP Başlıkları (Security Headers & CSP)
* **Konum:** `/server.ts`
* **Açıklama:** Express uygulamasında `helmet` veya özel güvenlik başlıkları (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options`, `Strict-Transport-Security`) tanımlanmamıştır.
* **Etki:** Clickjacking, MIME-sniffing ve olası XSS enjeksiyonlarına karşı tarayıcı seviyesi savunma katmanı eksiktir.
* **Çözüm Planı:**
  - `helmet` middleware eklenmeli veya standart güvenlik başlıkları Express yanıtlarına set edilmeli.

---

### 8. Medya / Görsel Yüklemede Dosya Türü Doğrulama Açığı (File Upload MIME Verification)
* **Konum:** `/server.ts` (`/api/media/upload`, `saveBase64ToFile`)
* **Açıklama:** Gönderilen Base64 verinin sadece string içeriğine (`fileData.includes('image/png')`) bakılarak uzantı verilmektedir. Dosyanın gerçek sihirli baytları (magic bytes - header signature) kontrol edilmemektedir.
* **Etki:** Kötü amaçlı bir dosya/script `data:image/png;base64,...` şeklinde manipüle edilerek sunucunun `/public/uploads/` dizinine yüklenebilir.
* **Çözüm Planı:**
  - Yüklenen tamponun (Buffer) ilk baytları doğrulanmalı (PNG için `89 50 4E 47`, JPEG için `FF D8 FF`, WebP için `52 49 46 46`).
  - SVG yüklemelerinde içerikteki `<script>` ve `onload` etiketleri sanitize edilmeli.

---

## 🔒 4. Orta Öncelikli İyileştirmeler (Medium Priority)

### 9. Ayrıntılı Hata Mesajı Sızıntısı (Verbose Error Leakage)
* **Konum:** `/server.ts` (Satır 318, 370, 394, 431, 443, 464, 474, 485 vb.)
* **Açıklama:** `catch (error: any) { res.status(500).json({ success: false, error: error.message }); }`
* **Etki:** Veritabanı bağlantı hatalarında sunucu dosya yolları, SQL hata detayları veya PostgreSQL IP/port bilgisi kullanıcıya sızabilir.
* **Çözüm:** Hatalar sunucu tarafında `console.error` ile loglanmalı, istemciye ise standart genel mesaj döndürülmelidir: `{ success: false, error: 'İşlem sırasında bir sunucu hatası oluştu.' }`.

---

### 10. Kriptografik Anahtar Türetme ve Parola Hash Güçlendirmesi
* **Konum:** `/src/lib/encryption.ts`, `/src/utils/security.ts`
* **Açıklama:** `crypto.createHash('sha256')` tek geçişli hash kullanmaktadır (PBKDF2 / Argon2 / Scrypt gibi work factor ve salt içermeyen düz SHA-256).
* **Çözüm:** Parolalar ve veri şifreleme anahtarları için `crypto.pbkdf2Sync` (en az 100.000 iterasyon) veya `argon2` algoritmasına geçilmelidir.

---

## 📅 5. Uygulama ve İyileştirme Yol Haritası (Sentinel Action Plan)

Sentinel felsefesi uyarınca değişiklikler işlevselliği bozmadan, aşamalı ve kontrollü uygulanacaktır:

### Faz 1: Acil & Hızlı Güvenlik Sıkılaştırma (Quick Wins - Non-Breaking)
1. **Güvenlik Başlıkları & Hata Maskeleme:**
   - Express yanıtlarına `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` başlıklarının eklenmesi.
   - 500 hata yanıtlarında iç detayların gizlenmesi.
2. **Medya Yükleme Güvenliği:**
   - Base64 dosya yüklemede Magic Byte (PNG/JPEG/WebP) doğrulaması eklenmesi.
3. **Hardcoded Fallback Sırların Temizlenmesi:**
   - `migrate_to_pg.ts` ve `db.ts` içindeki açık IP/şifrelerin `.env` zorunlu hale getirilmesi.

### Faz 2: Sunucu Tabanlı Kimlik Doğrulama & Yetkilendirme (Core Architecture)
1. **Server-Side Login API:**
   - `/api/auth/login` uç noktası oluşturulması.
   - Parolaların sunucuda doğrulanıp imzalı session token (veya HttpOnly cookie) verilmesi.
2. **Veri Filtreleme & Hassas Alan Koruması:**
   - `/api/data` rotasından yönetici parolalarının ve üçüncü parti API key'lerin çıkartılması.
   - Rol bazlı şube verisi izolasyonu (`branch_admin` yalnızca kendi şubesini görebilir).

### Faz 3: İleri Düzey Güvenlik (Hardening & Compliance)
1. **Sunucu Taraflı Rate Limiting:**
   - `/api/auth/login` ve `/api/data` rotalarına IP bazlı limitler getirilmesi.
2. **PostgreSQL SSL Entegrasyonu:**
   - Veritabanı trafiğinin SSL ile şifrelenmesi.
3. **Audit Logging Genişletmesi:**
   - Tüm veri değişiklikleri ve silme işlemlerinde IP adresi ve oturum kimliği ile log tutulması.

---

## 📝 Sentinel Günlüğü (.jules/sentinel.md Standartı)

```markdown
## 2026-08-31 - BK Judo Academy Kapsamlı Güvenlik Denetimi
**Vulnerability:** İstemci tarafı parola doğrulaması ve açık API rotaları üzerinden veri sızıntısı riski.
**Learning:** React SPA mimarilerinde veritabanı nesnesi doğrudan istemciye iletildiğinde, istemci tarafı modal kilitleri API katmanını korumaz; savunmanın mutlaka Express middleware seviyesinde kurulması gerekir.
**Prevention:** Kimlik doğrulama, yetki kontrolü ve veri sanitizasyonu daima sunucu tarafında yapılmalıdır.
```
