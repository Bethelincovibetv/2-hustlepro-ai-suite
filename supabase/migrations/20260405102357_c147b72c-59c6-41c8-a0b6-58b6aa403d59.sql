
-- Ad network settings (singleton table)
CREATE TABLE public.ad_network_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  api_key text DEFAULT '',
  auto_approve boolean DEFAULT false,
  is_active boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ad_network_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage ad network settings"
  ON public.ad_network_settings FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Allow authenticated users to read settings (needed to fetch API key for ad display)
CREATE POLICY "Authenticated users can view ad network settings"
  ON public.ad_network_settings FOR SELECT
  TO authenticated
  USING (true);

-- Allow anon to read (for public pages showing ads)
CREATE POLICY "Anon can view ad network settings"
  ON public.ad_network_settings FOR SELECT
  TO anon
  USING (true);

-- Insert default row
INSERT INTO public.ad_network_settings (api_key, auto_approve, is_active) VALUES ('', false, true);

-- Trigger for updated_at
CREATE TRIGGER update_ad_network_settings_updated_at
  BEFORE UPDATE ON public.ad_network_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
