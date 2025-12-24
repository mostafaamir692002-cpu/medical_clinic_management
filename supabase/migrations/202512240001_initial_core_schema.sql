-- Migration: 20251224_0001_initial_core_schema.sql
-- Description: Core tables for Al-Khubara Clinic (Branches, Users, Patients, Appointments, Visits, Procedures, Invoices)

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. BRANCHES
CREATE TABLE IF NOT EXISTS branches (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  location text,
  phone text,
  approval_threshold_amount numeric DEFAULT 0, -- For auto-approvals/limits
  approval_threshold_pct numeric DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 2. PROFILES (Extending Supabase Auth)
-- Note: 'users' table is often reserved or confusing with auth.users. We will use 'profiles' generally, 
-- but the previous migration referenced 'users'. To maintain compatibility with the 'approvals' migration
-- that references 'users', we will create a public 'users' table that mirrors auth.users.
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE,
  full_name text,
  role text NOT NULL CHECK (role IN ('admin', 'branch_manager', 'doctor', 'reception', 'accountant', 'nurse')),
  branch_id uuid REFERENCES branches(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 3. PATIENTS
CREATE TABLE IF NOT EXISTS patients (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name text NOT NULL,
  phone text UNIQUE,
  national_id text,
  date_of_birth date,
  gender text CHECK (gender IN ('male', 'female')),
  address text,
  medical_history text,
  allergies text,
  branch_id uuid REFERENCES branches(id), -- If patients are branch-specific
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 4. APPOINTMENTS
CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id uuid REFERENCES patients(id) ON DELETE CASCADE,
  doctor_id uuid REFERENCES users(id),
  branch_id uuid REFERENCES branches(id),
  appointment_date timestamptz NOT NULL,
  status text DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'arrived', 'completed', 'cancelled', 'no_show')),
  type text DEFAULT 'consultation',
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 5. VISITS ( The Core Encounter )
CREATE TABLE IF NOT EXISTS visits (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id uuid REFERENCES patients(id) ON DELETE CASCADE,
  doctor_id uuid REFERENCES users(id),
  branch_id uuid REFERENCES branches(id),
  appointment_id uuid REFERENCES appointments(id),
  status text DEFAULT 'in_progress' CHECK (status IN ('waiting', 'in_progress', 'payment_pending', 'completed', 'cancelled')),
  check_in_time timestamptz DEFAULT now(),
  check_out_time timestamptz,
  
  -- Clinical Data
  chief_complaint text,
  history_of_present_illness text,
  vitals jsonb, -- { bp: "120/80", temp: 37, weight: 70 }
  diagnosis text,
  doctor_notes text,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 6. SERVICES / PROCEDURES CATALOG
CREATE TABLE IF NOT EXISTS service_catalog (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  code text UNIQUE,
  base_price numeric NOT NULL DEFAULT 0,
  category text, -- 'consultation', 'procedure', 'lab', 'physio'
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- 7. VISIT PROCEDURES (Items ordered during a visit)
CREATE TABLE IF NOT EXISTS visits_procedures (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  visit_id uuid REFERENCES visits(id) ON DELETE CASCADE,
  service_id uuid REFERENCES service_catalog(id),
  name text NOT NULL, -- Snapshot of name
  price numeric NOT NULL, -- Snapshot of price
  quantity integer DEFAULT 1,
  
  -- Adjustments
  discount_amount numeric DEFAULT 0,
  is_free boolean DEFAULT false,
  
  -- Approval linkage
  approval_status text DEFAULT 'approved' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  approval_id uuid, -- Link to approvals table if needed
  
  doctor_id uuid REFERENCES users(id), -- Who performed/ordered it
  notes text,
  
  created_at timestamptz DEFAULT now()
);

-- 8. INVOICES
CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  visit_id uuid REFERENCES visits(id),
  patient_id uuid REFERENCES patients(id),
  branch_id uuid REFERENCES branches(id),
  
  total_amount numeric NOT NULL DEFAULT 0,
  discount_amount numeric DEFAULT 0,
  tax_amount numeric DEFAULT 0,
  final_amount numeric NOT NULL DEFAULT 0,
  
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'issued', 'paid', 'partially_paid', 'void')),
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 9. PAYMENTS
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id uuid REFERENCES invoices(id) ON DELETE CASCADE,
  amount numeric NOT NULL,
  method text CHECK (method IN ('cash', 'card', 'insurance', 'transfer')),
  reference_no text,
  recorded_by uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now()
);

-- ROW LEVEL SECURITY (RLS) BASICS
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

-- Simple Policies (Open for Phase 2, Tighten in Phase 5)
-- ALLOW ALL for authenticated users for now to facilitate development, 
-- except specifics where needed.
CREATE POLICY "Authenticated users can view branches" ON branches FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can view profiles" ON users FOR SELECT TO authenticated USING (true);

-- Patients: All staff can view/create
CREATE POLICY "Staff can view all patients" ON patients FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff can insert patients" ON patients FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Staff can update patients" ON patients FOR UPDATE TO authenticated USING (true);

-- Visits: All staff can view
CREATE POLICY "Staff can view visits" ON visits FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff can insert visits" ON visits FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Staff can update visits" ON visits FOR UPDATE TO authenticated USING (true);

-- Utility Function to handle new user signup -> public.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (id, full_name, role, username)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', 'doctor', new.email); -- Default to doctor for dev
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for Auth
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
