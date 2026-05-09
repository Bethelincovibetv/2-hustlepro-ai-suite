# Personal Business Websites

Each user gets a premium, mobile-friendly website at `/w/:slug` — AI-designed from their business description, with products, services, bookings, and orders.

## What users get

- One-click "Build my website" — AI generates hero, about, brand colors, sections, SEO meta, and a hero image (Nano Banana) from their onboarding/business profile
- Manage up to **3 products** (with images, price, stock, "Order now" button) and **3 services** (with price, duration, "Book now" button)
- Public shareable link `yourapp.com/w/their-slug`, mobile-first responsive
- Built-in **booking system** for services (date + time + customer details)
- Built-in **order system** for products (qty + customer details + WhatsApp/email confirmation)
- Owner dashboard at `/my-website` to edit content, view orders & bookings, mark fulfilled
- SEO: per-site title/description/OG image, JSON-LD LocalBusiness schema

## Pages / routes

- `/my-website` — builder (edit hero, about, theme, products, services, contact, "AI Redesign" button = 5 credits)
- `/my-website/orders` — incoming orders list
- `/my-website/bookings` — incoming bookings list
- `/w/:slug` — public site (anyone can view)
- `/w/:slug/order/:productId` — order form
- `/w/:slug/book/:serviceId` — booking form

## Database (new tables)

- `user_websites` — user_id, slug (unique), business_name, tagline, about, hero_image_url, theme (jsonb: primary/accent/font), sections (jsonb), contact (whatsapp/email/phone/address), seo_title, seo_description, is_published
- `website_products` — website_id, name, description, price, image_url, stock, sort_order, is_active (max 3 enforced in UI + edge fn)
- `website_services` — website_id, name, description, price, duration_mins, image_url, sort_order, is_active (max 3)
- `website_orders` — website_id, product_id, customer_name, customer_phone, customer_email, quantity, total, note, status (new/fulfilled/cancelled)
- `website_bookings` — website_id, service_id, customer_name, customer_phone, customer_email, scheduled_for (timestamp), note, status

RLS: owners CRUD their own; public can SELECT published websites + active products/services + INSERT orders/bookings; owners view orders/bookings on their site.

## Edge function

- `website-design` — input: user_id. Pulls onboarding_data + existing website. Calls Lovable AI (gemini-2.5-flash) for copy (hero, about, sections, SEO, theme colors) + gemini image preview for hero image. Uploads image to `app-uploads/websites/{user_id}/hero.png`. Upserts `user_websites`. Cost: 5 credits.

## UI

- Builder uses sidebar tabs (Brand, Hero, About, Products, Services, Contact, SEO, Theme) — same pro mobile-app polish as sales builder
- Public site `/w/:slug` — clean hero, products grid, services grid, contact CTA, sticky mobile bottom bar with WhatsApp + Order/Book; uses website's theme colors via inline CSS vars
- Order/booking forms — minimal, single column, mobile-first; on submit play success sound, send WhatsApp deep link to owner
- Notification to owner via existing chat / notifications table when new order/booking arrives

## Sidebar additions

- "My Website" (owner) — links to `/my-website`
- Within owner's site: badges for new orders/bookings count

## Build order

1. Migration: 5 tables + RLS + slug uniqueness
2. Edge function `website-design`
3. `MyWebsitePage` builder + tabs
4. `WebsiteOrdersPage`, `WebsiteBookingsPage`
5. Public `WebsiteViewPage` at `/w/:slug` + Order/Book forms
6. Sidebar links + dashboard quick card
7. SEO meta + JSON-LD on public page

Files to add: `supabase/functions/website-design/index.ts`, `src/pages/MyWebsitePage.tsx`, `src/pages/WebsiteOrdersPage.tsx`, `src/pages/WebsiteBookingsPage.tsx`, `src/pages/WebsiteViewPage.tsx`, `src/pages/WebsiteOrderFormPage.tsx`, `src/pages/WebsiteBookingFormPage.tsx`. Edits: `App.tsx`, `AppLayout.tsx`, `DashboardPage.tsx`.
