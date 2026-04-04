
-- Dashboard sliders table
CREATE TABLE public.dashboard_sliders (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  image_url text NOT NULL,
  title text,
  description text,
  link_url text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.dashboard_sliders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active sliders" ON public.dashboard_sliders FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage sliders" ON public.dashboard_sliders FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_sliders_updated_at BEFORE UPDATE ON public.dashboard_sliders FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Vendor upgrade settings
CREATE TABLE public.vendor_upgrade_settings (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  credit_cost integer NOT NULL DEFAULT 50
);

ALTER TABLE public.vendor_upgrade_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view upgrade settings" ON public.vendor_upgrade_settings FOR SELECT USING (true);
CREATE POLICY "Admins can manage upgrade settings" ON public.vendor_upgrade_settings FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

INSERT INTO public.vendor_upgrade_settings (credit_cost) VALUES (50);
