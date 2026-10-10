# Autonomous AI & Sales Funnel Builder Integration Plan

Deeply connect the Autonomous AI agent with HustlePro's existing Sales Funnel Builder (`SalesPageBuilderPage.tsx`) and public sales renderer (`SalesPageView.tsx`), establishing a seamless two-way workflow and leveraging all existing sales funnel engine capabilities.

---

## 1. Problem Diagnosis & Architecture

### Identified Gaps:
1. **Isolated Funnel Creation**: The Autonomous Agent was creating simplified copy and omitting critical builder features:
   - Funnel templates (`warriorplus`, `modern`, `elegant`, `minimal`).
   - AI visual mockup packages, proof screenshots, and verified reviewer avatars.
   - Paystack public key injection and instant digital product access delivery link.
   - YouTube video embeds and urgency countdowns.
2. **Missing Two-Way Linkage**: Users could view the funnel at `/sales/:slug` but could not click directly into the existing Sales Funnel Builder (`/tools/sales-page`) to fine-tune copy, swap mockups, or customize layout.
3. **No Edit/Import Parameter in Builder**: `SalesPageBuilderPage.tsx` did not support `useSearchParams` (`?edit=:slug`), so navigating from the Autonomous Agent opened a blank form rather than loading the existing funnel.

---

## 2. Proposed Implementation

### A. Deep Two-Way Sync in Sales Funnel Builder (`SalesPageBuilderPage.tsx`)
- Add `useSearchParams` hook to detect `?edit=<slug>` or `?load=<slug>`.
- Load full funnel details from `sales_pages` table (with fallback to local storage):
  - Product Name, Description, Price, Template (`warriorplus`, `modern`, etc.).
  - Hero headline, subheadline, problem agitation, solution breakdown, features, FAQs, testimonials.
  - Creative pack assets: hero image, mockup images, proof screenshots, reviewer avatars.
  - Paystack key, digital product toggle, product access delivery link, and YouTube URLs.
- Provide clear UI indicator: "Editing Funnel: [slug]" with "Update Live Funnel" button to save updates back to the same database record and slug without creating broken duplicates.
- Allow 1-click return to Autonomous Agent (`/autonomous-agent`).

### B. Autonomous Agent Funnel Engine Upgrade (`AutonomousAgentPage.tsx`)
- **Direct Template Integration**: Allow selecting default funnel template (WarriorPlus High-Converting, Modern Clean, Elegant Luxury, Minimal) in settings, with automatic smart matching based on product niche.
- **AI Visual Mockups & Proof Generation**:
  - Integrate visual mockups, social proof screenshots, and reviewer avatars directly into the generated funnel data.
  - Leverage user's Paystack public key from `profiles` and auto-configure instantaneous digital delivery link.
- **Rich Schema Persistence**:
  - Save full database record to `sales_pages` containing `template`, `mockup_images`, `proof_screenshots`, `reviewer_avatars`, `youtube_url`, `secondary_youtube_url`, `is_digital_product: true`, `paystack_public_key`, `product_access_link`, `cta_text`, `features`, `faq`, and `testimonials`.
- **Direct Funnel Actions**:
  - Add **"Edit in Sales Funnel Builder"** button (`/tools/sales-page?edit=${slug}`) directly on each funnel card and in the modal view.
  - Add **"Live Preview"** link (`/sales/${slug}`).
  - Add **"Copy Public Link"** action.
  - Display template badge (e.g. `WarriorPlus High-Converting` vs `Modern Clean`), Paystack status badge, and mockup package count.

### C. Live Sales Page Experience (`SalesPageView.tsx`)
- Ensure all templates (`warriorplus`, `modern`, `elegant`, `minimal`) render seamlessly with:
  - Urgency countdown timers (`CountdownTimer.tsx`).
  - Animated conversion counters (`AnimatedCounter.tsx`).
  - Sticky mobile CTA buttons (`StickyMobileCTA.tsx`).
  - Paystack instant payment modal with immediate digital file delivery redirect.
  - YouTube explainer video embed and proof gallery.

---

## 3. Verification & Testing
1. **Autonomous Generation**: Run autonomous cycle in `/autonomous-agent`, verify funnel created with chosen template (e.g., WarriorPlus), mockups, proof screenshots, and Paystack integration.
2. **Two-Way Sync**: Click "Edit in Funnel Builder" from the Autonomous Agent; verify `/tools/sales-page?edit=...` pre-fills all fields perfectly.
3. **Save/Update**: Edit a field in the builder, click "Update Live Funnel", and verify changes update on `/sales/:slug`.
4. **Build & Lint Verification**: Run `compile_applet` and `lint_applet` to ensure zero compilation or runtime errors.
