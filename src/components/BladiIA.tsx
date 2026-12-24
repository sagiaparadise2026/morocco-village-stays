import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Send, Sparkles, X } from "lucide-react";
import { askBladi } from "@/lib/bladi-ia.functions";
import type { BladiSuggestion } from "@/lib/bladi-types";
import { formatDH } from "@/lib/pricing";

type Lang = "fr" | "ar" | "en" | "es";
type Msg = { role: "user" | "assistant"; content: string; houses?: BladiSuggestion[] };

const UI: Record<Lang, { hello: string; placeholder: string; error: string; thinking: string }> = {
  fr: { hello: "Salam ! Je suis Bladi IA. Donnez-moi votre budget par nuit et la région qui vous attire : je vous propose 3 maisons.", placeholder: "Ex. 400 DH, montagne près de Marrakech", error: "Bladi IA est indisponible pour le moment. Réessayez dans un instant.", thinking: "Bladi IA réfléchit…" },
  ar: { hello: "سلام! أنا بلادي IA. أخبرني بميزانيتك لليلة والجهة التي تفضلها وسأقترح عليك 3 منازل.", placeholder: "مثال: 400 درهم، جبال قرب مراكش", error: "بلادي IA غير متاح حالياً. حاول بعد قليل.", thinking: "بلادي IA يفكر…" },
  en: { hello: "Salam! I'm Bladi IA. Tell me your budget per night and the region you like — I'll suggest 3 houses.", placeholder: "e.g. 400 DH, mountains near Marrakech", error: "Bladi IA is unavailable right now. Please try again shortly.", thinking: "Bladi IA is thinking…" },
  es: { hello: "¡Salam! Soy Bladi IA. Dime tu presupuesto por noche y la región que te gusta: te propongo 3 casas.", placeholder: "Ej. 400 DH, montaña cerca de Marrakech", error: "Bladi IA no está disponible ahora. Inténtalo de nuevo en un momento.", thinking: "Bladi IA está pensando…" },
};

export function BladiIA() {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<Lang>("fr");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const ask = useServerFn(askBladi);
  const t = UI[lang];

  const mutation = useMutation({
    mutationFn: (history: Msg[]) =>
      ask({ data: { lang, messages: history.slice(-10).map((m) => ({ role: m.role, content: m.content.slice(0, 1500) })) } }),
    onSuccess: (r) => setMsgs((p) => [...p, r.error || !r.reply ? { role: "assistant", content: t.error } : { role: "assistant", content: r.reply, houses: r.houses }]),
    onError: () => setMsgs((p) => [...p, { role: "assistant", content: t.error }]),
  });

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [msgs, mutation.isPending]);

  function send(e: FormEvent) {
    e.preventDefault();
    const content = text.trim();
    if (!content || mutation.isPending) return;
    const next: Msg[] = [...msgs, { role: "user", content }];
    setMsgs(next);
    setText("");
    mutation.mutate(next.filter((m) => m.content !== t.error));
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full bg-sun px-5 py-3.5 text-sm font-bold text-sun-foreground shadow-float transition-transform hover:scale-105">
        <Sparkles className="h-4 w-4" /> Bladi IA
      </button>
    );
  }

  return (
    <div role="dialog" aria-label="Bladi IA" className="fixed inset-x-2 bottom-2 z-50 flex max-h-[80vh] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-float sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[380px]">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 bg-primary px-4 py-3 text-primary-foreground">
        <p className="flex items-center gap-2 font-bold"><Sparkles className="h-4 w-4 text-sun" /> Bladi IA</p>
        <div className="flex items-center gap-1">
          {(["fr", "ar", "en", "es"] as const).map((l) => (
            <button key={l} type="button" onClick={() => setLang(l)} aria-pressed={lang === l}
              className={`rounded-md px-1.5 py-0.5 text-xs font-bold uppercase ${lang === l ? "bg-sun text-sun-foreground" : "text-primary-foreground/80 hover:text-primary-foreground"}`}>{l}</button>
          ))}
          <button type="button" onClick={() => setOpen(false)} aria-label="Fermer" className="ml-1 rounded-md p-1 hover:bg-primary-foreground/10"><X className="h-4 w-4" /></button>
        </div>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        <p dir="auto" className="w-fit max-w-[90%] rounded-2xl rounded-tl-sm bg-secondary px-3 py-2 text-sm text-foreground">{t.hello}</p>
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
            <div className="max-w-[90%] space-y-2">
              <p dir="auto" className={`whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${m.role === "user" ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-tl-sm bg-secondary text-foreground"}`}>{m.content}</p>
              {m.houses?.map((h) => (
                <Link key={h.id} to="/maisons/$id" params={{ id: h.id }} onClick={() => setOpen(false)}
                  className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl border border-border bg-card p-2 hover:bg-secondary">
                  {h.photo ? <img src={h.photo} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" /> : <span className="h-14 w-14 rounded-lg bg-muted" />}
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-foreground">{h.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{h.place}</span>
                    <span className="block text-xs font-bold text-primary">{formatDH(h.price)} / nuit</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ))}
        {mutation.isPending ? <p className="text-xs text-muted-foreground">{t.thinking}</p> : null}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="flex items-center gap-2 border-t border-border p-3">
        <input dir="auto" value={text} onChange={(e) => setText(e.target.value)} maxLength={1500} placeholder={t.placeholder} aria-label={t.placeholder}
          className="min-w-0 flex-1 rounded-full border border-input bg-background px-4 py-2 text-sm text-foreground outline-hidden focus:ring-2 focus:ring-ring" />
        <button type="submit" disabled={mutation.isPending || !text.trim()} aria-label="Envoyer"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-50"><Send className="h-4 w-4" /></button>
      </form>
    </div>
  );
}
