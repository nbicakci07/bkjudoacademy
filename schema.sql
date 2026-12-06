-- ====================================================================
-- BK JUDO ACADEMY & LOKMANHEKIM CLUB - POSTGRESQL VERİTABANI ŞEMASI
-- ====================================================================
-- Bu SQL betiği, kendi sunucunuzda PostgreSQL veritabanınızı ve gerekli
-- tüm tabloları sıfırdan kurmak ve yapılandırmak için kullanılır.
--
-- Çalıştırma Komutu (Linux / Terminal):
--   psql -U bkjudoacademy -h 127.0.0.1 -d bkjudoacademy -f schema.sql
-- ====================================================================

-- 1. Veritabanı Oluşturma (Gerekirse terminalde ayrı çalıştırın)
-- CREATE DATABASE bkjudoacademy;
-- \c bkjudoacademy;

-- 2. Uygulama Ana Durum & JSONB Saklama Tablosu
CREATE TABLE IF NOT EXISTS public.gym_app_state (
  id VARCHAR(50) PRIMARY KEY,
  data_json JSONB NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Güvenlik ve İşlem Kayıtları (Log) Tablosu
CREATE TABLE IF NOT EXISTS public.logs (
  id SERIAL PRIMARY KEY,
  action VARCHAR(100) NOT NULL,
  role VARCHAR(50) NOT NULL,
  user_name VARCHAR(150) NOT NULL,
  branch_id VARCHAR(50) DEFAULT 'all',
  details TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Şubeler Tablosu (İlişkisel Veri Sorguları İçin)
CREATE TABLE IF NOT EXISTS public.branches (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  code VARCHAR(50),
  city VARCHAR(100),
  address TEXT,
  phone VARCHAR(50),
  manager_name VARCHAR(150),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Üyeler / Sporcular Tablosu
CREATE TABLE IF NOT EXISTS public.members (
  id VARCHAR(50) PRIMARY KEY,
  branch_id VARCHAR(50) REFERENCES public.branches(id) ON DELETE SET NULL,
  full_name VARCHAR(150) NOT NULL,
  tc_no VARCHAR(20),
  phone VARCHAR(50),
  email VARCHAR(150),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Antrenörler / Eğitmenler Tablosu
CREATE TABLE IF NOT EXISTS public.instructors (
  id VARCHAR(50) PRIMARY KEY,
  branch_id VARCHAR(50) REFERENCES public.branches(id) ON DELETE SET NULL,
  name VARCHAR(150) NOT NULL,
  title VARCHAR(100),
  phone VARCHAR(50),
  email VARCHAR(150),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Ödemeler ve Taksitler Tablosu
CREATE TABLE IF NOT EXISTS public.payments (
  id VARCHAR(50) PRIMARY KEY,
  branch_id VARCHAR(50) REFERENCES public.branches(id) ON DELETE SET NULL,
  member_id VARCHAR(50) REFERENCES public.members(id) ON DELETE CASCADE,
  member_name VARCHAR(150),
  total_amount NUMERIC(12, 2) DEFAULT 0,
  status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Performans İndeksleri
CREATE INDEX IF NOT EXISTS idx_members_branch ON public.members(branch_id);
CREATE INDEX IF NOT EXISTS idx_payments_member ON public.payments(member_id);
CREATE INDEX IF NOT EXISTS idx_logs_created_at ON public.logs(created_at DESC);

-- Başarı Mesajı
COMMENT ON TABLE public.gym_app_state IS 'BK Judo Academy ana veri deposu';
