/**
 * Contenu éditable de la page d'accueil.
 *
 * Ne mettez ici que de vrais partenaires et de vrais avis, avec l'accord écrit des personnes
 * et des entreprises citées. Une section reste masquée tant que sa liste est vide.
 *
 * Logos : déposez les fichiers dans frontend/public/partenaires/ (SVG de préférence, ou PNG
 * sur fond transparent, environ 200 × 80 px), puis indiquez « /partenaires/nom.svg ».
 * Sans logo, le nom de l'entreprise s'affiche en toutes lettres.
 * Photos des avis : frontend/public/avis/ ; sans photo, les initiales s'affichent.
 */

export type Partenaire = { nom: string; logo?: string; lien?: string };

export type Avis = {
  texte: string;        // 280 caractères au plus pour rester lisible dans la bulle
  nom: string;          // tel que la personne accepte d'être citée
  role: string;         // ex. « Autrice de la série … », « Enseignante, Douala »
  photo?: string;
  note?: 1 | 2 | 3 | 4 | 5;
};

export const PARTENAIRES: Partenaire[] = [
  // { nom: "Nom de l'entreprise", logo: "/partenaires/entreprise.svg", lien: "https://…" },
];

export const AVIS: Avis[] = [
  // { texte: "…", nom: "Prénom N.", role: "…", note: 5 },
];

/** Idées tirées au hasard par le bouton « Une idée au hasard » de la page d'accueil (français, anglais). */
export const IDEES: [string, string][] = [
  ["Une lycéenne de Douala entend un masque ancien lui parler… et tout bascule.", "A Douala schoolgirl hears an ancient mask speak to her… and everything changes."],
  ["Un moto-taximan découvre que sa moto peut remonter le temps de dix minutes.", "A moto-taxi driver discovers his bike can turn back time by ten minutes."],
  ["Deux rivales du même lycée doivent faire équipe pour gagner le tournoi de football.", "Two rivals from the same school must team up to win the football tournament."],
  ["Le chat de grand-mère garde en secret la porte entre deux mondes.", "Grandma's cat secretly guards the gate between two worlds."],
  ["Une cheffe de cuisine affronte des esprits gourmands au marché de nuit.", "A young chef battles greedy spirits at the night market."],
  ["Le jour de l'examen, un élève se réveille dans le corps de son professeur.", "On exam day, a student wakes up in his teacher's body."],
  ["Une jeune inventrice construit un robot avec les pièces d'une vieille radio.", "A young inventor builds a robot out of an old radio's parts."],
  ["Un gardien de phare voit chaque nuit un navire qui n'existe plus.", "Every night, a lighthouse keeper sees a ship that no longer exists."],
];

/** Clé où l'idée tapée sur la page d'accueil attend l'inscription, pour préremplir la première série. */
export const CLE_IDEE = "mangastudio.idee";
