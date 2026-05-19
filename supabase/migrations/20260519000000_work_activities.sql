CREATE TABLE public.work_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  staff_id UUID NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  category VARCHAR(50) NOT NULL DEFAULT 'other',
  hours_spent DECIMAL(4,2) NOT NULL DEFAULT 1.0,
  logged_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.work_activities ENABLE ROW LEVEL SECURITY;

-- Select policy: staff can read their own activities
CREATE POLICY "Staff read own activities" ON public.work_activities
  FOR SELECT TO authenticated
  USING (staff_id IN (SELECT id FROM public.staff WHERE user_id = auth.uid()));

-- Insert policy: staff can insert their own activities
CREATE POLICY "Staff insert own activities" ON public.work_activities
  FOR INSERT TO authenticated
  WITH CHECK (
    staff_id IN (SELECT id FROM public.staff WHERE user_id = auth.uid())
    AND company_id IN (SELECT company_id FROM public.staff WHERE user_id = auth.uid())
  );

-- Update policy: staff can update their own activities
CREATE POLICY "Staff update own activities" ON public.work_activities
  FOR UPDATE TO authenticated
  USING (staff_id IN (SELECT id FROM public.staff WHERE user_id = auth.uid()))
  WITH CHECK (staff_id IN (SELECT id FROM public.staff WHERE user_id = auth.uid()));

-- Delete policy: staff can delete their own activities
CREATE POLICY "Staff delete own activities" ON public.work_activities
  FOR DELETE TO authenticated
  USING (staff_id IN (SELECT id FROM public.staff WHERE user_id = auth.uid()));

-- HR/Admin read policy: can read all activities in their company
CREATE POLICY "HR/Admin read company activities" ON public.work_activities
  FOR SELECT TO authenticated
  USING (
    company_id IN (SELECT company_id FROM public.profiles WHERE id = auth.uid())
    AND (
      public.has_role(auth.uid(), 'admin'::public.app_role) 
      OR public.has_role(auth.uid(), 'hr'::public.app_role)
    )
  );

-- Performance Indexes
CREATE INDEX idx_work_activities_company_date ON public.work_activities (company_id, logged_date);
CREATE INDEX idx_work_activities_staff_date ON public.work_activities (staff_id, logged_date);
