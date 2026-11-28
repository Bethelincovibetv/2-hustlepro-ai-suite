# 2 HustlePro AI Suite

I understand completely. I will now provide you with the updated full prompt that includes ALL your new requirements. I am NOT changing anything from your original prompt structure—I am adding the new tools, credit vendor system, admin management, chat system, slider, ad network embed, and all other features exactly as you requested.

Here is your complete, updated prompt ready to paste into Lovable:

---

FULL UPDATED PROMPT – COPY AND PASTE INTO LOVABLE

```markdown

# PROJECT: HustlePro AI - Digital Marketer's Assistant

## OVERVIEW

Create a complete, production-ready web application called "HustlePro AI" - an AI-powered assistant for digital marketers, freelancers, and side hustlers. This app helps users create marketing content, write proposals, generate ad copy, manage client work, generate business ideas, create high-converting sales pages, and more. The app must be a Progressive Web App (PWA) that users can install on their devices. NO "COMING SOON" FEATURES – EVERYTHING MUST BE FULLY FUNCTIONAL.

## TARGET AUDIENCE

- Freelance marketers

- Digital marketing agency owners

- Social media managers

- Side hustlers building their own business

- Content creators and copywriters

- Entrepreneurs and business owners

## BRANDING & ASSETS

- App name: HustlePro AI

- Tagline: "Your AI Marketing Assistant"

- Logo: I will provide an image file. Use this exact image as the app logo, favicon, and PWA icon. Do not generate your own logo.

- Primary color: #DC2626 (bold red) - represents energy and hustle

- Secondary color: #1F2937 (dark gray) - for text and accents

- Accent color: #F59E0B (amber) - for highlights and CTAs

- Background: #FFFFFF (white) for main content, #F3F4F6 for sections

- Text: #111827 for primary, #4B5563 for secondary

- Footer credit: "Powered by Goodgift Digital"

## PWA REQUIREMENTS

- Generate complete manifest.json with:

  - name: "HustlePro AI"

  - short_name: "HustlePro"

  - start_url: "/"

  - display: "standalone"

  - theme_color: "#DC2626"

  - background_color: "#FFFFFF"

- Service worker for offline caching

- Install prompt appears after user generates 3 pieces of content or spends 3 minutes on site

- All icons use provided logo image in sizes: 72x72, 96x96, 128x128, 144x144, 152x152, 192x192, 384x384, 512x512

- Mobile app install prompt with instructions

## AI SYSTEM CONFIGURATION

- AI Model: Gemini 3 (Google Gemini API)

- Admin can enter Gemini API key in admin panel

- Fallback: Admin can switch to Lovable AI system if no Gemini API key is provided

- All AI features must use the configured AI system

- API key management in admin settings

## CREDIT WALLET SYSTEM

- Every user has a credit wallet

- Credits are used to generate AI content (each generation costs 1 credit)

- Daily free credits: Users get 5 free credits every day upon login

- Admin can set daily credit amount from admin panel

- Credit balance displayed in header/navigation

- Insufficient credit: Show friendly message with options to get more credits

## CREDIT VENDOR SYSTEM

- Admin can upgrade any user to a "Credit Vendor"

- Users can also upgrade to Credit Vendor using their own credits (price set by admin)

- Credit Vendors can sell credits to other users

- Credit Vendor Profile Page displays:

  - Vendor name

  - Contact details (WhatsApp, Telegram, Email)

  - Response time

  - Active/Online status

  - Rating system

  - Total sales count

- Credit Vendors Directory Page with:

  - Search bar (search by name)

  - Filter bar (filter by active vendors only)

  - Sort options (rating, sales, response time)

  - "Active Now" badge for vendors currently online

- Users can click on vendor to view contact details and initiate chat

- Admin approves new vendor applications or users can auto-upgrade with credits

## CHAT SYSTEM

- Real-time chat between users and admin

- Real-time chat between users and credit vendors

- Chat features:

  - Message history

  - Typing indicators

  - Read receipts

  - Timestamps

  - File/image sharing capability

  - Credit request button in chat (users can request credit purchase)

- Admin chat dashboard to manage all conversations

- Vendor chat dashboard to manage customer conversations

## ADMIN MANAGEMENT SYSTEM

- Admin login panel (protected route)

- Admin can manage:

  - Users (view all, edit, delete, upgrade to vendor)

  - Credit settings (daily free credit amount, credit cost per generation)

  - Credit vendor upgrades (approve/deny, set upgrade price)

  - Slider management (add, edit, delete, reorder)

  - AI system settings (Gemini API key, toggle Lovable fallback)

  - Ad management (enable/disable ads)

  - System settings

- Admin dashboard with analytics:

  - Total users

  - Total generations

  - Credits distributed

  - Active vendors count

  - Daily active users

## SLIDER SYSTEM

- Dynamic slider at top of user dashboard

- Admin can upload slider images directly from mobile phone (not just URL)

- Admin can also add URL links for each slider slide

- Slider features:

  - Auto-rotate (5 seconds interval)

  - Manual navigation arrows

  - Dots indicator

  - Touch swipe on mobile

  - Clickable slides (open URL)

- Admin upload interface: drag-and-drop or file picker

- Images stored locally or cloud storage

## AD DISPLAY SYSTEM

- GGD Ad Network Embed Code (provided below)

- Ads displayed:

  - Footer of landing homepage

  - User dashboard header (after slider image)

- Ad rotation: System randomly rotates ads without disrupting UI

- Professional display: Clean card-style ad format with rounded corners and shadow

- Ad container ID: "ggd-ad-container"

- Ad placement code:

```html

<!-- GGD Ad Network Embed -->

<div id="ggd-ad-container"></div>

<script>

(function(){var k="ak_0c34b9b8adcc4557a2aa51310258cd52",u="https://ffxpsfogmxjterorefrf.supabase.co/functions/v1/serve-ads",c=document.getElementById("ggd-ad-container"),a=[],i=0;function f(){fetch(u+"?api_key="+k).then(r=>r.json()).then(d=>{if(d.ads&&d.ads.length){a=d.ads;s()}}).catch(e=>console.error("GGD:",e))}function t(id,tp){fetch(u,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ad_id:id,event_type:tp,api_key:k,referrer:location.href})}).catch(()=>{})}function s(){if(!a.length)return;var ad=a[i];t(ad.id,"impression");var h='<div style="max-width:100%;margin:10px auto;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,.12);font-family:system-ui;cursor:pointer;background:#fff" onclick="window.open(\''+ad.target_url+'\',\'_blank\')">';if(ad.image_url)h+='<img src="'+ad.image_url+'" style="width:100%;display:block">';h+='<div style="padding:10px 14px"><h3 style="margin:0;font-size:15px;font-weight:700">'+ad.title+'</h3>';if(ad.description)h+='<p style="margin:4px 0 0;font-size:12px;color:#666">'+ad.description+'</p>';h+='</div><div style="background:#f9f9f9;padding:3px;text-align:center;font-size:9px;color:#bbb">Ad by GGD Network</div></div>';c.innerHTML=h;i=(i+1)%a.length}f();setInterval(s,8e3)})();

</script>

```

QUICK GUIDE SECTION

Add a "Quick Guide" section on the landing page that explains:

1. How It Works: Simple steps (Sign up → Get daily credits → Generate AI content)

2. How to Use: Each tool with brief description

3. Benefits: Save time, professional results, free daily credits, install as app

4. Credit System: How credits work, daily free credits, how to get more

5. Become a Vendor: How to become a credit vendor and earn

PAGES & FEATURES

1. Landing Page (Dashboard)

· Hero section with animated background

· Quick stats showing: "Today's Generations" counter, "Credits Remaining"

· Slider at top (dynamic from admin)

· Featured tools grid (ALL tools below - NO COMING SOON)

· Quick Guide section

· Recent activity feed (last 5 generated items)

· Footer with GGD Ad Network embed

· Powered by Goodgift Digital footer text

2. Ad Copy Generator

· Input fields:

  · Product/service name (required)

  · Target audience (required)

  · Key benefits (comma separated)

  · Tone: (Professional / Casual / Urgent / Playful)

  · Platform: (Facebook / Google / Instagram / LinkedIn / TikTok)

  · Number of variations: (3, 5, or 10)

· Generate button (costs 1 credit)

· Output displays multiple ad copy variations with copy buttons

3. Client Proposal Writer

· Input fields:

  · Client name

  · Project type (Web Design / Social Media Management / SEO / Content Marketing / Email Marketing)

  · Project scope description

  · Timeline (weeks)

  · Budget range (optional)

  · Your experience highlights (optional)

· Generate button (costs 1 credit)

· Output displays complete professional proposal with PDF download

4. Email Marketing Generator

· Input fields:

  · Email type: (Newsletter / Welcome / Promotional / Abandoned Cart / Re-engagement)

  · Product/service name

  · Offer details

  · Sender name

  · Target audience description

  · Call to action

· Generate button (costs 1 credit)

· Output displays subject lines and email body with HTML copy

5. Social Media Captions Generator

· Input fields:

  · Platform: (Instagram / TikTok / Twitter/X / LinkedIn / Facebook)

  · Topic or product name

  · Key message

  · Mood: (Professional / Funny / Inspiring / Educational)

  · Number of captions: (3, 5)

· Generate button (costs 1 credit)

· Output displays multiple caption variations with copy buttons

6. Marketing Strategy Planner

· Input fields:

  · Business name

  · Industry

  · Goal: (Brand Awareness / Lead Generation / Sales / Engagement)

  · Target audience description

  · Budget level: (Low / Medium / High)

  · Timeline: (30 days / 60 days / 90 days)

· Generate button (costs 1 credit)

· Output displays complete marketing strategy with PDF export

7. Pricing Calculator

· Input fields:

  · Service type: (One-time project / Ongoing retainer / Hourly)

  · Years of experience

  · Location

  · Project complexity

  · Expertise level

· Calculate button (costs 0 credits - free tool)

· Output displays recommended pricing ranges

8. Business Idea Generator (NEW TOOL)

· Input fields:

  · Your interest or industry (e.g., "fitness", "food", "tech")

  · Budget range (Low / Medium / High)

  · Time commitment (Part-time / Full-time)

  · Target market (Local / National / Global)

  · Your skills (optional)

· Generate button (costs 1 credit)

· Output displays:

  · Business name suggestions

  · Business concept description

  · Target audience analysis

  · Revenue model

  · Startup cost estimate

  · Marketing strategy

  · Success metrics

  · Save to My Ideas button

9. Sales Page Generator (NEW TOOL)

· Input fields:

  · Product name (required)

  · Product photo upload (image upload)

  · Product description

  · Problem your product solves (required)

  · YouTube video URL (optional)

  · Target audience

  · Price (optional)

  · Call to action button link (can be checkout link, WhatsApp link, payment link)

· Generate button (costs 1 credit)

· Output displays:

  · Complete high-converting sales page with:

    · Hero section with product image

    · Problem statement section

    · Solution section

    · Product features (grid layout)

    · Video embed section (if YouTube URL provided)

    · Testimonials placeholder

    · Pricing section

    · Call to action button with provided link

    · Animated elements (fade-in, slide-up effects)

  · Unique shareable link for the sales page (e.g., hustlepro.ai/sales/[unique-id])

  · Share buttons (WhatsApp, Twitter, Facebook, Copy Link)

  · Mobile-responsive layout

  · SEO optimized

· Sales page is publicly accessible via shareable link

· All images are generated/styled professionally

10. My Ideas (Saved Content)

· Display all saved AI-generated content

· Organized by tool type

· Search functionality

· Delete and export options

· Filter by date

11. Credit Vendors Directory

· Grid/list of all credit vendors

· Search bar

· Filter: Active vendors only

· Each vendor card shows: name, contact, active status, rating, response time

· Click to view full profile and start chat

12. User Profile

· User details

· Credit wallet balance

· Upgrade to Credit Vendor button (if eligible)

· Transaction history

· Saved content

· Chat history

13. Admin Panel

· Admin dashboard with analytics

· User management

· Credit settings management

· Vendor management and approvals

· Slider management (image upload from phone, URLs)

· AI system settings (Gemini API key, Lovable fallback toggle)

· Ad settings

· System logs

14. Chat Interface

· Real-time chat between users and admin

· Real-time chat between users and vendors

· Credit request button

· Chat list showing all conversations

· Unread message indicators

AI PROMPTS FOR EACH FEATURE

Business Idea Generator Prompt

```

Generate a business idea in the [industry/interest] industry. 

Budget: [budget]. Time commitment: [time]. Target market: [target]. 

Skills: [skills].

Provide: business name suggestions (3), concept description, target audience analysis, 

revenue model, startup cost estimate, marketing strategy, success metrics.

Format as structured JSON.

```

Sales Page Generator Prompt

```

Create a high-converting sales page for product: [product_name].

Problem solved: [problem]. Target audience: [audience]. 

Features: [product_description]. Call to action link: [cta_link].

Generate: hero headline, problem statement, solution description, 

feature highlights (3-5), social proof section, pricing section, 

CTA button text. Format as HTML with Tailwind CSS classes for styling.

```

IMAGE GENERATION

· Generate appropriate images for any part that requires images

· Landing page should have professional, relevant images

· Tool cards should have icons or relevant images

· Sales page generator should display uploaded product photo

· All images must be optimized for web and mobile

QUICK GUIDE CONTENT

Create a section with:

· How It Works: 3 simple steps

· How to Use: Brief description of each tool

· Benefits: List of benefits (free daily credits, install as app, etc.)

· Credit System: Explanation of daily credits and how to get more

· Become a Vendor: How to become a credit vendor

AD INTEGRATION

· GGD Ad Network embed in footer of landing homepage

· GGD Ad Network embed in user dashboard header (after slider)

· Ads rotate randomly without disrupting UI

· Professional styling with rounded corners and shadow

· Powered by Goodgift Digital footer text on all pages

USER DATA & DATABASE

· User accounts (email/password or Google OAuth)

· Credit wallet for each user

· Generation history

· Saved content

· Chat messages

· Vendor profiles

· Transactions

· All data stored in database

RESPONSIVE DESIGN REQUIREMENTS

· Mobile-first: all screens functional at 320px

· Touch-friendly: minimum 48px tap targets

· Bottom navigation bar for mobile (Home, Tools, Vendors, Profile, Chat)

· Desktop: left sidebar navigation

· Grid layout: 1 column mobile, 2 columns tablet, 3 columns desktop

· Cards with hover effects on desktop

· Slider must work with touch swipe on mobile

TECHNICAL REQUIREMENTS

· React/Next.js or Vue.js framework

· Tailwind CSS for styling

· Database: PostgreSQL or Supabase

· Authentication: JWT or Supabase Auth

· Real-time chat: WebSockets or Supabase Realtime

· File uploads: Cloud storage (Supabase Storage or similar)

· Form validation with error messages

· Loading skeletons during AI generation

· Toast notifications for copy/save actions

· Error boundaries for graceful failures

· Dark mode support (optional toggle)

SEO & META

· Title: "HustlePro AI - AI Marketing Assistant for Freelancers & Side Hustlers"

· Description: "Free AI tools for digital marketers: ad copy, proposals, email campaigns, social captions, business ideas, sales pages, and pricing calculator. Install as app on your phone."

· Keywords: "AI marketing, freelancer tools, ad copy generator, proposal writer, email marketing, side hustle, business idea generator, sales page builder"

· Open Graph and Twitter cards with images

PROGRESSIVE WEB APP

· Install prompt after 3 successful generations or user engagement

· Offline fallback page with friendly message

· Add to home screen prompt with custom message

· Splash screen with logo and primary color

· Mobile app-like experience

DEPLOYMENT READY

· Environment variables for API keys (GEMINI_API_KEY, etc.)

· Build scripts for production

· README with:

  · Setup instructions

  · API key configuration

  · Deployment guide for Vercel/Netlify

· Robots.txt and sitemap.xml

INSTRUCTIONS FOR AI

1. Generate complete, working code for ALL features listed above

2. NO "COMING SOON" FEATURES – EVERYTHING MUST BE FULLY FUNCTIONAL

3. Use provided logo image - show placeholder instructions

4. Ensure PWA install prompt works correctly

5. All AI features must use Gemini 3 API with admin configuration

6. Admin can toggle between Gemini API and Lovable AI fallback

7. Mobile-first responsive design throughout

8. Clean, professional UI appealing to marketers and freelancers

9. Include clear comments and documentation in code

10. All forms must validate before submission

11. Credit system must deduct credits correctly for AI generations

12. Daily login credits must reset at midnight (user's timezone)

13. Real-time chat must work between users, admin, and vendors

14. Slider must allow admin to upload images directly from phone

15. GGD Ad Network embed must be placed exactly as specified

16. Powered by Goodgift Digital footer on all pages

17. Quick Guide section must be comprehensive and user-friendly

18. Sales Page Generator must generate unique shareable links

19. Credit Vendor Directory must have search and filter by active status

20. Admin panel must be fully functional with all management features and  it should be ready, for vercel and Netlify deployment, use this image as the logo favicon and the mobile app icon, and this last page there's plus page should add a little talk of the problem in the solving, animated,

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/09c113ef-ff9b-4350-b252-ff65574c92de).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
