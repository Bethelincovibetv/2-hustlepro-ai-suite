import { useState } from "react";
import { getYouTubeEmbedUrl, getYouTubeThumbnail } from "@/lib/youtube";
import { Play, Video, ExternalLink, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

interface YouTubeEmbedProps {
  url: string | null | undefined;
  title?: string;
  className?: string;
  autoplayOnClick?: boolean;
}

export default function YouTubeEmbed({
  url,
  title = "Product Overview & Demo Video",
  className = "",
  autoplayOnClick = true,
}: YouTubeEmbedProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const embedUrl = getYouTubeEmbedUrl(url, autoplayOnClick);
  const thumbnailUrl = getYouTubeThumbnail(url, "max") || getYouTubeThumbnail(url, "hq");

  if (!url || !embedUrl) return null;

  return (
    <div className={`overflow-hidden rounded-2xl border border-border/80 bg-black/90 shadow-xl ${className}`}>
      {/* Video Header Bar */}
      <div className="flex items-center justify-between border-b border-white/10 bg-black/60 px-4 py-2.5 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-red-600 text-white shadow-sm">
            <Video className="h-3.5 w-3.5 fill-current" />
          </div>
          <span className="text-xs font-semibold text-white/90 truncate max-w-xs sm:max-w-md">
            {title}
          </span>
        </div>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-[11px] font-medium text-white/60 hover:text-white transition-colors"
        >
          <span>Open YouTube</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {/* Video Container (16:9 Aspect Ratio) */}
      <div className="relative aspect-video w-full bg-black">
        {isPlaying ? (
          <iframe
            src={embedUrl}
            title={title}
            className="absolute inset-0 h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          <div
            onClick={() => setIsPlaying(true)}
            className="group relative flex h-full w-full cursor-pointer items-center justify-center overflow-hidden bg-cover bg-center"
            style={thumbnailUrl ? { backgroundImage: `url(${thumbnailUrl})` } : undefined}
          >
            {/* Dark overlay with hover effect */}
            <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-all duration-300" />
            
            {/* Center 3D Play Button */}
            <div className="relative flex flex-col items-center gap-2 transform group-hover:scale-110 transition-transform duration-300">
              <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-red-600 text-white shadow-[0_0_30px_rgba(220,38,38,0.7)] group-hover:bg-red-500 transition-colors ring-4 ring-white/20">
                <Play className="h-7 w-7 sm:h-9 sm:w-9 fill-white translate-x-0.5" />
              </div>
              <span className="rounded-full bg-black/70 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md shadow-md flex items-center gap-1.5">
                <Sparkles className="h-3 w-3 text-amber-400" /> Watch Product Video
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
