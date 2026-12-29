import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import type { Section } from "@/lib/orders/builder/schema";
import type { ElementTarget } from "@/lib/orders/builder/personalization";
import MediaLibrary from "./MediaLibrary";

export default function ElementToolbar({ target, section, merchantId, previewImage, onText, onImage, onSection, onBrand, onClear, onFrame }: { target: ElementTarget; section: Section; merchantId: string; previewImage?: string; onText: () => void; onImage: (url: string, alt: string) => void; onSection: () => void; onBrand: () => void; onClear: () => void; onFrame: (frame: NonNullable<Section["props"]["imageFrame"]> | undefined, alt?: string) => void }) {
  const [media, setMedia] = useState(false), [frameOpen, setFrameOpen] = useState(false);
  const [frame, setFrame] = useState(section.props.imageFrame ?? { x: 50, y: 50, zoom: 1 });
  const [alt, setAlt] = useState(target.field === "images" ? section.props.imageAlts?.[target.index ?? 0] ?? "" : section.props.imageAlt ?? "");
  const image = target.field === "image" || target.field === "images";
  return <div className="sticky top-0 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-background p-2 text-xs shadow-sm" role="toolbar" aria-label="Selected element">
    <span className="px-2 font-semibold">{target.field === "logo" ? "Business logo" : target.field === "images" ? `Photo ${(target.index ?? 0) + 1}` : target.field}</span>
    {image ? <><Button size="sm" onClick={() => setMedia(true)}>Change image</Button><Button variant="outline" size="sm" onClick={() => { setFrame(section.props.imageFrame ?? { x: 50, y: 50, zoom: 1 }); setFrameOpen(true); }}>Adjust image</Button></> : target.field === "logo" ? <Button size="sm" onClick={onBrand}>Edit logo</Button> : target.field === "background" ? <Button size="sm" onClick={onSection}>Background</Button> : <Button size="sm" onClick={onText}>Edit text</Button>}
    <Button size="sm" variant="ghost" onClick={onSection}>Section settings</Button><Button size="sm" variant="ghost" aria-label="Clear element selection" onClick={onClear}>Done</Button>
    <MediaLibrary merchantId={merchantId} open={media} onOpenChange={setMedia} onPick={a => onImage(a.url, a.alt_text)} />
    <Dialog open={frameOpen} onOpenChange={setFrameOpen}><DialogContent><DialogHeader><DialogTitle>Adjust image</DialogTitle><DialogDescription>Framing does not change the original file. Gallery framing applies to this section’s photos.</DialogDescription></DialogHeader>
      {previewImage && <div className="aspect-[4/3] overflow-hidden rounded-xl"><img src={previewImage} alt="Framing preview" className="h-full w-full object-cover" style={{ objectPosition: `${frame.x}% ${frame.y}%`, transform: `scale(${frame.zoom})`, transformOrigin: `${frame.x}% ${frame.y}%` }} /></div>}
      <label className="space-y-1 text-sm">Image description<Input aria-label="Selected image description" maxLength={500} value={alt} onChange={e => setAlt(e.target.value)} /></label>
      {([['x','Horizontal position',0,100],['y','Vertical position',0,100],['zoom','Zoom',1,2]] as const).map(([key,label,min,max]) => <label key={key} className="space-y-2 text-sm">{label}<input aria-label={label} type="range" min={min} max={max} step={key === "zoom" ? 0.05 : 1} value={frame[key]} className="w-full" onChange={e => setFrame({ ...frame, [key]: Number(e.target.value) })} /><span>{frame[key]}{key === "zoom" ? "×" : "%"}</span></label>)}
      <div className="flex gap-2"><Button onClick={() => { onFrame(frame, alt); setFrameOpen(false); }}>Apply framing</Button><Button variant="outline" onClick={() => { onFrame(undefined); setFrameOpen(false); }}>Restore framing</Button></div>
    </DialogContent></Dialog>
  </div>;
}