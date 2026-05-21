import { Link } from "@tanstack/react-router";
import { Gauge, Fuel, Settings2, MapPin } from "lucide-react";

export type VehicleCardData = {
  id: string;
  brand: string;
  model: string;
  version: string | null;
  year: number;
  price: number;
  mileage: number;
  fuel: string;
  transmission: string;
  city: string | null;
  region: string | null;
  status: string;
  cover?: string | null;
};

function formatCLP(n: number) {
  return new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(n);
}

export function VehicleCard({ v }: { v: VehicleCardData }) {
  const sold = v.status === "sold";
  return (
    <Link
      to="/vehicle/$id"
      params={{ id: v.id }}
      className="group relative flex flex-col overflow-hidden rounded-xl border bg-card transition hover:shadow-lg"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {v.cover ? (
          <img src={v.cover} alt={`${v.brand} ${v.model}`} className="h-full w-full object-cover transition group-hover:scale-105" loading="lazy" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground text-sm">Sin foto</div>
        )}
        <div className="pointer-events-none absolute left-0 top-0 z-10 h-24 w-24 overflow-hidden">
          <span
            className={`absolute left-[-46px] top-[22px] w-[170px] -rotate-45 py-1 text-center text-sm font-extrabold tracking-wider text-white shadow-md ${
              sold ? "bg-red-600" : "bg-blue-600"
            }`}
          >
            {sold ? "VENDIDO!" : "DISPONIBLE"}
          </span>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 font-semibold">
            {v.brand} {v.model}
          </h3>
          <span className="shrink-0 rounded bg-secondary px-2 py-0.5 text-xs font-medium">{v.year}</span>
        </div>
        {v.version && <p className="line-clamp-1 text-xs text-muted-foreground">{v.version}</p>}
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1"><Gauge className="h-3.5 w-3.5" />{v.mileage.toLocaleString("es-CL")} km</span>
          <span className="inline-flex items-center gap-1"><Settings2 className="h-3.5 w-3.5" />{v.transmission}</span>
          <span className="inline-flex items-center gap-1"><Fuel className="h-3.5 w-3.5" />{v.fuel}</span>
        </div>
        {(v.city || v.region) && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" />{[v.city, v.region].filter(Boolean).join(", ")}
          </span>
        )}
        <div className="mt-auto pt-2 text-lg font-bold text-primary">{formatCLP(v.price)}</div>
      </div>
    </Link>
  );
}
