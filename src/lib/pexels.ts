// Pexels API Service with resilient querying, niche-to-query semantic mapping, and fallback photography

export interface PexelsPhoto {
  id: number;
  width: number;
  height: number;
  url: string;
  photographer: string;
  photographer_url: string;
  photographer_id?: number;
  avg_color?: string;
  src: {
    original: string;
    large2x: string;
    large: string;
    medium: string;
    small?: string;
    portrait: string;
    landscape: string;
    tiny: string;
  };
  alt: string;
}

export interface PexelsSearchResponse {
  total_results: number;
  page: number;
  per_page: number;
  photos: PexelsPhoto[];
  next_page?: string;
}

// User-provided official Pexels API Key
export const PEXELS_API_KEY = "BE4PxRfQYfOVpqhhWSFlDCHI9nWVHLRqRj4v7WTjPMjqVVysTr7ks2jr";

// High-converting curated fallback photo catalog when offline or on network limits
const CURATED_FALLBACK_PHOTOS: Record<string, PexelsPhoto[]> = {
  general: [
    {
      id: 3183150,
      width: 4000,
      height: 2667,
      url: "https://www.pexels.com/photo/group-of-people-having-a-meeting-3183150/",
      photographer: "Fauxels",
      photographer_url: "https://www.pexels.com/@fauxels",
      alt: "Professional team collaborating in modern tech office",
      avg_color: "#1e293b",
      src: {
        original: "https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg",
        large2x: "https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
        large: "https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
        medium: "https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg?auto=compress&cs=tinysrgb&h=350",
        portrait: "https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800",
        landscape: "https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
        tiny: "https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280",
      },
    },
    {
      id: 3184325,
      width: 4000,
      height: 2667,
      url: "https://www.pexels.com/photo/people-looking-at-laptop-3184325/",
      photographer: "Fauxels",
      photographer_url: "https://www.pexels.com/@fauxels",
      alt: "Creative startup team analyzing growth dashboard",
      avg_color: "#0f172a",
      src: {
        original: "https://images.pexels.com/photos/3184325/pexels-photo-3184325.jpeg",
        large2x: "https://images.pexels.com/photos/3184325/pexels-photo-3184325.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
        large: "https://images.pexels.com/photos/3184325/pexels-photo-3184325.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
        medium: "https://images.pexels.com/photos/3184325/pexels-photo-3184325.jpeg?auto=compress&cs=tinysrgb&h=350",
        portrait: "https://images.pexels.com/photos/3184325/pexels-photo-3184325.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800",
        landscape: "https://images.pexels.com/photos/3184325/pexels-photo-3184325.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
        tiny: "https://images.pexels.com/photos/3184325/pexels-photo-3184325.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280",
      },
    },
    {
      id: 3760067,
      width: 4000,
      height: 2667,
      url: "https://www.pexels.com/photo/person-holding-black-smartphone-3760067/",
      photographer: "Andrea Piacquadio",
      photographer_url: "https://www.pexels.com/@olly",
      alt: "Entrepreneur working with mobile app and analytics",
      avg_color: "#18181b",
      src: {
        original: "https://images.pexels.com/photos/3760067/pexels-photo-3760067.jpeg",
        large2x: "https://images.pexels.com/photos/3760067/pexels-photo-3760067.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
        large: "https://images.pexels.com/photos/3760067/pexels-photo-3760067.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
        medium: "https://images.pexels.com/photos/3760067/pexels-photo-3760067.jpeg?auto=compress&cs=tinysrgb&h=350",
        portrait: "https://images.pexels.com/photos/3760067/pexels-photo-3760067.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800",
        landscape: "https://images.pexels.com/photos/3760067/pexels-photo-3760067.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
        tiny: "https://images.pexels.com/photos/3760067/pexels-photo-3760067.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=200&w=280",
      },
    },
  ],
};

/**
 * Intelligent niche and title to photography keyword mapper.
 * Prevents jargon strings like "7-Figure High-Ticket Notion Blueprint v2" from returning 0 stock results.
 */
export function mapNicheToPexelsKeywords(titleOrNiche: string): string {
  const lower = titleOrNiche.toLowerCase();

  if (lower.includes("fitness") || lower.includes("workout") || lower.includes("gym") || lower.includes("health")) {
    return "fitness workout athletic training";
  }
  if (lower.includes("ai") || lower.includes("prompt") || lower.includes("automation") || lower.includes("bot") || lower.includes("tech")) {
    return "technology futuristic artificial intelligence computer screen";
  }
  if (lower.includes("real estate") || lower.includes("property") || lower.includes("realtor") || lower.includes("mortgage")) {
    return "luxury modern architecture house interior design";
  }
  if (lower.includes("crypto") || lower.includes("finance") || lower.includes("trading") || lower.includes("invest") || lower.includes("wealth") || lower.includes("money")) {
    return "finance stock market investment banking success";
  }
  if (lower.includes("creator") || lower.includes("social") || lower.includes("youtube") || lower.includes("instagram") || lower.includes("tiktok") || lower.includes("influencer")) {
    return "content creator studio camera lighting podcast";
  }
  if (lower.includes("ecommerce") || lower.includes("shopify") || lower.includes("drop") || lower.includes("product") || lower.includes("store")) {
    return "luxury shopping packaging modern retail brand";
  }
  if (lower.includes("agency") || lower.includes("b2b") || lower.includes("client") || lower.includes("lead") || lower.includes("consult")) {
    return "modern corporate office meeting presentation professional";
  }
  if (lower.includes("design") || lower.includes("ui") || lower.includes("ux") || lower.includes("graphic") || lower.includes("brand")) {
    return "minimalist modern design creative studio workspace";
  }

  // Extract clean keywords by removing filler/marketing buzzwords
  const sanitized = lower
    .replace(/[^\w\s]/gi, " ")
    .replace(/\b(complete|masterclass|system|bundle|ultimate|guide|blueprint|playbook|template|pack|kit|step|by|step|secret|secrets|edition|pro|v1|v2|2025|2026)\b/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .join(" ");

  return sanitized || "business success entrepreneur technology";
}

/**
 * Live search Pexels API with orientation filtering and automatic fallback
 */
export async function searchPexelsPhotos(
  query: string,
  options: {
    orientation?: "landscape" | "portrait" | "square";
    perPage?: number;
    page?: number;
  } = {}
): Promise<PexelsPhoto[]> {
  const { orientation, perPage = 12, page = 1 } = options;
  const mappedQuery = mapNicheToPexelsKeywords(query);

  const searchParams = new URLSearchParams({
    query: mappedQuery,
    per_page: perPage.toString(),
    page: page.toString(),
  });

  if (orientation) {
    searchParams.set("orientation", orientation);
  }

  try {
    const response = await fetch(`https://api.pexels.com/v1/search?${searchParams.toString()}`, {
      headers: {
        Authorization: PEXELS_API_KEY,
      },
    });

    if (!response.ok) {
      console.warn(`Pexels API responded with status ${response.status}. Using fallback photos.`);
      return CURATED_FALLBACK_PHOTOS.general;
    }

    const data: PexelsSearchResponse = await response.json();
    if (data.photos && data.photos.length > 0) {
      return data.photos;
    }

    // Try a broad search if strict query returned 0 photos
    if (mappedQuery !== "business entrepreneur technology") {
      const fallbackResponse = await fetch(
        `https://api.pexels.com/v1/search?query=business+entrepreneur+modern&per_page=${perPage}&orientation=${orientation || "landscape"}`,
        {
          headers: {
            Authorization: PEXELS_API_KEY,
          },
        }
      );
      if (fallbackResponse.ok) {
        const fallbackData: PexelsSearchResponse = await fallbackResponse.json();
        if (fallbackData.photos?.length) {
          return fallbackData.photos;
        }
      }
    }

    return CURATED_FALLBACK_PHOTOS.general;
  } catch (err) {
    console.warn("Failed to reach Pexels API directly, serving fallback catalog:", err);
    return CURATED_FALLBACK_PHOTOS.general;
  }
}
