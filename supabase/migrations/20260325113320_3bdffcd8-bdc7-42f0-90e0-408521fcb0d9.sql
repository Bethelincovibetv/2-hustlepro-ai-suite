
-- Functions for incrementing ad impressions and clicks
CREATE OR REPLACE FUNCTION public.increment_ad_impressions(ad_id UUID)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE ad_campaigns SET impressions = impressions + 1 WHERE id = ad_id;
$$;

CREATE OR REPLACE FUNCTION public.increment_ad_clicks(ad_id UUID)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE ad_campaigns SET clicks = clicks + 1 WHERE id = ad_id;
$$;
