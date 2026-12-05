import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { APPOINTMENT_STATUS, WEEKDAYS, formatDuration, formatWhen, hoursProblem, type HoursRow } from "@/lib/sites/appointments";

const card = "rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8";
const TZS = ["America/New_York", "America/Chicago", "America/Denver", "America/Phoenix", "America/Los_Angeles", "America/Anchorage", "Pacific/Honolulu"];

export default function AppointmentsPanel({ merchantId, bookingUrl }: { merchantId: string; bookingUrl?: string }) {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"upcoming" | "types" | "hours">("upcoming");

  const tz = useQuery({
    queryKey: ["appt-tz", merchantId],
    queryFn: async () => {
      const { data, error } = await supabase.from("merchants").select("booking_timezone").eq("id", merchantId).single();
      if (error) throw error; return data.booking_timezone as string;
    },
  });
  const timeZone = tz.data ?? "America/New_York";

  const appts = useQuery({
    queryKey: ["appointments", merchantId],
    queryFn: async () => {
      const { data, error } = await supabase.from("appointments")
        .select("id,type_name,customer_name,customer_email,customer_phone,notes,starts_at,ends_at,status")
        .eq("merchant_id", merchantId).gte("starts_at", new Date(Date.now() - 7 * 86400000).toISOString())
        .order("starts_at").limit(500);
      if (error) throw error; return data ?? [];
    },
  });
  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("appointments").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["appointments", merchantId] }),
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className={card}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-display font-semibold">Appointments</p>
            <p className="mt-1 text-sm text-muted-foreground">Customers pick a time from your open hours. Two bookings can never overlap.</p>
          </div>
          {bookingUrl && (
            <div className="flex gap-2">
              <Button asChild size="sm" variant="outline"><a href={bookingUrl} target="_blank" rel="noreferrer">Open booking page</a></Button>
              <Button size="sm" onClick={() => { navigator.clipboard.writeText(new URL(bookingUrl, window.location.origin).toString()); toast.success("Booking link copied"); }}>Copy link</Button>
            </div>
          )}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {(["upcoming", "types", "hours"] as const).map((t) => (
            <Button key={t} size="sm" variant={tab === t ? "default" : "outline"} onClick={() => setTab(t)}>
              {t === "upcoming" ? "Bookings" : t === "types" ? "Services" : "Hours"}
            </Button>
          ))}
        </div>
      </div>

      {tab === "upcoming" && (
        <div className={card}>
          {appts.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : !appts.data?.length ? (
            <p className="text-sm text-muted-foreground">No bookings yet. Add a service and your hours, then share your booking link.</p>
          ) : (
            <ul className="divide-y divide-border">
              {appts.data.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div className="min-w-0">
                    <p className="font-medium">{formatWhen(a.starts_at, timeZone)} · {a.type_name}</p>
                    <p className="text-sm text-muted-foreground">{a.customer_name}{a.customer_email ? ` · ${a.customer_email}` : ""}{a.customer_phone ? ` · ${a.customer_phone}` : ""}</p>
                    {a.notes && <p className="mt-1 text-sm text-muted-foreground">“{a.notes}”</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={a.status === "booked" ? "default" : "secondary"}>{APPOINTMENT_STATUS[a.status] ?? a.status}</Badge>
                    {a.status === "booked" && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => setStatus.mutate({ id: a.id, status: "completed" })}>Done</Button>
                        <Button size="sm" variant="outline" onClick={() => setStatus.mutate({ id: a.id, status: "no_show" })}>No-show</Button>
                        <Button size="sm" variant="ghost" onClick={() => { if (confirm("Cancel this booking? The time opens up again.")) setStatus.mutate({ id: a.id, status: "cancelled" }); }}>Cancel</Button>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {tab === "types" && <TypesEditor merchantId={merchantId} />}
      {tab === "hours" && <HoursEditor merchantId={merchantId} timeZone={timeZone} />}
    </div>
  );
}

function TypesEditor({ merchantId }: { merchantId: string }) {
  const qc = useQueryClient();
  const [name, setName] = useState(""); const [dur, setDur] = useState("60"); const [buf, setBuf] = useState("0"); const [price, setPrice] = useState("");
  const types = useQuery({
    queryKey: ["appt-types", merchantId],
    queryFn: async () => {
      const { data, error } = await supabase.from("appointment_types").select("id,name,duration_min,buffer_min,price_cents,active").eq("merchant_id", merchantId).order("name");
      if (error) throw error; return data ?? [];
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["appt-types", merchantId] });
  const add = async () => {
    const d = Number(dur), b = Number(buf), p = price.trim() ? Math.round(Number(price) * 100) : null;
    if (!name.trim() || !(d >= 5 && d <= 480) || !(b >= 0 && b <= 240) || (p !== null && !(p >= 0))) return toast.error("Check the name, length (5–480 min), break and price");
    const { error } = await supabase.from("appointment_types").insert({ merchant_id: merchantId, name: name.trim(), duration_min: d, buffer_min: b, price_cents: p });
    if (error) return toast.error(error.message);
    setName(""); setPrice(""); refresh();
  };
  const toggle = async (id: string, active: boolean) => {
    const { error } = await supabase.from("appointment_types").update({ active }).eq("id", id);
    if (error) toast.error(error.message); else refresh();
  };
  return (
    <div className={card}>
      <p className="font-display font-semibold">Services customers can book</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-[2fr_1fr_1fr_1fr_auto]">
        <Input placeholder="Name, e.g. Consultation" value={name} onChange={(e) => setName(e.target.value)} aria-label="Service name" />
        <Input type="number" min={5} max={480} value={dur} onChange={(e) => setDur(e.target.value)} aria-label="Length in minutes" />
        <Input type="number" min={0} max={240} value={buf} onChange={(e) => setBuf(e.target.value)} aria-label="Break after, minutes" />
        <Input type="number" min={0} step="0.01" placeholder="Price (optional)" value={price} onChange={(e) => setPrice(e.target.value)} aria-label="Price" />
        <Button onClick={add}>Add</Button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Length and break are in minutes. The price is shown to customers; payment is arranged with you.</p>
      <ul className="mt-5 divide-y divide-border">
        {(types.data ?? []).map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 py-3">
            <div>
              <p className="font-medium">{t.name}</p>
              <p className="text-sm text-muted-foreground">{formatDuration(t.duration_min)}{t.buffer_min ? ` + ${t.buffer_min} min break` : ""}{t.price_cents != null ? ` · $${(t.price_cents / 100).toFixed(2)}` : ""}</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => toggle(t.id, !t.active)}>{t.active ? "Hide" : "Show"}</Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HoursEditor({ merchantId, timeZone }: { merchantId: string; timeZone: string }) {
  const qc = useQueryClient();
  const [rows, setRows] = useState<HoursRow[]>([]); const [zone, setZone] = useState(timeZone); const [saving, setSaving] = useState(false);
  const hours = useQuery({
    queryKey: ["appt-hours", merchantId],
    queryFn: async () => {
      const { data, error } = await supabase.from("appointment_availability").select("weekday,start_time,end_time").eq("merchant_id", merchantId).order("weekday").order("start_time");
      if (error) throw error; return (data ?? []).map((r) => ({ ...r, start_time: r.start_time.slice(0, 5), end_time: r.end_time.slice(0, 5) }));
    },
  });
  useEffect(() => { if (hours.data) setRows(hours.data); }, [hours.data]);
  useEffect(() => setZone(timeZone), [timeZone]);
  const save = async () => {
    const p = hoursProblem(rows); if (p) return toast.error(p);
    setSaving(true);
    try {
      const del = await supabase.from("appointment_availability").delete().eq("merchant_id", merchantId);
      if (del.error) throw del.error;
      if (rows.length) { const ins = await supabase.from("appointment_availability").insert(rows.map((r) => ({ ...r, merchant_id: merchantId }))); if (ins.error) throw ins.error; }
      const tzr = await supabase.from("merchants").update({ booking_timezone: zone }).eq("id", merchantId); if (tzr.error) throw tzr.error;
      toast.success("Hours saved");
      qc.invalidateQueries({ queryKey: ["appt-hours", merchantId] }); qc.invalidateQueries({ queryKey: ["appt-tz", merchantId] });
    } catch (e) { toast.error((e as Error).message); } finally { setSaving(false); }
  };
  return (
    <div className={card}>
      <p className="font-display font-semibold">Weekly hours</p>
      <label className="mt-4 block text-sm">Time zone
        <select className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm sm:w-72" value={zone} onChange={(e) => setZone(e.target.value)}>
          {[...new Set([zone, ...TZS])].map((z) => <option key={z} value={z}>{z.replace("_", " ")}</option>)}
        </select>
      </label>
      <div className="mt-5 space-y-3">
        {WEEKDAYS.map((label, d) => (
          <div key={d} className="flex flex-wrap items-center gap-2">
            <span className="w-24 text-sm font-medium">{label}</span>
            {rows.map((r, i) => r.weekday !== d ? null : (
              <span key={i} className="flex items-center gap-1">
                <Input type="time" className="w-28" value={r.start_time} aria-label={`${label} opens`} onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, start_time: e.target.value } : x))} />
                <span className="text-muted-foreground">–</span>
                <Input type="time" className="w-28" value={r.end_time} aria-label={`${label} closes`} onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, end_time: e.target.value } : x))} />
                <Button size="sm" variant="ghost" onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label="Remove hours">×</Button>
              </span>
            ))}
            {!rows.some((r) => r.weekday === d) && <span className="text-sm text-muted-foreground">Closed</span>}
            <Button size="sm" variant="outline" onClick={() => setRows([...rows, { weekday: d, start_time: "09:00", end_time: "17:00" }])}>Add hours</Button>
          </div>
        ))}
      </div>
      <Button className="mt-6" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save hours"}</Button>
    </div>
  );
}
