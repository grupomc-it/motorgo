import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Upload, X } from "lucide-react";

export const Route = createFileRoute("/publicar")({ component: Publicar });

const FUELS = ["Bencina", "Diésel", "Híbrido", "Eléctrico", "GLP"];
const TRANS = ["Manual", "Automática", "CVT"];
const BODIES = ["Sedán", "Hatchback", "SUV", "Camioneta", "Furgón", "Coupé", "Convertible"];

function Publicar() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  useEffect(() => { if (!loading && !user) nav({ to: "/auth" }); }, [user, loading, nav]);

  const [form, setForm] = useState({
    brand: "", model: "", version: "", year: 2024, price: 0, mileage: 0,
    fuel: "Bencina", transmission: "Manual", body_type: "Sedán",
    color: "", region: "", city: "", condition: "Usado", description: "",
  });
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  function update<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const list = Array.from(e.target.files ?? []);
    const next = [...files, ...list].slice(0, 8);
    setFiles(next);
    e.target.value = "";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (files.length === 0) return toast.error("Sube al menos una foto");
    setSubmitting(true);
    try {
      const { data: vehicle, error } = await supabase
        .from("vehicles")
        .insert({ ...form, user_id: user.id, status: "available" })
        .select()
        .single();
      if (error || !vehicle) throw error;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const ext = file.name.split(".").pop();
        const path = `${user.id}/${vehicle.id}/${Date.now()}-${i}.${ext}`;
        const { error: upErr } = await supabase.storage.from("vehicle-photos").upload(path, file);
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from("vehicle-photos").getPublicUrl(path);
        await supabase.from("vehicle_photos").insert({ vehicle_id: vehicle.id, url: pub.publicUrl, position: i });
      }
      toast.success("Publicación creada");
      nav({ to: "/vehicle/$id", params: { id: vehicle.id } });
    } catch (err: any) {
      toast.error(err.message ?? "Error al publicar");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="text-2xl font-bold">Publicar vehículo</h1>
        <p className="mt-1 text-sm text-muted-foreground">Completa los datos. Puedes subir hasta 8 fotos.</p>

        <form onSubmit={submit} className="mt-6 space-y-6 rounded-xl border bg-card p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Marca"><Input required value={form.brand} onChange={(e) => update("brand", e.target.value)} /></Field>
            <Field label="Modelo"><Input required value={form.model} onChange={(e) => update("model", e.target.value)} /></Field>
            <Field label="Versión"><Input value={form.version} onChange={(e) => update("version", e.target.value)} /></Field>
            <Field label="Año"><Input type="number" required min={1980} max={2030} value={form.year} onChange={(e) => update("year", +e.target.value)} /></Field>
            <Field label="Precio (CLP)"><Input type="number" required min={0} value={form.price} onChange={(e) => update("price", +e.target.value)} /></Field>
            <Field label="Kilometraje"><Input type="number" required min={0} value={form.mileage} onChange={(e) => update("mileage", +e.target.value)} /></Field>
            <Field label="Combustible">
              <Select value={form.fuel} onValueChange={(v) => update("fuel", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{FUELS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Transmisión">
              <Select value={form.transmission} onValueChange={(v) => update("transmission", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{TRANS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Carrocería">
              <Select value={form.body_type} onValueChange={(v) => update("body_type", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{BODIES.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Condición">
              <Select value={form.condition} onValueChange={(v) => update("condition", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Nuevo">Nuevo</SelectItem>
                  <SelectItem value="Usado">Usado</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Color"><Input value={form.color} onChange={(e) => update("color", e.target.value)} /></Field>
            <Field label="Región"><Input value={form.region} onChange={(e) => update("region", e.target.value)} /></Field>
            <Field label="Ciudad"><Input value={form.city} onChange={(e) => update("city", e.target.value)} /></Field>
          </div>
          <Field label="Descripción"><Textarea rows={4} value={form.description} onChange={(e) => update("description", e.target.value)} /></Field>

          <div>
            <Label>Fotos ({files.length}/8)</Label>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {files.map((f, i) => (
                <div key={i} className="relative aspect-square overflow-hidden rounded-lg border">
                  <img src={URL.createObjectURL(f)} className="h-full w-full object-cover" />
                  <button type="button" onClick={() => setFiles(files.filter((_, idx) => idx !== i))} className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white">
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              {files.length < 8 && (
                <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-xs text-muted-foreground hover:bg-muted">
                  <Upload className="h-5 w-5" />
                  Subir
                  <input type="file" accept="image/*" multiple className="hidden" onChange={onPick} />
                </label>
              )}
            </div>
          </div>

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? "Publicando..." : "Publicar vehículo"}
          </Button>
        </form>
      </main>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label>{label}</Label>{children}</div>;
}
