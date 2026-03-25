import AppLayout from "@/components/layout/AppLayout";
import HeroSection from "@/components/landing/HeroSection";
import ToolsGrid from "@/components/landing/ToolsGrid";
import QuickGuide from "@/components/landing/QuickGuide";

export default function Index() {
  return (
    <AppLayout>
      <HeroSection />
      <ToolsGrid />
      <QuickGuide />
      {/* GGD Ad Network */}
      <section className="py-8">
        <div className="container max-w-xl">
          <div id="ggd-ad-container" />
        </div>
      </section>
      <div className="py-4 text-center text-sm text-muted-foreground border-t border-border">
        Powered by Goodgift Digital
      </div>
    </AppLayout>
  );
}
