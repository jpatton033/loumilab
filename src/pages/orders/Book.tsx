import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { formatDuration, formatSlot, formatWhen, nextDays } from "@/lib/sites/appointments";

type Info = { enabled: boolean; name: string; timezone?: string; types?: { id: string; name: string; description: string | null; duration_min: number; price_cents: number | null }[] };

export default function OrdersBook() {
  const { slug = "" } = useParams();
  const [typeId, setTypeId] = useState<string | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "", notes: "" });
  const info = useQuery({
    queryKey: ["book-info", slug],
    queryFn: async () => { const { data, error } = await supabase.rpc("appointments_public_info", { _slug: slug }); if (error) throw error; return data as Info | null; },
  });
  const tz = info.data?.timezone ?? "America/New_York";
  const days = useMemo(() => nextDays(14, tz), [tz]);
  const slots = useQuery({
    queryKey: ["book-slots", slug, typeId, day],
    enabled: !!typeId && !!day,
    queryFn: async () => { const { data, error } = await supabase.rpc("appointments_open_slots", { _slug: slug, _type: typeId!, _day: day! }); if (error) throw error; return (data ?? []).map((r: { starts_at: string }) => r.starts_at); },
  });
  const book = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("appointments_book", { _slug: slug, _type: typeId!, _starts: slot!, _name: form.name, _email: form.email, _phone: form.phone, _notes: form.notes });
      if (error) throw error; return data as { starts_at: string; type: string };
    },
    onError: () => slots.refetch(),
  });

  const type = info.data?.types?.find((t) => t.id === typeId);
  const box = "rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8";

  return (
    <Layout>
      <SEOHead title={`Book with ${info.data?.name ?? "this business"}`} description="Pick a time that works for you." noindex />
      <section className="container mx-auto max-w-3xl px-4 py-28">
        {info.isLoading ? <p className="text-muted-foreground">Loading…</p> : !info.data ? (
          <p>We couldn't find this business.</p>
        ) : !info.data.enabled || !info.data.types?.length ? (
          <div className={box}><h1 className="font-hero text-3xl font-semibold">{info.data.name}.</h1><p className="mt-3 text-muted-foreground">Online booking isn't open right now. <Link className="underline" to={`/orders/store/${slug}`}>Visit the website</Link>.</p></div>
        ) : book.data ? (
          <div className={box}>
            <h1 className="font-hero text-3xl font-semibold">You're booked.</h1>
            <p className="mt-3 text-muted-foreground">{book.data.type} with {info.data.name} on {formatWhen(book.data.starts_at, tz)}. The business has your details and will contact you if anything changes.</p>
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <h1 className="font-hero text-4xl font-semibold">Book with {info.data.name}.</h1>
              <p className="mt-2 text-sm text-muted-foreground">Times are shown in {tz.replace("_", " ")}.</p>
            </div>
            <div className={box}>
              <p className="font-display font-semibold">1. Choose a service</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {info.data.types.map((t) => (
                  <button key={t.id} onClick={() => { setTypeId(t.id); setSlot(null); }} className={`rounded-2xl border p-4 text-left transition ${typeId === t.id ? "border-foreground" : "border-border"}`}>
                    <p className="font-medium">{t.name}</p>
                    <p className="text-sm text-muted-foreground">{formatDuration(t.duration_min)}{t.price_cents != null ? ` · $${(t.price_cents / 100).toFixed(2)}` : ""}</p>
                    {t.description && <p className="mt-1 text-sm text-muted-foreground">{t.description}</p>}
                  </button>
                ))}
              </div>
            </div>
            {typeId && (
              <div className={box}>
                <p className="font-display font-semibold">2. Pick a day and time</p>
                <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
                  {days.map((d) => (
                    <Button key={d} size="sm" variant={day === d ? "default" : "outline"} onClick={() => { setDay(d); setSlot(null); }}>
                      {new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}
                    </Button>
                  ))}
                </div>
                {day && (slots.isLoading ? <p className="mt-4 text-sm text-muted-foreground">Finding open times…</p> : !slots.data?.length ? (
                  <p className="mt-4 text-sm text-muted-foreground">No open times this day. Try another day.</p>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {slots.data.map((s) => <Button key={s} size="sm" variant={slot === s ? "default" : "outline"} onClick={() => setSlot(s)}>{formatSlot(s, tz)}</Button>)}
                  </div>
                ))}
              </div>
            )}
            {slot && type && (
              <form className={box} onSubmit={(e) => { e.preventDefault(); book.mutate(); }}>
                <p className="font-display font-semibold">3. Your details</p>
                <p className="mt-1 text-sm text-muted-foreground">{type.name} · {formatWhen(slot, tz)}</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Input required maxLength={120} placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-label="Full name" />
                  <Input required type="email" maxLength={320} placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} aria-label="Email" />
                  <Input type="tel" maxLength={40} placeholder="Phone (optional)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} aria-label="Phone" />
                </div>
                <Textarea className="mt-3" maxLength={2000} placeholder="Anything they should know? (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                {book.error && <p className="mt-3 text-sm text-destructive">{(book.error as Error).message}</p>}
                <Button className="mt-4" type="submit" disabled={book.isPending}>{book.isPending ? "Booking…" : "Confirm booking"}</Button>
              </form>
            )}
          </div>
        )}
      </section>
    </Layout>
  );
}
