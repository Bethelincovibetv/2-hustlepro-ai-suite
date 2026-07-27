// Per-user website sitemap. Returns real XML with the right Content-Type so
// site owners can drop this URL into Google Search Console.
// Usage: /functions/v1/website-sitemap?slug=<user-website-slug>

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const slug = url.searchParams.get("slug");
    if (!slug) return new Response("Missing slug", { status: 400, headers: corsHeaders });

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: site } = await supabase
      .from("user_websites")
      .select("id, slug, is_published, updated_at")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();

    if (!site) {
      return new Response("Site not found", { status: 404, headers: corsHeaders });
    }

    const [{ data: products }, { data: services }] = await Promise.all([
      supabase.from("website_products").select("id, updated_at").eq("website_id", site.id).eq("is_active", true),
      supabase.from("website_services").select("id, updated_at").eq("website_id", site.id).eq("is_active", true),
    ]);

    // Callers set the origin explicitly (?origin=https://foo.com) if they want
    // absolute URLs pointing at a custom domain. Otherwise we use the request
    // origin as a best-effort fallback.
    const origin = url.searchParams.get("origin") || url.origin;
    const base = `${origin.replace(/\/$/, "")}/w/${slug}`;

    const urls: string[] = [];
    urls.push(entry(base, site.updated_at, "1.0"));
    (products || []).forEach((p: any) => urls.push(entry(`${base}/order/${p.id}`, p.updated_at, "0.7")));
    (services || []).forEach((s: any) => urls.push(entry(`${base}/book/${s.id}`, s.updated_at, "0.7")));

    const xml = [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
      ...urls,
      `</urlset>`,
    ].join("\n");

    return new Response(xml, {
      headers: { ...corsHeaders, "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
    });
  } catch (e) {
    console.error("website-sitemap error", e);
    return new Response("Error", { status: 500, headers: corsHeaders });
  }
});

function entry(loc: string, lastmod?: string | null, priority = "0.5") {
  const parts = [`  <url>`, `    <loc>${loc}</loc>`];
  if (lastmod) parts.push(`    <lastmod>${new Date(lastmod).toISOString()}</lastmod>`);
  parts.push(`    <priority>${priority}</priority>`, `  </url>`);
  return parts.join("\n");
}