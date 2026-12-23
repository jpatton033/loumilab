import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import SEOHead from "@/components/SEOHead";
import NotFound from "@/pages/NotFound";
import { Button } from "@/components/ui/button";
import { SitePreview } from "@/components/orders/showcase/SitePreview";
import { startWithDesign } from "@/components/orders/home/DesignGallery";
import { findGalleryDesign } from "@/data/orders/designs";
import { SHOWCASE } from "@/lib/orders/builder/presets";

/** A full sample website, drawn by the renderer live sites use. No account needed; nothing here is a real business. */
const DesignPreview = () => {
  const { key } = useParams();
  const navigate = useNavigate();
  const entry = findGalleryDesign(key);
  const site = entry && SHOWCASE.find((s) => s.key === entry.key);
  const [phone, setPhone] = useState(() => window.matchMedia("(max-width: 767px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const on = () => setPhone(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  if (!entry || !site) return <NotFound />;

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title={`${entry.kind} sample | Loumilab Sites`} description={`Preview ${entry.name}, a sample ${entry.kind.toLowerCase()} made with Loumilab Sites.`} noindex />
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-atmo-ivory/10 bg-atmo-obsidian px-4 py-2 text-atmo-ivory">
        <Link to="/sites#designs" className="inline-flex min-h-11 items-center gap-1.5 text-sm text-atmo-ivory/80 hover:text-atmo-ivory"><ArrowLeft className="h-4 w-4" aria-hidden /><span className="max-sm:sr-only">Loumilab Sites</span></Link>
        <p className="min-w-0 flex-1 truncate text-sm"><span className="font-semibold">{entry.kind}</span><span className="text-atmo-ivory/60"> · sample, not a real business</span></p>
        <Button onClick={() => startWithDesign(entry.key, navigate, "preview")} className="min-h-11 shrink-0 rounded-full bg-atmo-ivory text-atmo-obsidian hover:bg-atmo-ivory/90">Use this design</Button>
      </header>
      <main>
        <h1 className="sr-only">{entry.name}: a sample {entry.kind.toLowerCase()}</h1>
        <SitePreview design={site.design()} storeName={site.storeName} store={site.store} products={site.products} viewport={phone ? "mobile" : "desktop"} chrome={false} className={phone ? "max-w-none" : undefined} />
      </main>
      <footer className="border-t border-border px-6 py-8 text-center">
        <p className="text-sm text-muted-foreground">Make it yours: change the name, words, photos, colors and pages.</p>
        <Button onClick={() => startWithDesign(entry.key, navigate, "preview-footer")} size="lg" className="mt-4 rounded-full">Use this design</Button>
        <p className="mt-3 text-xs text-muted-foreground">Free to start. No account needed to try it.</p>
      </footer>
    </div>
  );
};

export default DesignPreview;
