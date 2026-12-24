import { Phone, Siren } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { SOS_NUMBERS } from "@/lib/morocco";

export function SosNumbers() {
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {SOS_NUMBERS.map((s) => (
        <a key={s.number} href={`tel:${s.number}`}
          className="flex items-center justify-between gap-3 rounded-xl bg-destructive px-4 py-3 font-semibold text-destructive-foreground transition-opacity hover:opacity-90">
          <span className="flex items-center gap-2"><Phone className="h-4 w-4" /> {s.label}</span>
          <span className="text-2xl font-extrabold">{s.number}</span>
        </a>
      ))}
    </div>
  );
}

export function SosButton() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" aria-label="SOS — numéros d'urgence"
          className="fixed bottom-4 left-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-destructive font-extrabold text-destructive-foreground shadow-float transition-transform hover:scale-105">
          SOS
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Siren className="h-5 w-5 text-destructive" /> Urgence au Maroc</DialogTitle>
          <DialogDescription>Touchez un numéro pour appeler immédiatement.</DialogDescription>
        </DialogHeader>
        <SosNumbers />
      </DialogContent>
    </Dialog>
  );
}
