// Generates public/sitemap.xml with static routes + all approved businesses,
// published user websites, published linktrees, and public sales pages.
import { writeFileSync } from "fs";
import { resolve } from "path";
import { createClient } from "@supabase/supabase-js";

// TODO: replace with the project URL once a name or custom domain is set.
const BASE_URL = "";

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || "";
const SUPABASE_ANON = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || "";

interface Entry { path: string; changefreq?: string; priority?: string }

const staticEntries: Entry[] = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/tools", changefreq: "weekly", priority: "0.8" },
  { path: "/businesses", changefreq: "daily", priority: "0.9" },
  { path: "/collabs", changefreq: "weekly", priority: "0.7" },
  { path: "/store", changefreq: "weekly", priority: "0.7" },
  { path: "/vendors", changefreq: "weekly", priority: "0.6" },
  { path: "/community", changefreq: "daily", priority: "0.7" },
  { path: "/docs", changefreq: "monthly", priority: "0.5" },
  { path: "/privacy", changefreq: "yearly", priority: "0.3" },
  { path: "/terms", changefreq: "yearly", priority: "0.3" },
];

async function collect(): Promise<Entry[]> {
  const entries = [...staticEntries];
  if (!SUPABASE_URL || !SUPABASE_ANON) return entries;
  try {
    const supa = createClient(SUPABASE_URL, SUPABASE_ANON);
    const [b, w, l, s] = await Promise.all([
      supa.from("business_listings").select("slug").eq("is_approved", true).eq("is_active", true),
      supa.from("user_websites").select("slug").eq("is_published", true),
      supa.from("linktree_pages").select("slug").eq("is_published", true),
      supa.from("sales_pages").select("slug").eq("is_published", true),
    ]);
    (b.data || []).forEach((r: any) => r.slug && entries.push({ path: `/businesses/${r.slug}`, changefreq: "weekly", priority: "0.7" }));
    (w.data || []).forEach((r: any) => r.slug && entries.push({ path: `/w/${r.slug}`, changefreq: "weekly", priority: "0.7" }));
    (l.data || []).forEach((r: any) => r.slug && entries.push({ path: `/l/${r.slug}`, changefreq: "weekly", priority: "0.6" }));
    (s.data || []).forEach((r: any) => r.slug && entries.push({ path: `/s/${r.slug}`, changefreq: "weekly", priority: "0.6" }));
  } catch (e) {
    console.warn("sitemap: dynamic collection failed —", (e as Error).message);
  }
  return entries;
}

function build(entries: Entry[]): string {
  const urls = entries.map(e => [
    "  <url>",
    `    <loc>${BASE_URL}${e.path}</loc>`,
    e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
    e.priority ? `    <priority>${e.priority}</priority>` : null,
    "  </url>",
  ].filter(Boolean).join("\n"));
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...urls,
    `</urlset>`,
  ].join("\n");
}

(async () => {
  const entries = await collect();
  writeFileSync(resolve("public/sitemap.xml"), build(entries));
  console.log(`sitemap.xml written (${entries.length} entries)`);
})();