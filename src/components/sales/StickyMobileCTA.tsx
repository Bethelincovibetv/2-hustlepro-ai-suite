import { MessageCircle, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

interface Props {
  ctaUrl: string;
  ctaText: string;
  isWhatsApp: boolean;
  price?: string | null;
}

export default function StickyMobileCTA({ ctaUrl, ctaText, isWhatsApp, price }: Props) {
  return (
    <motion.div initial={{ y: 100 }} animate={{ y: 0 }} transition={{ delay: 1, type: "spring" }}
      className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-background/95 backdrop-blur-md border-t border-border px-4 py-3 flex items-center justify-between gap-3">
      {price && <span className="text-lg font-bold text-primary">{price}</span>}
      <Button variant="hero" className="flex-1" asChild>
        <a href={ctaUrl} target="_blank" rel="noopener noreferrer">
          {isWhatsApp ? <MessageCircle className="h-4 w-4 mr-2" /> : <ExternalLink className="h-4 w-4 mr-2" />}
          {ctaText}
        </a>
      </Button>
    </motion.div>
  );
}
