/**
 * YouTube video parsing and safe embedding utilities
 */

export function getYouTubeVideoId(url?: string | null): string | null {
  if (!url || typeof url !== "string") return null;
  const cleanUrl = url.trim();

  // Handle standard watch URLs, short URLs, embeds, and Shorts
  // Examples:
  // - https://www.youtube.com/watch?v=dQw4w9WgXcQ
  // - https://youtu.be/dQw4w9WgXcQ
  // - https://www.youtube.com/embed/dQw4w9WgXcQ
  // - https://youtube.com/shorts/dQw4w9WgXcQ
  // - https://m.youtube.com/watch?v=dQw4w9WgXcQ
  const patterns = [
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/i,
    /^[a-zA-Z0-9_-]{11}$/, // Just the ID
  ];

  for (const pattern of patterns) {
    const match = cleanUrl.match(pattern);
    if (match) {
      return match[1] || match[0];
    }
  }

  return null;
}

export function getYouTubeEmbedUrl(url?: string | null, autoplay = false): string | null {
  const videoId = getYouTubeVideoId(url);
  if (!videoId) return null;
  
  const params = new URLSearchParams({
    rel: "0",
    modestbranding: "1",
    playsinline: "1",
  });
  
  if (autoplay) {
    params.set("autoplay", "1");
  }

  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
}

export function getYouTubeThumbnail(url?: string | null, quality: "hq" | "max" = "hq"): string | null {
  const videoId = getYouTubeVideoId(url);
  if (!videoId) return null;
  
  if (quality === "max") {
    return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
  }
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export function isValidYouTubeUrl(url?: string | null): boolean {
  return getYouTubeVideoId(url) !== null;
}
