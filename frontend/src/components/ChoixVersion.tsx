import { tr } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const NOMS: Record<string, string> = { fr: "Français", en: "English" };

/** Bascule entre la version d'origine d'un chapitre et ses traductions (moteur de bulles). */
export function ChoixVersion({ langues, valeur, onChange, className }: { langues: string[]; valeur: string; onChange: (l: string) => void; className?: string }) {
  if (langues.length < 2) return null;
  return (
    <div role="group" aria-label={tr("Langue du chapitre", "Chapter language")} className={cn("flex flex-wrap items-center gap-2", className)}>
      <span className="text-[14px] font-bold">{tr("Lire en", "Read in")}</span>
      {langues.map((l) => (
        <button key={l} type="button" lang={l} aria-pressed={l === valeur} onClick={() => onChange(l)}
          className={cn("min-h-11 rounded-full border-2 border-encre px-4 text-[14px] font-bold", l === valeur ? "bg-encre text-bulle" : "bg-bulle hover:bg-papier")}>
          {NOMS[l] ?? l}
        </button>
      ))}
    </div>
  );
}
