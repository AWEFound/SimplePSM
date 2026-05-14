
-- Roles enum
CREATE TYPE public.app_role AS ENUM ('admin', 'hr', 'staff');
CREATE TYPE public.checkin_type AS ENUM ('in', 'out');
CREATE TYPE public.checkin_status AS ENUM ('on_time', 'late', 'absent', 'early');

-- Companies
CREATE TABLE public.companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID REFERENCES public.companies(id) ON DELETE SET NULL,
  full_name TEXT,
  avatar_url TEXT,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- User roles (separate table per security best practice)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role, company_id)
);

-- Has-role helper (SECURITY DEFINER avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE OR REPLACE FUNCTION public.current_company_id()
RETURNS UUID
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT company_id FROM public.profiles WHERE id = auth.uid()
$$;

-- Departments
CREATE TABLE public.departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Staff
CREATE TABLE public.staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  employee_code TEXT,
  email TEXT,
  phone TEXT,
  photo_url TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Check-ins
CREATE TABLE public.check_ins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  staff_id UUID NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
  type public.checkin_type NOT NULL DEFAULT 'in',
  status public.checkin_status NOT NULL DEFAULT 'on_time',
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  gps_lat DOUBLE PRECISION,
  gps_lng DOUBLE PRECISION,
  snapshot_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_checkins_company_time ON public.check_ins (company_id, occurred_at DESC);
CREATE INDEX idx_checkins_staff_time ON public.check_ins (staff_id, occurred_at DESC);

-- Telegram settings
CREATE TABLE public.telegram_settings (
  company_id UUID PRIMARY KEY REFERENCES public.companies(id) ON DELETE CASCADE,
  hr_group_id TEXT,
  alert_group_id TEXT,
  notify_realtime BOOLEAN NOT NULL DEFAULT true,
  notify_daily_summary BOOLEAN NOT NULL DEFAULT true,
  notify_monthly_report BOOLEAN NOT NULL DEFAULT true,
  notify_absences BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Reports
CREATE TABLE public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  period TEXT NOT NULL,
  pdf_url TEXT,
  xlsx_url TEXT,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telegram_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- Companies policies
CREATE POLICY "members can view their company" ON public.companies
  FOR SELECT TO authenticated USING (id = public.current_company_id());
CREATE POLICY "anyone authed can create company" ON public.companies
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "admins can update their company" ON public.companies
  FOR UPDATE TO authenticated USING (id = public.current_company_id() AND public.has_role(auth.uid(), 'admin'));

-- Profiles policies
CREATE POLICY "view own or same-company profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR company_id = public.current_company_id());
CREATE POLICY "users update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (id = auth.uid());
CREATE POLICY "users insert own profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (id = auth.uid());

-- User roles policies
CREATE POLICY "view own roles or admin sees company" ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR (company_id = public.current_company_id() AND public.has_role(auth.uid(), 'admin')));
CREATE POLICY "admins manage company roles" ON public.user_roles
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') AND company_id = public.current_company_id())
  WITH CHECK (public.has_role(auth.uid(), 'admin') AND company_id = public.current_company_id());
CREATE POLICY "users insert own initial role" ON public.user_roles
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- Departments policies
CREATE POLICY "company members view departments" ON public.departments
  FOR SELECT TO authenticated USING (company_id = public.current_company_id());
CREATE POLICY "admins/hr manage departments" ON public.departments
  FOR ALL TO authenticated
  USING (company_id = public.current_company_id() AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr')))
  WITH CHECK (company_id = public.current_company_id() AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr')));

-- Staff policies
CREATE POLICY "company members view staff" ON public.staff
  FOR SELECT TO authenticated USING (company_id = public.current_company_id());
CREATE POLICY "admins/hr manage staff" ON public.staff
  FOR ALL TO authenticated
  USING (company_id = public.current_company_id() AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr')))
  WITH CHECK (company_id = public.current_company_id() AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr')));

-- Check-ins policies
CREATE POLICY "company members view check-ins" ON public.check_ins
  FOR SELECT TO authenticated USING (company_id = public.current_company_id());
CREATE POLICY "company members record check-ins" ON public.check_ins
  FOR INSERT TO authenticated WITH CHECK (company_id = public.current_company_id());
CREATE POLICY "admins/hr update check-ins" ON public.check_ins
  FOR UPDATE TO authenticated
  USING (company_id = public.current_company_id() AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr')));

-- Telegram settings policies
CREATE POLICY "company members view telegram settings" ON public.telegram_settings
  FOR SELECT TO authenticated USING (company_id = public.current_company_id());
CREATE POLICY "admins manage telegram settings" ON public.telegram_settings
  FOR ALL TO authenticated
  USING (company_id = public.current_company_id() AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (company_id = public.current_company_id() AND public.has_role(auth.uid(), 'admin'));

-- Reports policies
CREATE POLICY "company members view reports" ON public.reports
  FOR SELECT TO authenticated USING (company_id = public.current_company_id());
CREATE POLICY "admins/hr manage reports" ON public.reports
  FOR ALL TO authenticated
  USING (company_id = public.current_company_id() AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr')))
  WITH CHECK (company_id = public.current_company_id() AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr')));

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)));
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.check_ins;

-- Storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES
  ('snapshots', 'snapshots', false),
  ('reports', 'reports', false);

CREATE POLICY "company members read snapshots" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'snapshots');
CREATE POLICY "authed upload snapshots" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'snapshots');
CREATE POLICY "company members read reports" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'reports');
CREATE POLICY "authed upload reports" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'reports');
