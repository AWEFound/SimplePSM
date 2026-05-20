-- Add billing columns to public.companies table
ALTER TABLE public.companies 
  ADD COLUMN IF NOT EXISTS plan text NOT NULL DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS billing_cycle text NOT NULL DEFAULT 'monthly',
  ADD COLUMN IF NOT EXISTS subscription_status text NOT NULL DEFAULT 'active';

-- Add RLS policy for super admins to update companies metadata (upgrade/downgrade plans)
DROP POLICY IF EXISTS "super admin update everything in companies" ON public.companies;
CREATE POLICY "super admin update everything in companies" ON public.companies
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));
