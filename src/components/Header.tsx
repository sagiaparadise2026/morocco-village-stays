import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarCheck, Home, LogIn, LogOut, Menu, Search, ShieldCheck, UserRound } from "lucide-react";
import { Logo } from "@/components/Logo";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export function Header() {
  const { user, isAdmin, profile } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="container-page grid h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="flex min-w-0 items-center gap-8">
          <Link to="/" aria-label="Bladi Tour — accueil"><Logo /></Link>
          <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
            <Link to="/recherche" className="hover:text-foreground" activeProps={{ className: "text-foreground" }}>Explorer</Link>
            <Link to="/" hash="regions" className="hover:text-foreground">Les 12 régions</Link>
            <Link to="/proprietaire" className="hover:text-foreground" activeProps={{ className: "text-foreground" }}>Proposer ma maison</Link>
          </nav>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label="Menu du compte"
              className="flex shrink-0 items-center gap-2 rounded-full border border-border bg-card py-1.5 pl-3 pr-1.5 shadow-card transition-shadow hover:shadow-float">
              <Menu className="h-4 w-4 text-foreground" />
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                {user ? (profile?.full_name || user.email || "?").charAt(0).toUpperCase() : <UserRound className="h-4 w-4" />}
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            {user ? <DropdownMenuLabel className="truncate">{profile?.full_name || user.email}</DropdownMenuLabel> : null}
            <DropdownMenuItem asChild><Link to="/recherche"><Search className="h-4 w-4" /> Explorer les maisons</Link></DropdownMenuItem>
            {user ? (
              <>
                <DropdownMenuItem asChild><Link to="/compte"><CalendarCheck className="h-4 w-4" /> Mes réservations</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link to="/proprietaire"><Home className="h-4 w-4" /> Espace propriétaire</Link></DropdownMenuItem>
                {isAdmin ? <DropdownMenuItem asChild><Link to="/admin"><ShieldCheck className="h-4 w-4" /> Administration</Link></DropdownMenuItem> : null}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void signOut()}><LogOut className="h-4 w-4" /> Déconnexion</DropdownMenuItem>
              </>
            ) : (
              <>
                <DropdownMenuItem asChild><Link to="/proprietaire"><Home className="h-4 w-4" /> Proposer ma maison</Link></DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild><Link to="/auth"><LogIn className="h-4 w-4" /> Connexion / Inscription</Link></DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-20 border-t border-border bg-secondary">
      <div className="container-page grid gap-8 py-10 sm:grid-cols-3">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">Découvrez le vrai Maroc, village par village.</p>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-foreground">Voyageurs</p>
          <ul className="mt-2 space-y-1.5 text-muted-foreground">
            <li><Link to="/recherche" className="hover:text-foreground">Explorer les maisons</Link></li>
            <li><Link to="/" hash="regions" className="hover:text-foreground">Les 12 régions</Link></li>
            <li><Link to="/compte" className="hover:text-foreground">Mes réservations</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-foreground">Propriétaires</p>
          <ul className="mt-2 space-y-1.5 text-muted-foreground">
            <li><Link to="/proprietaire" className="hover:text-foreground">Proposer ma maison</Link></li>
            <li>Urgences : 15 Ambulance · 19 Police · 177 Gendarmerie</li>
          </ul>
        </div>
      </div>
      <p className="border-t border-border py-4 text-center text-xs text-muted-foreground">© Bladi Tour — بلادي تور</p>
    </footer>
  );
}
