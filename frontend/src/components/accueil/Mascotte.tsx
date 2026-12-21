import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

export type Pose = "salut" | "pinceau" | "joie" | "curieux";

/**
 * Tachou, la mascotte de MangaStudio : une goutte d'encre aux grands yeux de manga,
 * bandeau vermillon sur le front. Illustration originale en SVG pur.
 * Poses : salut (agite la main), pinceau (tient un pinceau), joie (bras levés), curieux (penche la tête).
 * Animations douces (flotte, cligne des yeux, salue) ; coupées si l'animation est réduite.
 */
export function Mascotte({ pose = "salut", className, label }: { pose?: Pose; className?: string; label?: string }) {
  const epaule = (x: number, y: number) => ({ transformBox: "view-box", transformOrigin: `${x}px ${y}px` }) as CSSProperties;
  const joie = pose === "joie";
  return (
    <svg viewBox="0 0 170 190" className={cn("overflow-visible", className)} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {/* ombre au sol */}
      <ellipse cx="82" cy="178" rx="44" ry="7" fill="var(--encre)" opacity="0.15" />
      <g className="flotte">
        <g transform={pose === "curieux" ? "rotate(-8 82 110)" : undefined}>
          {/* bras gauche */}
          {joie
            ? <path d="M40,112 C26,96 22,80 26,66" fill="none" stroke="var(--encre)" strokeWidth="9" strokeLinecap="round" />
            : <path d="M38,118 C26,124 22,134 24,144" fill="none" stroke="var(--encre)" strokeWidth="9" strokeLinecap="round" />}
          {joie ? <circle cx="26" cy="62" r="8" fill="var(--encre)" /> : <circle cx="24" cy="146" r="7" fill="var(--encre)" />}

          {/* bras droit selon la pose */}
          {pose === "salut" && (
            <g className="salue" style={epaule(124, 114)}>
              <path d="M124,114 C138,104 146,88 146,72" fill="none" stroke="var(--encre)" strokeWidth="9" strokeLinecap="round" />
              <circle cx="146" cy="66" r="9" fill="var(--encre)" />
              <path d="M156,52 l6,-6 M160,64 l9,-1 M150,44 l1,-9" stroke="var(--encre)" strokeWidth="3" strokeLinecap="round" />
            </g>
          )}
          {pose === "pinceau" && (
            <g>
              <path d="M124,118 C136,118 144,112 148,102" fill="none" stroke="var(--encre)" strokeWidth="9" strokeLinecap="round" />
              <g transform="rotate(28 150 98)">
                <rect x="146" y="58" width="8" height="44" rx="3" fill="var(--soleil)" stroke="var(--encre)" strokeWidth="2.5" />
                <rect x="145" y="52" width="10" height="9" fill="var(--trait)" stroke="var(--encre)" strokeWidth="2.5" />
                <path d="M145,52 C145,40 150,32 150,28 C150,32 155,40 155,52 Z" fill="var(--vermillon)" stroke="var(--encre)" strokeWidth="2.5" strokeLinejoin="round" />
              </g>
              <circle cx="148" cy="100" r="8" fill="var(--encre)" />
            </g>
          )}
          {pose === "curieux" && (
            <g>
              <path d="M124,118 C134,124 138,132 134,142" fill="none" stroke="var(--encre)" strokeWidth="9" strokeLinecap="round" />
              <circle cx="133" cy="145" r="7" fill="var(--encre)" />
            </g>
          )}
          {joie && (
            <g>
              <path d="M124,112 C138,96 142,80 138,66" fill="none" stroke="var(--encre)" strokeWidth="9" strokeLinecap="round" />
              <circle cx="138" cy="62" r="8" fill="var(--encre)" />
            </g>
          )}

          {/* pieds */}
          <ellipse cx="66" cy="168" rx="13" ry="7" fill="var(--encre)" />
          <ellipse cx="100" cy="168" rx="13" ry="7" fill="var(--encre)" />

          {/* le corps : une goutte d'encre */}
          <path d="M82,10 C98,40 134,62 134,106 C134,142 110,166 82,166 C54,166 30,142 30,106 C30,62 66,40 82,10 Z" fill="var(--encre)" />
          {/* reflet */}
          <path d="M52,74 C58,62 66,54 72,48" fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" />

          {/* bandeau vermillon et ses pans au vent */}
          <path d="M34,86 C58,76 106,76 130,86 L131,98 C106,88 58,88 33,98 Z" fill="var(--vermillon)" />
          <path d="M128,90 C142,84 152,90 160,84 C154,96 144,98 132,96 Z" fill="var(--vermillon)" />
          <path d="M128,94 C140,98 146,108 156,108 C146,114 136,108 130,100 Z" fill="var(--vermillon)" />
          <circle cx="82" cy="88" r="4" fill="var(--soleil)" />

          {/* yeux */}
          {joie ? (
            <g fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round">
              <path d="M54,116 q10,-12 20,0" />
              <path d="M90,116 q10,-12 20,0" />
            </g>
          ) : (
            <g className="cligne">
              <ellipse cx="64" cy="114" rx="13" ry="16" fill="#ffffff" />
              <ellipse cx="100" cy="114" rx="13" ry="16" fill="#ffffff" />
              <circle cx={pose === "curieux" ? 68 : 66} cy="117" r="7.5" fill="var(--encre)" />
              <circle cx={pose === "curieux" ? 104 : 102} cy="117" r="7.5" fill="var(--encre)" />
              <circle cx={pose === "curieux" ? 71 : 69} cy="113" r="2.8" fill="#ffffff" />
              <circle cx={pose === "curieux" ? 107 : 105} cy="113" r="2.8" fill="#ffffff" />
            </g>
          )}
          {/* joues et bouche */}
          <ellipse cx="50" cy="134" rx="7" ry="4" fill="var(--vermillon)" opacity="0.85" />
          <ellipse cx="114" cy="134" rx="7" ry="4" fill="var(--vermillon)" opacity="0.85" />
          {joie || pose === "salut"
            ? <path d="M72,136 q10,12 20,0 Z" fill="var(--vermillon)" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" />
            : <path d="M74,138 q8,6 16,0" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />}
        </g>
      </g>
    </svg>
  );
}

/** Petite étoile qui tourne lentement, pour piquer le décor. */
export function Etincelle({ className, couleur = "var(--soleil)" }: { className?: string; couleur?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("tourne", className)} aria-hidden>
      <path d="M20,2 C22,14 26,18 38,20 C26,22 22,26 20,38 C18,26 14,22 2,20 C14,18 18,14 20,2 Z" fill={couleur} stroke="var(--encre)" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}
