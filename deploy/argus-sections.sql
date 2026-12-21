-- Existing sites need these values before editors can save Argus sections.
DO $$
BEGIN
  IF to_regtype('public.enum_site_settings_sections_target') IS NOT NULL THEN
    ALTER TYPE public.enum_site_settings_sections_target ADD VALUE IF NOT EXISTS 'argus';
    ALTER TYPE public.enum_site_settings_sections_target ADD VALUE IF NOT EXISTS 'developers/argus';
  END IF;
  IF to_regtype('prism.enum_site_settings_sections_target') IS NOT NULL THEN
    ALTER TYPE prism.enum_site_settings_sections_target ADD VALUE IF NOT EXISTS 'argus';
    ALTER TYPE prism.enum_site_settings_sections_target ADD VALUE IF NOT EXISTS 'developers/argus';
  END IF;
END $$;
