# Autonomous AI Pexels Flyer Design Engine

Empowers HustlePro's Autonomous AI agent to autonomously design high-converting multi-format promotional flyers (Square 1:1, Story 9:16, Landscape 16:9) for every created digital product using the official Pexels API, paired with live canvas customization and instant high-resolution PNG downloads.

### User Review & Critical Decisions

> [!IMPORTANT]
> The following specifications were confirmed during interactive clarification and govern the implementation:
> - **Confirmed Format Scope**: Multi-format pack generation covering Square (1:1 for Instagram/Facebook/LinkedIn), Story (9:16 for TikTok/Reels/WhatsApp Status), and Landscape (16:9 for Banners/X/Email).
> - **Confirmed Delivery Workflow**: Autonomous cycle automatically fetches curated Pexels photography, composes marketing flyers with high-contrast typography and pricing tags, and provides 1-click high-resolution PNG download.
> - **Pexels API Integration**: Official Pexels API key (`BE4PxRfQYfOVpqhhWSFlDCHI9nWVHLRqRj4v7WTjPMjqVVysTr7ks2jr`) integrated via a resilient client service with intelligent niche keyword mapping and graceful curated visual fallbacks.

- **Confirmed Decision 1**: Every autonomous product launch generates 3 distinct flyer aspect ratios ready for omni-channel distribution.
- **Confirmed Decision 2**: Flyer rendering engine executes in-browser via canvas/SVG compositor to deliver instantaneous, zero-latency PNG exports without heavy backend rendering queues.

---

### 1. Overview & Core Concept

- **What It Does**: During each autonomous business cycle (or when launching a custom digital product), the AI agent queries Pexels for relevant, professional photographic backdrops matching the product's niche. It then designs an entire marketing flyer pack featuring bold headlines, value propositions, pricing pills, urgency stamps, and call-to-action badges formatted for social feeds, stories, and banner placements.
- **Target Audience / Persona**: Solopreneurs, digital product sellers, coaches, and agency owners running HustlePro who need immediate, publication-ready visual creative without hiring graphic designers or mastering complex design software.
- **Key Value**: Closes the loop between product creation, sales funnel publishing, and social marketing by automatically producing promotional creatives with real photography and direct PNG download capability.

---

### 2. User Experience & Visual Design

- **Key User Flows**:
  1. *Autonomous Generation*: The user initiates an autonomous cycle or runs a scheduled pass. In Stage 4 (Marketing Creative Generation), the agent invokes the Pexels service, selects high-impact photography matching the niche, and creates a multi-format flyer pack.
  2. *Interactive Flyer Studio in Marketing Kits*: In the Marketing Kits tab, each product card displays a dedicated "Promo Flyer Pack" preview with interactive ratio switchers (`1:1 Square`, `9:16 Story`, `16:9 Banner`).
  3. *Live Customization Modal*: Users can click "Customize Flyer" to tweak headline copy, price badge, color accent, or search alternative Pexels photos in real-time.
  4. *One-Click PNG Export*: Users click "Download High-Res PNG" to instantly receive the clean, ready-to-post 1080p graphics for their social campaigns.
  5. *Stand-Alone Graphic Design Tool*: Updates `/tools/graphic-design` with the Pexels library search, giving users direct access to design flyers on-demand for any custom offer.

- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Premium editorial commercial grade. Deep contrast overlays (scrim gradients) guarantee WCAG AA text contrast over rich photographic textures.
  - *Color Palette & Tokens*: Dark glass overlay cards (`bg-slate-950/80 backdrop-blur-md`), vibrant product accent tones (`emerald-500` for price badges, `amber-400` for urgency badges, `indigo-600` for primary CTA buttons).
  - *Typography & Hierarchy*: Bold display fonts for punchy hooks (`font-display font-black tracking-tight`), legible sans-serif for value points, and tabular figures (`font-mono`) for exact pricing values.
  - *Layout & Viewports*: Responsive aspect-ratio containers (`aspect-square`, `aspect-[9/16]`, `aspect-video`) with clean segmented format toggles and smooth preview scaling.

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1: Client-Side Canvas Render Engine for PNG Export**:
  - *Chosen Approach*: Use HTML5 Canvas 2D rendering with custom font and shadow drawing to produce the downloadable PNG file directly in the browser.
  - *Why*: Provides instant client downloads without server latency, avoids headless Chrome / Puppeteer overhead, and functions reliably across mobile and desktop.
  - *Alternatives Considered*: Server-side Puppeteer screenshots were rejected due to deployment overhead and cold-start delays.

- **Decision 2: Resilient Pexels Service with Semantic Niche Mapping**:
  - *Chosen Approach*: `src/lib/pexels.ts` takes product niches (e.g. "B2B SaaS Retainers", "Real Estate Leads", "Fitness Coaching") and translates them into high-performing photography search queries (e.g. "business meeting modern office", "modern architecture luxury", "fitness gym workout"), with orientation matching.
  - *Why*: Direct product titles often contain jargon that returns 0 photos on stock platforms. Semantic mapping ensures relevant, high-aesthetic photographic results every time.

- **Decision 3: Multi-Format Pack Integration in Data Model**:
  - *Chosen Approach*: Save the flyer pack metadata (Pexels photo ID, image URLs, photographer credit, selected dimensions, overlay copy) inside the `MarketingKit` interface and persist it to `saved_content` in Cloud SQL/Supabase.
  - *Why*: Preserves flyer designs across reloads and allows subsequent editing or re-downloading at any time.

---

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

#### System Architecture & Flow Diagram

```
┌────────────────────────────────────────────────────────────────────────┐
│                      Autonomous Cycle Execution                        │
│   (Stage 4: Multi-Channel Marketing & Visual Creative Synthesis)       │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   Pexels API Service (`src/lib/pexels.ts`)              │
│    - API Key: BE4PxRfQYfOVpqhhWSFlDCHI9nWVHLRqRj4v7WTjPMjqVVysTr7ks2jr   │
│    - Semantic Niche-to-Query translation                               │
│    - Orientation filtering: square, portrait, landscape                │
│    - Curated high-res asset resolution + photographer attribution      │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                Flyer Pack Model & Composition Pipeline                 │
│    - Square (1:1): 1080x1080 for Instagram / Facebook / LinkedIn       │
│    - Story (9:16): 1080x1920 for Stories / TikTok / Reels              │
│    - Landscape (16:9): 1920x1080 for X / Website Banners / Headers     │
└───────────────────┬───────────────────────────────┬────────────────────┘
                    │                               │
                    ▼                               ▼
┌──────────────────────────────────────┐  ┌──────────────────────────────┐
│  Interactive UI & Live Preview       │  │ HTML5 Canvas PNG Exporter    │
│  - Segmented ratio tabs              │  │ - 2x Retina scale rendering  │
│  - Dynamic text & badge editor       │  │ - Scrim gradient application │
│  - Live Pexels photo search switcher │  │ - Crisp typographic layout   │
│  - In-app activity bell log          │  │ - Instant PNG blob download  │
└───────────────────┬──────────────────┘  └──────────────────────────────┘
                    │
                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│          Persistence & Cloud Storage (Supabase / LocalState)           │
│    - `saved_content`: Digital product pack with full flyer metadata    │
│    - `activity_log`: "Promotional flyer pack designed via Pexels"      │
└────────────────────────────────────────────────────────────────────────┘
```

#### Data Model & Interface Additions

```typescript
export interface PexelsPhoto {
  id: number;
  width: number;
  height: number;
  url: string;
  photographer: string;
  photographer_url: string;
  alt: string;
  src: {
    original: string;
    large2x: string;
    large: string;
    medium: string;
    portrait: string;
    landscape: string;
    tiny: string;
  };
}

export interface ProductFlyer {
  id: string;
  format: "square" | "story" | "landscape";
  aspect_ratio: "1:1" | "9:16" | "16:9";
  headline: string;
  subheadline: string;
  badge_text: string;
  price_display: string;
  cta_text: string;
  features: string[];
  bg_image_url: string;
  photographer: string;
  photographer_url?: string;
}

export interface MarketingKit {
  // ... existing fields ...
  flyer_pack?: {
    square: ProductFlyer;
    story: ProductFlyer;
    landscape: ProductFlyer;
  };
}
```

#### Interactive Component & State Mapping

1. **`src/lib/pexels.ts`**:
   - `searchPexelsPhotos(query: string, orientation?: "landscape" | "portrait" | "square", perPage?: number)`: Queries `https://api.pexels.com/v1/search` with the provided authorization header. Handles network error recovery and provides verified fallback images.
2. **`src/components/flyer/ProductFlyerCard.tsx`**:
   - Renders the interactive flyer preview card with ratio switcher buttons (`Square`, `Story`, `Landscape`).
   - Includes real-time "Download PNG" button using an off-screen HTML5 `<canvas>` that builds and exports crisp 1080p/2K image assets.
   - Provides "Edit & Replace Background" action allowing users to query Pexels directly for alternative photo assets.
3. **`src/pages/AutonomousAgentPage.tsx`**:
   - Updates `runAutonomousCycle` to invoke Pexels search and generate the 3 flyer variations.
   - Enhances the Marketing Kits tab to display the interactive Flyer Pack viewer alongside email sequences and ad copy.
   - Persists flyer configuration to Supabase `saved_content` and audit feed in `activity_log`.
4. **`src/pages/tools/GraphicDesignPage.tsx`**:
   - Integrates the Pexels search and flyer engine, giving all users immediate access to design multi-format flyers on demand.
