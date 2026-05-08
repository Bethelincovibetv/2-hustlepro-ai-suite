# Plan: Community Images, Sales Page Long-Form + AI Visuals, Admin Chat & Polish

## 1. Community Posts with Images

- Add `image_url` column to `community_posts` (migration).
- Update community composer to allow image upload to the existing `app-uploads` bucket (folder `community/`).
- Render image inside post card (rounded, lazy-loaded, click to open lightbox).

## 2. Sales Page — Long-Form "Warrior Plus" Style + AI Visuals

Schema additions to `sales_pages`:

- `content_blocks jsonb` — ordered array of `{ type: 'text'|'image'|'video'|'mockup'|'proof', value, caption }` so each section can have its own image and a second YouTube video can live in another block.
- `mockup_images text[]` — AI-generated product mockup shots.
- `proof_screenshots text[]` — AI-generated chat / payment / review screenshots.
- `reviewer_avatars jsonb` — `[{ name, role, avatar_url, quote, source: 'ai'|'upload' }]`.
- `secondary_youtube_url text` — second video embed.

Builder UI (`SalesPageBuilderPage.tsx`):

- New tabbed sections: Hero, Story, Features, Mockups, Proof, Reviewers, FAQ, Videos, CTA.
- Each section: choose **Upload** or **AI Generate**.
- "AI Design Everything" master button → calls edge fn once and fills hero, mockups (3), proof screenshots (3), and 4 Nigerian reviewer photos with quotes.

Edge function `sales-page-creative` (new):

- Uses `google/gemini-2.5-flash-image` (Nano Banana).
- Generates per request: product hero, lifestyle mockup, phone-frame mockup, dashboard mockup, WhatsApp chat proof screenshot, payment alert screenshot, review screenshot, and 4 Nigerian reviewer headshots with realistic names. Uploads each to `app-uploads/sales-creatives/{user_id}/{uuid}.png` and returns URLs. Costs 5 credits total (debited via existing wallet pattern).

Public sales page view (`SalesPageView.tsx`):

- Render long-form layout block-by-block with anchor nav on desktop.
- Reviewer cards with avatar grid, proof gallery section, mockup hero strip, second YouTube embedded after features.

## 3. Success Sound on Sales Page Creation

- Add small `success.mp3` to `public/sounds/`.
- Play via `new Audio('/sounds/success.mp3').play()` after successful save+publish in builder, plus toast.

## 4. Admin Chat System

- Reuse existing `chat_messages` table.
- Add `is_admin_thread boolean` (or detect by receiver having admin role).
- New page `src/pages/AdminChatPage.tsx` inside `AdminLayout`: list of all user threads, unread badge, open thread → message panel (reuses `ChatPage` UI patterns).
- Add "Contact Support" entry in user sidebar that opens `/chat?to={firstAdminUserId}` — fetch first admin user_id via a small RPC `get_support_admin_id()`.
- Notification: when an admin receives a new message, insert a `notifications` row OR rely on realtime `chat_messages` subscription in `AdminLayout` to show toast + play `notify.mp3` and update bell badge.
- Sound: small `notify.mp3` played on incoming admin message.

## 5. Admin Portal UI Polish (pro mobile-app feel)

- Tighten `AdminLayout`: sticky top bar with title + search, collapsible sidebar with grouped sections (Overview, Users, Content, Commerce, Community, Chat, Settings), iOS-style cards, consistent `space-y-6` rhythm, larger tap targets on mobile (44px min), bottom safe-area padding.
- Replace ad-hoc tables with shadcn `Table` + sticky headers, status pills, and skeleton loaders.
- Add quick-stat cards row at top of `/admin` overview (users, sales pages, ads pending, unread admin chats).

## Technical Details

```text
Files to add:
  supabase/functions/sales-page-creative/index.ts
  src/pages/AdminChatPage.tsx
  src/components/sales/SalesBlockRenderer.tsx
  public/sounds/success.mp3
  public/sounds/notify.mp3

Files to edit:
  src/pages/tools/SalesPageBuilderPage.tsx  (tabs, AI master button, sound)
  src/pages/SalesPageView.tsx               (block renderer, mockups, proof, reviewers, 2nd video)
  src/pages/CommunityPage.tsx               (image upload + render)
  src/pages/ChatPage.tsx                    (reuse for admin)
  src/components/layout/AdminLayout.tsx     (polish + chat nav + realtime listener)
  src/components/layout/AppLayout.tsx       (Contact Support link)
  src/App.tsx                               (admin chat route)

Migrations:
  - alter community_posts add image_url
  - alter sales_pages add content_blocks, mockup_images, proof_screenshots, reviewer_avatars, secondary_youtube_url
  - rpc get_support_admin_id()
```

Build order: migrations → edge function → sales builder + view → community images → admin chat + polish → sounds.

All user to create status like Facebook stories all user connect in chat us