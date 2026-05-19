-- Update handle_new_user() trigger function to automatically make this specific email a super_admin!
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Insert into profiles
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)))
  ON CONFLICT (id) DO UPDATE 
  SET email = EXCLUDED.email, 
      full_name = COALESCE(EXCLUDED.full_name, profiles.full_name);
  
  -- If this specific email signs up, automatically give them the super_admin role!
  IF NEW.email = 'orohuedwin@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'super_admin')
    ON CONFLICT DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$;
