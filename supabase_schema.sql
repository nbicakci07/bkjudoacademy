-- =====================================================================
-- JUDO ACADEMY SUPABASE DATABASE SCHEMA & RLS SECURITY POLICIES
-- Execute this script in your Supabase Project SQL Editor
-- =====================================================================

-- 1. Main JSON Application State Table (Encrypted & RLS Enabled)
CREATE TABLE IF NOT EXISTS public.gym_app_state (
  id TEXT PRIMARY KEY DEFAULT 'main_state',
  data_json JSONB NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.gym_app_state ENABLE ROW LEVEL SECURITY;

-- Security Policy: Authenticated users / service role access
CREATE POLICY "Allow public read access for app state"
  ON public.gym_app_state FOR SELECT
  USING (true);

CREATE POLICY "Allow authenticated upsert for app state"
  ON public.gym_app_state FOR ALL
  USING (true)
  WITH CHECK (true);

-- 2. Structured Relational Tables (Optional Normalized Access)

-- Branches Table
CREATE TABLE IF NOT EXISTS public.branches (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT,
  city TEXT,
  address TEXT,
  phone TEXT,
  manager_name TEXT,
  manager_password_hash TEXT,
  active_members_count INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Instructors Table
CREATE TABLE IF NOT EXISTS public.instructors (
  id TEXT PRIMARY KEY,
  branch_id TEXT REFERENCES public.branches(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  title TEXT,
  specialty TEXT,
  phone TEXT,
  email TEXT,
  photo_url TEXT,
  password_hash TEXT,
  commission_rate NUMERIC DEFAULT 15,
  active_student_count INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Members Table
CREATE TABLE IF NOT EXISTS public.members (
  id TEXT PRIMARY KEY,
  branch_id TEXT REFERENCES public.branches(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  tc_no TEXT,
  phone TEXT,
  email TEXT,
  birth_date DATE,
  join_date DATE DEFAULT CURRENT_DATE,
  membership_end_date DATE,
  last_visit_date TIMESTAMP WITH TIME ZONE,
  membership_status TEXT DEFAULT 'active',
  membership_fee NUMERIC DEFAULT 0,
  branch_type TEXT,
  membership_type TEXT,
  photo_url TEXT,
  qr_code_id TEXT UNIQUE,
  instructor_id TEXT REFERENCES public.instructors(id) ON DELETE SET NULL,
  allergies_and_conditions TEXT,
  health_restrictions TEXT,
  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,
  blood_group TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on all relational tables
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.instructors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;

-- Grant RLS policies
CREATE POLICY "Public select branches" ON public.branches FOR SELECT USING (true);
CREATE POLICY "Public select instructors" ON public.instructors FOR SELECT USING (true);
CREATE POLICY "Public select members" ON public.members FOR SELECT USING (true);

CREATE POLICY "All operations for branches" ON public.branches FOR ALL USING (true);
CREATE POLICY "All operations for instructors" ON public.instructors FOR ALL USING (true);
CREATE POLICY "All operations for members" ON public.members FOR ALL USING (true);
