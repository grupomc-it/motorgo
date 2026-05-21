import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { VehicleCard, type VehicleCardData } from "@/components/VehicleCard";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/mis-publicaciones")({ component: Mine });

function Mine() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  const [items, setItems] = useState<VehicleCardData[]>([]);
  useEffect(() => { if (!loading && !user) nav({ to: "/auth" }); }, [user, loading, nav]);

  async function load() {
    if (!user) return;
    const { data } = await supabase.from("vehicles").select("*, vehicle_photos(url, position)").eq("user_id", user.id).order("created_at", { ascending: false });
    setItems((data ?? []).map((v: any) => ({ ...v, cover: (v.vehicle_photos ?? []).sort((a: any, b: any) => a.position - b.position)[0]?.url ?? null })));
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [user]);

  async function toggleSold(id: string, current: string) {
    const next = current === "sold" ? "available" : "sold";
    const { error } = await supabase.from("vehicles").update({ status: next }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(next === "sold" ? "Marcado como vendido" : "Marcado como disponible");
    load();
  }

  async function remove(id: string) {
    if (!confirm("¿Eliminar publicación?")) return;
    const { error } = await supabase.from("vehicles").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Eliminada");
    load();
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold">Mis publicaciones</h1>
          <Link to="/publicar"><Button>Nueva publicación</Button></Link>
        </div>
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed p-12 text-center text-muted-foreground">
            Aún no tienes publicaciones. <Link to="/publicar" className="text-primary underline">Crear ahora</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((v) => (
              <div key={v.id} className="space-y-2">
                <VehicleCard v={v} />
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => toggleSold(v.id, v.status)}>
                    {v.status === "sold" ? "Marcar disponible" : "Marcar vendido"}
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => remove(v.id)}>Eliminar</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
