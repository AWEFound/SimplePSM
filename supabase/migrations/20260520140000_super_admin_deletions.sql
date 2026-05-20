-- Super Admin Secure Deletion RPC Functions
-- Runs with SECURITY DEFINER to bypass RLS and delete users from auth.users securely.

CREATE OR REPLACE FUNCTION public.delete_company_by_super_admin(target_company_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  -- Verify the caller is an authenticated super_admin
  IF NOT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() AND role = 'super_admin'
  ) THEN
    RAISE EXCEPTION 'Unauthorized: Only platform super_admins can perform company deletions.';
  END IF;

  -- Perform the cascade-safe delete on public.companies
  DELETE FROM public.companies WHERE id = target_company_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_user_by_super_admin(target_user_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  -- Verify the caller is an authenticated super_admin
  IF NOT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() AND role = 'super_admin'
  ) THEN
    RAISE EXCEPTION 'Unauthorized: Only platform super_admins can perform user account deletions.';
  END IF;

  -- Prevent the calling super_admin from accidentally deleting themselves
  IF target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'Unauthorized: Safety trigger: You cannot delete your own super_admin account.';
  END IF;

  -- Delete from auth.users (cascades to public.profiles, user_roles, wallets, etc. automatically)
  DELETE FROM auth.users WHERE id = target_user_id;
END;
$$;

-- Grant execution permission on these functions to authenticated users
GRANT EXECUTE ON FUNCTION public.delete_company_by_super_admin(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_user_by_super_admin(UUID) TO authenticated;
