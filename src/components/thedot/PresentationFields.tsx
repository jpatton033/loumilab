import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { DotPresentation } from '@/lib/thedot/presentation';
export default function PresentationFields({ value, onChange }: { value: DotPresentation; onChange: (value: DotPresentation) => void }) {
  const set = (key: keyof DotPresentation, next: string) => onChange({ ...value, [key]: next });
  return <section className="space-y-5 rounded-3xl border border-border bg-card p-6" aria-label="Presentation">
    <h2 className="text-lg font-semibold">Presentation</h2><p className="text-sm text-muted-foreground">Website appearance only. Save before opening Preview. Email design and delivery are unchanged.</p>
    <div className="grid gap-4 sm:grid-cols-2">
      <div><Label htmlFor="dot-layout">Layout</Label><Select value={value.layout} onValueChange={v => set('layout', v)}><SelectTrigger id="dot-layout"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="classic">Classic</SelectItem><SelectItem value="cover">Cover story</SelectItem><SelectItem value="photo">Photo essay</SelectItem></SelectContent></Select></div>
      <div><Label htmlFor="dot-theme">Theme</Label><Select value={value.theme} onValueChange={v => set('theme', v)}><SelectTrigger id="dot-theme"><SelectValue /></SelectTrigger><SelectContent>{['ivory','monochrome','burgundy','forest'].map(v => <SelectItem key={v} value={v}>{v[0].toUpperCase()+v.slice(1)}</SelectItem>)}</SelectContent></Select></div>
    </div>
    <div><Label htmlFor="dot-quote">Pull quote (optional)</Label><Textarea id="dot-quote" value={value.pull_quote} maxLength={600} onChange={e => set('pull_quote', e.target.value)} /></div>
    <div><Label htmlFor="dot-attribution">Quote attribution (optional)</Label><Input id="dot-attribution" value={value.attribution} maxLength={120} onChange={e => set('attribution', e.target.value)} /></div>
    <div><Label htmlFor="dot-question">Reader question (optional)</Label><Input id="dot-question" value={value.question} maxLength={300} onChange={e => set('question', e.target.value)} /></div>
    <div><Label htmlFor="dot-perspective">Editorial perspective (optional)</Label><Textarea id="dot-perspective" value={value.perspective} maxLength={2000} onChange={e => set('perspective', e.target.value)} /><p className="mt-2 text-xs text-muted-foreground">Both question and perspective are required to show the reflection. Reader responses are not collected.</p></div>
  </section>;
}
