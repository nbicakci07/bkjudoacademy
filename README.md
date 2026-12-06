# BK Judo Academy - Spor Salonu & Dojo Otomasyon Sistemleri

BK Judo Academy Spor Salonu ve Dojo Yönetim Platformu; üye takibi, çoklu şube yönetimi, QR kart üye kimlik doğrulama, antrenör komisyon ve finans takibi, otomatik WhatsApp duyuru/hatırlatma yönetimi, akıllı antrenman/beslenme planı oluşturucu ve bulut yedekleme altyapısına sahip tam teşekküllü kurumsal spor salonu otomasyon yazılımıdır.

---

## 🚀 Öne Çıkan Özellikler

- **Çift Rol & Yetki Sistemi:** Süper Yönetici, Şube Yöneticisi ve Antrenör panelleri.
- **Çoklu Şube & Tatami Yönetimi:** Kadıköy Dojo, Cadde Dojo vb. bağımsız veya birleşik şube yönetimi.
- **QR Kart & Üye Giriş Takibi:** Dijital QR kart oluşturma, hızlı üye doğrulama ve devamsızlık kaydı.
- **Finans & Taksit Takibi:** Aidat takipleri, geciken ödemeler, gelir-gider raporları ve Excel/PDF dökümleri.
- **Akıllı Antrenman & Beslenme Asistanı:** Üyelerin ölçüm verileri (yağ, kas, bel/pazu çevresi) ve sakatlık durumlarına (bel fıtığı, menisküs vb.) göre kişiselleştirilmiş 4 haftalık program hazırlama.
- **Otomatik WhatsApp Entegrasyonu:** Tek tıkla ödeme hatırlatma, ders duyurusu ve özelleştirilebilir mesaj tonlama (Resmi, Arkadaşça, Motive Edici).
- **Bulut Yedekleme & Supabase Entegrasyonu:** Anlık veri senkronizasyonu ve güvenli PostgreSQL veritabanı altyapısı.

---

## 🛠️ Kurulum & Yerel Çalıştırma (Development)

### 1. Gereksinimler
- **Node.js**: v18.0.0 veya üstü
- **npm**: v9.0.0 veya üstü

### 2. Bağımlılıkları Yükleyin
```bash
npm install
```

### 3. Çevre Değişkenlerini Hazırlayın
Kök dizinde `.env` dosyası oluşturun ve `.env.example` içeriğine göre düzenleyin:

```env
# Akıllı Antrenman & Mesaj Tonu Motoru (İsteğe Bağlı)
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"

# Uygulama URL Adresi
APP_URL="https://bkjudoacademy.com"

# Supabase Bulut Veritabanı
VITE_SUPABASE_URL="https://your-project.supabase.co"
VITE_SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
```

### 4. Geliştirici Sunucusunu Başlatın
```bash
npm run dev
```
Uygulama `http://localhost:3000` adresinde çalışacaktır.

---

## 📦 Sunucuya Yayınlama (Production Deployment)

### Yöntem 1: Standart Node.js & PM2 (Ubuntu / VPS / cPanel)

1. **Projeyi Derleyin:**
   ```bash
   npm run build
   ```
   Bu komut ön yüzü ve `server.ts` dosyasını `dist/` klasörü içerisine yayına hazır bundle olarak derler.

2. **PM2 ile Uygulamayı Başlatın:**
   ```bash
   npm install -g pm2
   pm2 start npm --name "bk-judo-academy" -- start
   pm2 save
   pm2 startup
   ```

3. **Nginx Reverse Proxy Ayarı (Örnek Nginx Konfigürasyonu):**
   ```nginx
   server {
       listen 80;
       server_name bkjudoacademy.com www.bkjudoacademy.com;

       location / {
           proxy_pass http://127.0.0.1:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

---

### Yöntem 2: Docker Container İle Yayınlama

Kök dizinde aşağıdaki `Dockerfile` ile hızlıca derleyip çalıştırabilirsiniz:

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
COPY package*.json ./
RUN npm ci --only=production
COPY --from=builder /app/dist ./dist

EXPOSE 3000
CMD ["node", "dist/server.cjs"]
```

**Docker Komutları:**
```bash
docker build -t bk-judo-academy .
docker run -d -p 3000:3000 --name bk-judo --env-file .env bk-judo-academy
```

---

## 🔒 Güvenlik Notları
- Varsayılan Süper Yönetici Parolası: `admin123` (Yönetim Ayarları -> Parola Değiştir panelinden güncelleyebilirsiniz).
- Supabase kullanıldığında veriler otomatik olarak bulut veritabanı ile senkronize olur.
