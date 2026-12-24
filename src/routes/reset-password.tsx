import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nouveau mot de passe — Bladi Tour" },
      { name: "description", content: "Choisissez un nouveau mot de passe pour votre compte Bladi Tour." },
      { property: "og:title", content: "Nouveau mot de passe — Bladi Tour" },
      { property: "og:description", content: "Changer le mot de passe de votre compte Bladi Tour." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setReady(true);
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success("Mot de passe modifié.");
    void navigate({ to: "/", replace: true });
  }

  return (
    <div className="container-page flex justify-center py-12">
      <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-3xl border border-border bg-card p-6 shadow-card sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">Nouveau mot de passe</h1>
        {ready ? (
          <>
            <div><Label htmlFor="pw">Mot de passe (8 caractères min.)</Label><Input id="pw" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
            <Button type="submit" className="w-full" disabled={busy}>Enregistrer</Button>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Ouvrez cette page depuis le lien reçu par email pour choisir un nouveau mot de passe.</p>
        )}
      </form>
    </div>
  );
}
