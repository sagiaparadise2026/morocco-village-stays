import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { LogoMark } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Connexion — Bladi Tour" },
      { name: "description", content: "Connectez-vous ou créez votre compte Bladi Tour, voyageur ou propriétaire." },
      { property: "og:title", content: "Connexion — Bladi Tour" },
      { property: "og:description", content: "Compte voyageur ou propriétaire Bladi Tour." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function GoogleButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" disabled={busy}
      onClick={async () => {
        setBusy(true);
        const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
        if ("error" in r && r.error) toast.error("La connexion Google a échoué.");
        setBusy(false);
      }}
      className="flex h-11 w-full items-center justify-center gap-[10px] rounded-full border px-3 text-sm font-medium disabled:opacity-60"
      style={{ backgroundColor: "#FFFFFF", borderColor: "#747775", color: "#1F1F1F" }}>
      <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
      Continuer avec Google
    </button>
  );
}

function AuthPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [language, setLanguage] = useState("fr");
  const [accountType, setAccountType] = useState("tourist");

  useEffect(() => {
    if (!loading && user) void navigate({ to: "/", replace: true });
  }, [user, loading, navigate]);

  async function signIn(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) toast.error("Email ou mot de passe incorrect, ou email pas encore confirmé.");
  }

  async function signUp(e: FormEvent) {
    e.preventDefault();
    if (password.length < 8) return void toast.error("Le mot de passe doit contenir au moins 8 caractères.");
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(), password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: fullName.trim().slice(0, 100), phone: phone.trim().slice(0, 40), language, account_type: accountType },
      },
    });
    setBusy(false);
    if (error) return void toast.error(error.message);
    if (!data.session) setSent("Vérifiez votre boîte mail et cliquez sur le lien de confirmation pour activer votre compte.");
  }

  async function forgot() {
    if (!email.trim()) return void toast.error("Saisissez d'abord votre email.");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    if (error) toast.error(error.message);
    else setSent("Un lien pour changer votre mot de passe vient de vous être envoyé.");
  }

  return (
    <div className="container-page flex justify-center py-10">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-card sm:p-8">
        <div className="flex flex-col items-center text-center">
          <LogoMark className="h-14 w-14 rounded-2xl border border-border" />
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-foreground">Bienvenue sur Bladi Tour</h1>
          <p className="mt-1 text-sm text-muted-foreground">Voyageur ou propriétaire, un seul compte.</p>
        </div>
        {sent ? <p role="status" className="mt-5 rounded-xl bg-secondary p-4 text-sm text-secondary-foreground">{sent}</p> : null}
        <div className="mt-6"><GoogleButton /></div>
        <p className="my-4 text-center text-xs text-muted-foreground">ou avec votre email</p>
        <Tabs defaultValue="in">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="in">Connexion</TabsTrigger>
            <TabsTrigger value="up">Inscription</TabsTrigger>
          </TabsList>
          <TabsContent value="in">
            <form onSubmit={signIn} className="mt-4 space-y-4">
              <div><Label htmlFor="email-in">Email</Label><Input id="email-in" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
              <div><Label htmlFor="pw-in">Mot de passe</Label><Input id="pw-in" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
              <Button type="submit" className="w-full" disabled={busy}>Se connecter</Button>
              <button type="button" onClick={() => void forgot()} className="block w-full text-center text-sm text-primary underline">Mot de passe oublié ?</button>
            </form>
          </TabsContent>
          <TabsContent value="up">
            <form onSubmit={signUp} className="mt-4 space-y-4">
              <div>
                <Label>Je suis</Label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {[["tourist", "Voyageur"], ["owner", "Propriétaire"]].map(([v, l]) => (
                    <button key={v} type="button" onClick={() => setAccountType(v ?? "tourist")} aria-pressed={accountType === v}
                      className={`rounded-xl border px-3 py-2.5 text-sm font-semibold ${accountType === v ? "border-primary bg-secondary text-secondary-foreground" : "border-border text-muted-foreground"}`}>{l}</button>
                  ))}
                </div>
              </div>
              <div><Label htmlFor="name">Nom complet</Label><Input id="name" required maxLength={100} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} /></div>
              <div><Label htmlFor="phone">Téléphone WhatsApp</Label><Input id="phone" type="tel" maxLength={40} placeholder="+212 6…" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
              <div>
                <Label>Langue</Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger aria-label="Langue"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fr">Français</SelectItem><SelectItem value="ar">العربية</SelectItem>
                    <SelectItem value="en">English</SelectItem><SelectItem value="es">Español</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label htmlFor="email-up">Email</Label><Input id="email-up" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
              <div><Label htmlFor="pw-up">Mot de passe (8 caractères min.)</Label><Input id="pw-up" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
              <Button type="submit" className="w-full" disabled={busy}>Créer mon compte</Button>
            </form>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
