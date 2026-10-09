import { getYouTubeVideoId } from "./youtube";

export interface ParsedProductData {
  cleanDescription: string;
  category: string;
  youtubeUrl: string | null;
  features: string[];
}

export const APP_STORE_CATEGORIES = [
  { id: "digital", label: "Digital & AI Tools", iconName: "Zap", color: "text-blue-500" },
  { id: "templates", label: "Sales & Marketing Templates", iconName: "Tag", color: "text-emerald-500" },
  { id: "courses", label: "Courses & Training Guides", iconName: "Star", color: "text-amber-500" },
  { id: "services", label: "Services & Agency Gigs", iconName: "Award", color: "text-purple-500" },
  { id: "software", label: "Software & Web Apps", iconName: "Layout", color: "text-pink-500" },
  { id: "leads", label: "B2B Leads & Data Kits", iconName: "Users", color: "text-indigo-500" },
  { id: "media", label: "Graphics & Video Asset Packs", iconName: "Video", color: "text-red-500" },
];

export function parseProductDescription(rawDesc?: string | null): ParsedProductData {
  if (!rawDesc) {
    return {
      cleanDescription: "",
      category: "digital",
      youtubeUrl: null,
      features: [],
    };
  }

  let text = rawDesc;
  let category = "digital";
  let youtubeUrl: string | null = null;
  const features: string[] = [];

  // Match [CATEGORY:xyz]
  const catMatch = text.match(/\[CATEGORY:([a-zA-Z0-9_-]+)\]/i);
  if (catMatch) {
    category = catMatch[1].toLowerCase();
    text = text.replace(catMatch[0], "");
  }

  // Match [YOUTUBE:url] or [VIDEO:url]
  const ytMatch = text.match(/\[(?:YOUTUBE|VIDEO):([^\]]+)\]/i);
  if (ytMatch) {
    youtubeUrl = ytMatch[1].trim();
    text = text.replace(ytMatch[0], "");
  }

  // Also check if text has standalone youtube links
  if (!youtubeUrl) {
    const rawYt = text.match(/(https?:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)\/[^\s]+)/i);
    if (rawYt && getYouTubeVideoId(rawYt[1])) {
      youtubeUrl = rawYt[1];
    }
  }

  // Match [FEATURES:a|b|c]
  const featMatch = text.match(/\[FEATURES:([^\]]+)\]/i);
  if (featMatch) {
    featMatch[1].split("|").forEach((f) => {
      const trimmed = f.trim();
      if (trimmed) features.push(trimmed);
    });
    text = text.replace(featMatch[0], "");
  }

  return {
    cleanDescription: text.trim(),
    category,
    youtubeUrl,
    features,
  };
}

export function encodeProductDescription(
  cleanDescription: string,
  category?: string,
  youtubeUrl?: string | null,
  features?: string[]
): string {
  const parts: string[] = [];
  if (category) parts.push(`[CATEGORY:${category}]`);
  if (youtubeUrl && youtubeUrl.trim()) parts.push(`[YOUTUBE:${youtubeUrl.trim()}]`);
  if (features && features.length > 0) parts.push(`[FEATURES:${features.join("|")}]`);

  const trimmedDesc = cleanDescription.trim();
  if (parts.length > 0) {
    return trimmedDesc ? `${parts.join(" ")}\n\n${trimmedDesc}` : parts.join(" ");
  }
  return trimmedDesc;
}

export function getCategoryLabel(categoryId?: string): string {
  if (!categoryId) return "Digital Asset";
  const found = APP_STORE_CATEGORIES.find((c) => c.id === categoryId.toLowerCase());
  return found ? found.label : categoryId.charAt(0).toUpperCase() + categoryId.slice(1);
}
