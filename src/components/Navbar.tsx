import { Link } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import logo from "@/assets/logo.png";

export function Navbar() {
  const { user } = useAuth();
  return (
    <header className="sticky top-0 z-40 border-b bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <img src={logo} alt="MotorGo Automotriz" className="h-10 w-10 rounded-full object-contain" />
          <span className="text-lg font-bold tracking-tight">
            Motor<span className="text-primary">GO</span>
          </span>
        </Link>
        <nav className="flex items-center gap-2">
          <Link to="/" className="hidden text-sm font-medium text-muted-foreground hover:text-foreground sm:block">
            Marketplace
          </Link>
          {user ? (
            <>
              <Link to="/mis-publicaciones">
                <Button variant="ghost" size="sm">Mis publicaciones</Button>
              </Link>
              <Link to="/publicar">
                <Button size="sm">Publicar</Button>
              </Link>
              <Button variant="outline" size="sm" onClick={() => supabase.auth.signOut()}>
                Salir
              </Button>
            </>
          ) : (
            <Link to="/auth">
              <Button size="sm">Ingresar</Button>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
