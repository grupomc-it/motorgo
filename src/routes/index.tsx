import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { VehicleCard, type VehicleCardData } from "@/components/VehicleCard";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search } from "lucide-react";

export const Route = createFileRoute("/")({ component: Marketplace });

function Marketplace() {
  const [data, setData] = useState<VehicleCardData[]>([]);
  const [q, setQ] = useState("");
  const [brand, setBrand] = useState("all");
  const [body, setBody] = useState("all");
  const [condition, setCondition] = useState("all");
  const [sort, setSort] = useState("recent");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: vehicles } = await supabase
        .from("vehicles")
        .select("*, vehicle_photos(url, position)")
        .order("created_at", { ascending: false });
      const mapped: VehicleCardData[] = (vehicles ?? []).map((v: any) => {
        const photos = (v.vehicle_photos ?? []).sort((a: any, b: any) => a.position - b.position);
        return { ...v, cover: photos[0]?.url ?? null };
      });
      setData(mapped);
      setLoading(false);
    })();
  }, []);

  const brands = useMemo(() => Array.from(new Set(data.map((v) => v.brand))).sort(), [data]);
  const bodies = useMemo(() => Array.from(new Set(data.map((v) => (v as any).body_type ?? ""))).filter(Boolean).sort(), [data]);

  const filtered = useMemo(() => {
    let r = data;
    if (q.trim()) {
      const t = q.toLowerCase();
      r = r.filter((v) => `${v.brand} ${v.model} ${v.version ?? ""}`.toLowerCase().includes(t));
    }
    if (brand !== "all") r = r.filter((v) => v.brand === brand);
    if (body !== "all") r = r.filter((v: any) => v.body_type === body);
    if (condition !== "all") r = r.filter((v: any) => v.condition === condition);
    if (sort === "price_asc") r = [...r].sort((a, b) => a.price - b.price);
    if (sort === "price_desc") r = [...r].sort((a, b) => b.price - a.price);
    if (sort === "year_desc") r = [...r].sort((a, b) => b.year - a.year);
    return r;
  }, [data, q, brand, body, condition, sort]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <section className="border-b bg-gradient-to-br from-foreground to-foreground/90 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12">
          <h1 className="text-3xl font-bold sm:text-4xl">Marketplace de vehículos</h1>
          <p className="mt-2 max-w-2xl text-white/80">
            Encuentra autos nuevos y usados publicados por nuestra comunidad.
          </p>
          <div className="mt-6 flex flex-col gap-3 rounded-xl bg-white p-3 text-foreground shadow-lg sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Buscar marca, modelo o versión..." className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <Select value={brand} onValueChange={setBrand}>
              <SelectTrigger className="sm:w-44"><SelectValue placeholder="Marca" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las marcas</SelectItem>
                {brands.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={body} onValueChange={setBody}>
              <SelectTrigger className="sm:w-44"><SelectValue placeholder="Carrocería" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {bodies.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={condition} onValueChange={setCondition}>
              <SelectTrigger className="sm:w-36"><SelectValue placeholder="Condición" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="Nuevo">Nuevos</SelectItem>
                <SelectItem value="Usado">Usados</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-8">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">{loading ? "Cargando..." : `${filtered.length} vehículos`}</p>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Más recientes</SelectItem>
              <SelectItem value="price_asc">Precio menor a mayor</SelectItem>
              <SelectItem value="price_desc">Precio mayor a menor</SelectItem>
              <SelectItem value="year_desc">Año más nuevo</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[4/3] animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed p-12 text-center text-muted-foreground">No se encontraron vehículos.</div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((v) => <VehicleCard key={v.id} v={v} />)}
          </div>
        )}
      </main>

      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} MotorGo Automotriz · Marketplace de vehículos
      </footer>
    </div>
  );
}
