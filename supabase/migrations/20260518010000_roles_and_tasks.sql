-- Add super_admin role to the app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'super_admin';

-- Tasks Table for Staff Daily Task Management
CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
  staff_id UUID NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'completed'
  due_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

-- Tasks Policies
CREATE POLICY "company members view tasks" ON public.tasks
  FOR SELECT TO authenticated USING (company_id = public.current_company_id());

CREATE POLICY "staff manage own tasks" ON public.tasks
  FOR ALL TO authenticated
  USING (
    company_id = public.current_company_id() AND 
    (
      staff_id IN (SELECT id FROM public.staff WHERE user_id = auth.uid()) OR 
      public.has_role(auth.uid(), 'admin') OR 
      public.has_role(auth.uid(), 'hr')
    )
  )
  WITH CHECK (
    company_id = public.current_company_id() AND 
    (
      staff_id IN (SELECT id FROM public.staff WHERE user_id = auth.uid()) OR 
      public.has_role(auth.uid(), 'admin') OR 
      public.has_role(auth.uid(), 'hr')
    )
  );

-- Super admin bypass policies
CREATE POLICY "super admin view everything in companies" ON public.companies
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "super admin view all profiles" ON public.profiles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'super_admin'));
