import { useEffect, useRef } from "react";

// Renders one AdSense responsive display ad. The `adsbygoogle.js` script is
// injected by WebsiteViewPage's <Helmet> when the admin has AdSense enabled.
export default function AdSenseSlot({ publisherId, slotId }: { publisherId: string; slotId: string }) {
  const ref = useRef<HTMLModElement | null>(null);

  useEffect(() => {
    try {
      // Google's script exposes window.adsbygoogle as an array we push into
      // once per <ins> element.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
    } catch (e) {
      console.warn("AdSense push failed", e);
    }
  }, []);

  return (
    <div className="my-6">
      <p className="text-[10px] uppercase tracking-widest text-muted-foreground text-center mb-1">Advertisement</p>
      <ins
        ref={ref as any}
        className="adsbygoogle block"
        style={{ display: "block" }}
        data-ad-client={publisherId}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}