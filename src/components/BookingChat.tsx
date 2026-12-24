import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Languages, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { translateMessages } from "@/lib/bladi-ia.functions";

const LANGS = ["fr", "ar", "en", "es"] as const;
type Lang = (typeof LANGS)[number];

function ChatBody({ bookingId }: { bookingId: string }) {
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const translate = useServerFn(translateMessages);
  const [text, setText] = useState("");
  const [auto, setAuto] = useState(true);
  const lang: Lang = LANGS.find((l) => l === profile?.language) ?? "fr";

  const { data: messages = [] } = useQuery({
    queryKey: ["messages", bookingId],
    refetchInterval: 5000,
    queryFn: async () => {
      const { data, error } = await supabase.from("messages").select("id, sender_id, body, created_at").eq("booking_id", bookingId).order("created_at").limit(200);
      if (error) throw error;
      return data;
    },
  });

  const incoming = messages.filter((m) => m.sender_id !== user?.id);
  const { data: translated } = useQuery({
    queryKey: ["translations", lang, incoming.map((m) => m.id)],
    enabled: auto && incoming.length > 0,
    staleTime: Infinity,
    queryFn: async () => {
      const r = await translate({ data: { target: lang, items: incoming.slice(-30).map((m) => ({ id: m.id, text: m.body })) } });
      return Object.fromEntries(r.translations.map((t) => [t.id, t.text]));
    },
  });

  const send = useMutation({
    mutationFn: async (body: string) => {
      const { error } = await supabase.from("messages").insert({ booking_id: bookingId, sender_id: user!.id, body });
      if (error) throw error;
    },
    onSuccess: () => {
      setText("");
      void qc.invalidateQueries({ queryKey: ["messages", bookingId] });
    },
    onError: () => toast.error("Le message n'a pas pu être envoyé."),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const body = text.trim().slice(0, 2000);
    if (body && user) send.mutate(body);
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <Switch checked={auto} onCheckedChange={setAuto} /> <Languages className="h-4 w-4" /> Traduction automatique ({lang.toUpperCase()})
      </label>
      <div className="h-72 space-y-2 overflow-y-auto rounded-xl bg-secondary p-3">
        {messages.length === 0 ? <p className="text-center text-sm text-muted-foreground">Aucun message pour l'instant.</p> : null}
        {messages.map((m) => {
          const mine = m.sender_id === user?.id;
          const tr = auto && !mine ? translated?.[m.id] : undefined;
          return (
            <div key={m.id} className={mine ? "flex justify-end" : ""}>
              <div dir="auto" className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${mine ? "bg-primary text-primary-foreground" : "bg-card text-foreground"}`}>
                <p className="whitespace-pre-wrap">{tr ?? m.body}</p>
                {tr && tr !== m.body ? <p className="mt-1 border-t border-border pt-1 text-xs text-muted-foreground">Original : {m.body}</p> : null}
              </div>
            </div>
          );
        })}
      </div>
      <form onSubmit={submit} className="flex gap-2">
        <input dir="auto" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Votre message…" aria-label="Votre message"
          className="min-w-0 flex-1 rounded-full border border-input bg-background px-4 py-2 text-sm text-foreground outline-hidden focus:ring-2 focus:ring-ring" />
        <Button type="submit" size="icon" className="shrink-0 rounded-full" disabled={send.isPending || !text.trim()} aria-label="Envoyer"><Send className="h-4 w-4" /></Button>
      </form>
    </div>
  );
}

export function BookingChat({ bookingId, title }: { bookingId: string; title: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm"><MessageCircle className="h-4 w-4" /> Discussion</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Écrivez dans votre langue : chacun lit dans la sienne.</DialogDescription>
        </DialogHeader>
        <ChatBody bookingId={bookingId} />
      </DialogContent>
    </Dialog>
  );
}

export const BOOKING_STATUS: Record<string, string> = { pending: "En attente", confirmed: "Confirmée", cancelled: "Annulée" };
