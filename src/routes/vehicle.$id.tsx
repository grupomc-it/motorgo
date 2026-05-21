import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { supabase } from "@/integrations/supabase/client";
import { Gauge, Fuel, Settings2, MapPin, Calendar, Palette, Car } from "lucide-react";

export const Route = createFileRoute("/vehicle/$id")({ component: VehicleDetail });

function formatCLP(n: number) {
  return new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(n);
}

function VehicleDetail() {
  const { id } = Route.useParams();
  const [v, setV] = useState<any>(null);
  const [photos, setPhotos] = useState<{ url: string }[]>([]);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("vehicles").select("*, vehicle_photos(url, position)").eq("id", id).maybeSingle();
      if (data) {
        setV(data);
        const p = (data.vehicle_photos ?? []).sort((a: any, b: any) => a.position - b.position);
        setPhotos(p);
      }
      setLoading(false);
    })();
  }, [id]);

  if (loading) return <div className="min-h-screen"><Navbar /><div className="p-10 text-center text-muted-foreground">Cargando...</div></div>;
  if (!v) return <div className="min-h-screen"><Navbar /><div className="p-10 text-center"><p>Vehículo no encontrado.</p><Link to="/" className="text-primary underline">Volver</Link></div></div>;

  const sold = v.status === "sold";

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">← Volver al marketplace</Link>
        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr]">
          <div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-muted">
              {photos[active] ? (
                <img src={photos[active].url} className="h-full w-full object-cover" alt={`${v.brand} ${v.model}`} />
              ) : (
                <div className="flex h-full items-center justify-center text-muted-foreground">Sin foto</div>
              )}
              {sold && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15">
                  <span className="-rotate-12 border-4 border-red-600 bg-white/85 px-8 py-3 text-4xl font-black tracking-widest text-red-600 shadow-xl">VENDIDO</span>
                </div>
              )}
            </div>
            {photos.length > 1 && (
              <div className="mt-3 grid grid-cols-6 gap-2">
                {photos.map((p, i) => (
                  <button key={i} onClick={() => setActive(i)} className={`aspect-square overflow-hidden rounded-md border-2 ${i === active ? "border-primary" : "border-transparent"}`}>
                    <img src={p.url} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div className="mt-6 rounded-xl border bg-card p-6">
              <h2 className="font-semibold">Descripción</h2>
              <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">{v.description || "Sin descripción."}</p>
            </div>
          </div>

          <aside className="space-y-4">
            <div className="rounded-xl border bg-card p-6">
              <p className="text-sm text-muted-foreground">{v.condition} · {v.body_type}</p>
              <h1 className="mt-1 text-2xl font-bold">{v.brand} {v.model}</h1>
              {v.version && <p className="text-sm text-muted-foreground">{v.version}</p>}
              <p className="mt-4 text-3xl font-bold text-primary">{formatCLP(v.price)}</p>
              {sold && <p className="mt-2 inline-block rounded bg-red-100 px-2 py-1 text-xs font-bold text-red-700">VENDIDO</p>}
            </div>
            <div className="rounded-xl border bg-card p-6">
              <h3 className="mb-3 font-semibold">Especificaciones</h3>
              <ul className="grid grid-cols-2 gap-3 text-sm">
                <Spec icon={Calendar} label="Año" value={v.year} />
                <Spec icon={Gauge} label="Km" value={v.mileage.toLocaleString("es-CL")} />
                <Spec icon={Fuel} label="Combustible" value={v.fuel} />
                <Spec icon={Settings2} label="Transmisión" value={v.transmission} />
                <Spec icon={Car} label="Carrocería" value={v.body_type} />
                <Spec icon={Palette} label="Color" value={v.color || "—"} />
                <Spec icon={MapPin} label="Ubicación" value={[v.city, v.region].filter(Boolean).join(", ") || "—"} />
              </ul>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

function Spec({ icon: Icon, label, value }: any) {
  return (
    <li className="flex items-start gap-2">
      <Icon className="mt-0.5 h-4 w-4 text-primary" />
      <div><p className="text-xs text-muted-foreground">{label}</p><p className="font-medium">{value}</p></div>
    </li>
  );
}
