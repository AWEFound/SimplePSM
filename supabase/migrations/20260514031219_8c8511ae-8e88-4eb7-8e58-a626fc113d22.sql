
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.current_company_id() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_company_id() TO authenticated;

DROP POLICY IF EXISTS "anyone authed can create company" ON public.companies;
CREATE POLICY "users with no company can create one" ON public.companies
  FOR INSERT TO authenticated
  WITH CHECK (public.current_company_id() IS NULL);
