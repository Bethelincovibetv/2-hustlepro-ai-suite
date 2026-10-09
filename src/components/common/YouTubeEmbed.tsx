import { useState } from "react";
import { Play, Video, ExternalLink } from "lucide-react";

interface YouTubeEmbedProps {
  url: string | null | undefined;
  title?: string;
  className?: string;
}

export function extractYouTubeId(url: string | null | undefined): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  const regExp = /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/|youtube\.com\/shorts\/)([^"&?/\s]{11})/;
  const match = trimmed.match(regExp);
  if (match && match[1]) {
    return match[1];
  }
  return null;
}

export function getYouTubeEmbedUrl(url: string | null | undefined): string | null {
  const id = extractYouTubeId(url);
  if (id) {
    return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&autoplay=1`;
  }
  if (url && url.includes("youtube.com/embed/")) {
    return url;
  }
  return null;
}

export default function YouTubeEmbed({ url, title = "Product Demo Video", className = "" }: YouTubeEmbedProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const videoId = extractYouTubeId(url);
  const embedUrl = getYouTubeEmbedUrl(url);

  if (!url || !embedUrl || !videoId) return null;

  const thumbnailUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

  return (
    <div className={`overflow-hidden rounded-2xl border border-border bg-black shadow-lg ${className}`}>
      <div className="relative aspect-video w-full">
        {isPlaying ? (
          <iframe
            src={embedUrl}
            title={title}
            className="h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          <div
            onClick={() => setIsPlaying(true)}
            className="group relative h-full w-full cursor-pointer overflow-hidden bg-cover bg-center"
            style={{ backgroundImage: `url(${thumbnailUrl})` }}
          >
            {/* Backdrop overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20 transition-all duration-300 group-hover:from-black/90 group-hover:via-black/40" />

            {/* Play Button */}
            <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
              <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-red-600 text-white shadow-2xl transition-transform duration-300 group-hover:scale-110 group-hover:bg-red-500">
                <Play className="ml-1 h-6 w-6 sm:h-7 sm:w-7 fill-white" />
              </div>
              <p className="mt-3 font-semibold text-xs sm:text-sm text-white drop-shadow-md flex items-center gap-1.5">
                <Video className="h-4 w-4 text-red-400" /> Watch Video Walkthrough
              </p>
            </div>

            {/* Top link pill */}
            <div className="absolute top-3 right-3">
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur-md hover:bg-black hover:text-white"
              >
                <span>YouTube</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
