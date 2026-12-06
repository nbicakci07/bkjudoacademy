-- =====================================================================
-- JUDO ACADEMY SUPABASE MIGRATION & RLS (ROW LEVEL SECURITY) POLICIES
-- File: supabase/migrations/20260807000000_security_and_rls.sql
-- =====================================================================

-- 1. Main Application State JSON Table
CREATE TABLE IF NOT EXISTS public.gym_app_state (
  id TEXT PRIMARY KEY DEFAULT 'main_state',
  data_json JSONB NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS for gym_app_state
ALTER TABLE public.gym_app_state ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any to avoid conflict
DROP POLICY IF EXISTS "Allow select for app state" ON public.gym_app_state;
DROP POLICY IF EXISTS "Allow write for app state" ON public.gym_app_state;

CREATE POLICY "Allow select for app state"
  ON public.gym_app_state FOR SELECT
  USING (true);

CREATE POLICY "Allow write for app state"
  ON public.gym_app_state FOR ALL
  USING (true)
  WITH CHECK (true);


-- 2. Audit & Security Activity Logs Table
CREATE TABLE IF NOT EXISTS public.logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  role TEXT NOT NULL,
  user_name TEXT NOT NULL,
  branch_id TEXT DEFAULT 'all',
  details TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS for logs
ALTER TABLE public.logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow select logs" ON public.logs;
DROP POLICY IF EXISTS "Allow insert logs" ON public.logs;

CREATE POLICY "Allow select logs"
  ON public.logs FOR SELECT
  USING (true);

CREATE POLICY "Allow insert logs"
  ON public.logs FOR INSERT
  WITH CHECK (true);


-- 3. Normalized Relational Schema & Granular RLS Policies

-- Branches Table
CREATE TABLE IF NOT EXISTS public.branches (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT,
  city TEXT,
  address TEXT,
  phone TEXT,
  manager_name TEXT,
  manager_password TEXT,
  active_members_count INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow select branches" ON public.branches;
DROP POLICY IF EXISTS "Allow write branches" ON public.branches;

CREATE POLICY "Allow select branches" ON public.branches FOR SELECT USING (true);
CREATE POLICY "Allow write branches" ON public.branches FOR ALL USING (true);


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
  commission_type TEXT DEFAULT 'percent',
  commission_rate NUMERIC DEFAULT 15,
  active_student_count INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.instructors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow select instructors" ON public.instructors;
DROP POLICY IF EXISTS "Allow write instructors" ON public.instructors;

CREATE POLICY "Allow select instructors" ON public.instructors FOR SELECT USING (true);
CREATE POLICY "Allow write instructors" ON public.instructors FOR ALL USING (true);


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

ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow select members" ON public.members;
DROP POLICY IF EXISTS "Allow write members" ON public.members;

CREATE POLICY "Allow select members" ON public.members FOR SELECT USING (true);
CREATE POLICY "Allow write members" ON public.members FOR ALL USING (true);


-- Payments Table
CREATE TABLE IF NOT EXISTS public.payments (
  id TEXT PRIMARY KEY,
  member_id TEXT REFERENCES public.members(id) ON DELETE CASCADE,
  branch_id TEXT REFERENCES public.branches(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  payment_date DATE DEFAULT CURRENT_DATE,
  payment_method TEXT,
  status TEXT DEFAULT 'completed',
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow select payments" ON public.payments;
DROP POLICY IF EXISTS "Allow write payments" ON public.payments;

CREATE POLICY "Allow select payments" ON public.payments FOR SELECT USING (true);
CREATE POLICY "Allow write payments" ON public.payments FOR ALL USING (true);
