import { createFileRoute, Link } from "@tanstack/react-router";
import type { CSSProperties, ReactNode } from "react";
import { ArrowRight, BookOpen, Briefcase, FlaskConical, Globe2, GraduationCap, HeartHandshake, Hourglass, Landmark, Languages, Users } from "lucide-react";
import { tr } from "@/lib/i18n";
import { btnClass } from "@/components/ink";
import { cn } from "@/lib/utils";
import { Revele } from "@/components/accueil/Accueil";
import { Etincelle, Mascotte, type Pose } from "@/components/accueil/Mascotte";

export const Route = createFileRoute("/cas-usage")({
  head: () => ({
    meta: [
      { title: tr("Cas d'usage — MangaStudio", "Use cases — MangaStudio") },
      { name: "description", content: tr("École, sciences, histoire, cultures, langues, sensibilisation, formation, familles : tout ce qu'on peut raconter et apprendre en manga avec MangaStudio.",
        "School, science, history, cultures, languages, awareness, training, families: everything you can tell and learn in manga with MangaStudio.") },
    ],
  }),
  component: CasUsage,
});

const d = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;
const dt = (s: number, t = 0.8) => ({ "--d": `${s}s`, "--t": `${t}s` }) as CSSProperties;
const T = { pathLength: 1, className: "trait", fill: "none", stroke: "var(--encre)", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const;

type Cas = {
  id: string; Icone: typeof BookOpen; fond: string; pose: Pose;
  titre: string; accroche: string; pourQui: string; exemples: string[]; outils: string[];
  cta: { texte: string; to: "/inscription" | "/classe" | "/contact" };
  Illustration: () => ReactNode;
};

function cas(): Cas[] {
  return [
    {
      id: "ecole", Icone: GraduationCap, fond: "bg-soleil", pose: "curieux",
      titre: tr("À l'école : l'élève devient auteur", "At school: students become authors"),
      accroche: tr("L'atelier d'écriture qui se termine par un vrai manga, lu par toute la classe.", "The writing workshop that ends with a real manga the whole class reads."),
      pourQui: tr("Enseignants, écoles, clubs de lecture et d'écriture", "Teachers, schools, reading and writing clubs"),
      exemples: [
        tr("Structure d'un récit, dialogues, point de vue : on apprend à écrire en racontant.", "Story structure, dialogue, point of view: learning to write by telling stories."),
        tr("Un journal de classe en manga : la sortie, la fête de l'école, un projet commun.", "A class diary in manga: the field trip, the school party, a shared project."),
        tr("Des élèves qui ne lisent pas se mettent à lire… leurs propres histoires.", "Students who don't read start reading… their own stories."),
      ],
      outils: [tr("Espace classe", "Classroom"), tr("Comptes élèves sans e-mail", "Student accounts without email"), tr("Crédits gérés par l'enseignant", "Teacher-managed credits")],
      cta: { texte: tr("Créer un espace classe", "Create a classroom"), to: "/classe" },
      Illustration: IlluClasse,
    },
    {
      id: "sciences", Icone: FlaskConical, fond: "bg-[#dfe3f6]", pose: "pinceau",
      titre: tr("Sciences : comprendre en suivant une aventure", "Science: understanding through an adventure"),
      accroche: tr("Une goutte d'eau qui raconte son cycle, un globule rouge en mission : l'abstrait devient un personnage.", "A water drop telling its cycle, a red blood cell on a mission: abstract ideas become characters."),
      pourQui: tr("Professeurs de sciences, médiateurs scientifiques, musées", "Science teachers, science communicators, museums"),
      exemples: [
        tr("Le cycle de l'eau, la photosynthèse, le système solaire, le corps humain.", "The water cycle, photosynthesis, the solar system, the human body."),
        tr("Une idée clé par case, des exemples du quotidien.", "One key idea per panel, everyday examples."),
        tr("Une dernière case qui résume ce qu'il faut retenir.", "A last panel that sums up what to remember."),
      ],
      outils: [tr("Modèle « Sciences »", "“Science” template"), tr("Champs guidés : notion, niveau, ce qu'il faut retenir", "Guided fields: concept, level, key takeaway")],
      cta: { texte: tr("Essayer le modèle Sciences", "Try the Science template"), to: "/inscription" },
      Illustration: IlluSciences,
    },
    {
      id: "histoire", Icone: Hourglass, fond: "bg-[#f7d6cf]", pose: "curieux",
      titre: tr("Histoire et biographies : la mémoire en images", "History and biographies: memory in pictures"),
      accroche: tr("Les grands moments et les grandes figures, racontés à partir de faits que vous fournissez.", "Great moments and great figures, told from facts you provide."),
      pourQui: tr("Professeurs d'histoire, associations de mémoire, médiathèques", "History teachers, heritage associations, libraries"),
      exemples: [
        tr("La vie d'une scientifique, d'une artiste, d'un résistant ou d'une sportive.", "The life of a scientist, an artist, a resistance fighter or an athlete."),
        tr("Un événement raconté par un témoin imaginaire, pour s'y croire.", "An event told by an imagined witness, to feel like you were there."),
        tr("À la fin, ce qui est documenté et ce qui est imaginé, clairement séparés.", "At the end, what is documented and what is imagined, clearly separated."),
      ],
      outils: [tr("Modèles « Histoire » et « Biographie »", "“History” and “Biography” templates"), tr("Le scénario s'en tient à vos faits", "The script sticks to your facts")],
      cta: { texte: tr("Raconter un événement", "Tell an event"), to: "/inscription" },
      Illustration: IlluHistoire,
    },
    {
      id: "cultures", Icone: Landmark, fond: "bg-soleil", pose: "salut",
      titre: tr("Cultures et patrimoine : transmettre ce qui se raconte", "Cultures and heritage: passing on what is told"),
      accroche: tr("Contes, mythes, légendes et proverbes du monde entier, mis en images avant qu'ils ne s'oublient.", "Tales, myths, legends and proverbs from all over the world, illustrated before they are forgotten."),
      pourQui: tr("Conteurs, associations culturelles, musées, festivals", "Storytellers, cultural associations, museums, festivals"),
      exemples: [
        tr("Recueillir les contes des anciens et les publier en chapitres.", "Collect the elders' tales and publish them as chapters."),
        tr("Un proverbe, une page : une petite histoire qui l'illustre.", "One proverb, one page: a short story that illustrates it."),
        tr("Un livret manga pour présenter une collection, un rite ou un instrument.", "A manga booklet to present a collection, a ritual or an instrument."),
      ],
      outils: [tr("Modèle « Conte » avec sa morale", "“Tale” template with its moral"), tr("Style afro-manga et quatre autres styles", "Afro-manga style and four others"), tr("Galerie publique « À lire »", "Public “Read” gallery")],
      cta: { texte: tr("Écrire un conte", "Write a tale"), to: "/inscription" },
      Illustration: IlluCultures,
    },
    {
      id: "langues", Icone: Languages, fond: "bg-[#dfe3f6]", pose: "joie",
      titre: tr("Langues : lire la même histoire en deux langues", "Languages: read the same story in two languages"),
      accroche: tr("Le même chapitre en français et en anglais, sur les mêmes dessins : on compare, on apprend.", "The same chapter in English and French, on the same drawings: compare and learn."),
      pourQui: tr("Cours de langues, écoles bilingues, apprenants autonomes", "Language classes, bilingual schools, self-learners"),
      exemples: [
        tr("Lire une page en français, puis la même en anglais.", "Read a page in French, then the same one in English."),
        tr("Faire corriger la traduction d'une bulle par les élèves.", "Have students correct the translation of a balloon."),
        tr("Créer directement une série dans la langue qu'on apprend.", "Create a series directly in the language you are learning."),
      ],
      outils: [tr("Bulles en français ou en anglais", "Balloons in English or French"), tr("Traduction en un clic (bêta)", "One-click translation (beta)"), tr("Textes des bulles modifiables (bêta)", "Editable balloon text (beta)")],
      cta: { texte: tr("Créer une série bilingue", "Create a bilingual series"), to: "/inscription" },
      Illustration: IlluLangues,
    },
    {
      id: "sensibilisation", Icone: HeartHandshake, fond: "bg-[#f7d6cf]", pose: "pinceau",
      titre: tr("Sensibilisation : un message lu jusqu'à la dernière case", "Awareness: a message read to the very last panel"),
      accroche: tr("Là où une affiche est ignorée, une histoire avec des personnages se lit et se partage.", "Where a poster is ignored, a story with characters gets read and shared."),
      pourQui: tr("ONG, associations, collectivités, services de santé", "NGOs, associations, local authorities, health services"),
      exemples: [
        tr("Santé : hygiène, vaccination, nutrition, santé mentale des jeunes.", "Health: hygiene, vaccination, nutrition, young people's mental health."),
        tr("Environnement : déchets, eau, arbres, énergie.", "Environment: waste, water, trees, energy."),
        tr("Citoyenneté : sécurité routière, harcèlement, arnaques en ligne, épargne.", "Citizenship: road safety, bullying, online scams, saving money."),
      ],
      outils: [tr("Lien de partage et PDF", "Share link and PDF"), tr("Modération du contenu intégrée", "Built-in content moderation"), tr("Projets sur mesure : écrivez-nous", "Custom projects: write to us")],
      cta: { texte: tr("Parler de votre projet", "Discuss your project"), to: "/contact" },
      Illustration: IlluSensibilisation,
    },
    {
      id: "formation", Icone: Briefcase, fond: "bg-soleil", pose: "curieux",
      titre: tr("Entreprises et formation : des consignes qu'on retient", "Companies and training: instructions people remember"),
      accroche: tr("Une procédure racontée par un personnage du métier se comprend et se mémorise mieux qu'un règlement.", "A procedure told by a character from the trade is understood and remembered better than a rulebook."),
      pourQui: tr("Formateurs, ressources humaines, organismes de formation", "Trainers, HR teams, training organisations"),
      exemples: [
        tr("Accueillir un nouvel employé : sa première semaine en manga.", "Welcoming a new employee: their first week in manga."),
        tr("Sécurité au travail, gestes qui sauvent, bonnes pratiques d'un métier.", "Workplace safety, life-saving gestures, good practices of a trade."),
        tr("Valeurs et histoire de l'entreprise, racontées autrement.", "Company values and history, told differently."),
      ],
      outils: [tr("Personnages récurrents d'un épisode à l'autre", "Recurring characters from one episode to the next"), tr("Export PDF à diffuser", "PDF export to share"), tr("Projets sur mesure : écrivez-nous", "Custom projects: write to us")],
      cta: { texte: tr("Nous écrire", "Write to us"), to: "/contact" },
      Illustration: IlluFormation,
    },
    {
      id: "familles", Icone: Users, fond: "bg-[#dfe3f6]", pose: "joie",
      titre: tr("Familles : l'histoire de la maison, en manga", "Families: the family story, in manga"),
      accroche: tr("Le grand-parent raconte, l'enfant crée : les souvenirs de famille deviennent un livre qu'on garde.", "Grandparents tell, children create: family memories become a book to keep."),
      pourQui: tr("Parents, grands-parents, enfants qui aiment raconter", "Parents, grandparents, children who love to tell stories"),
      exemples: [
        tr("L'enfance de grand-mère, l'histoire du village ou du quartier.", "Grandma's childhood, the story of the village or neighbourhood."),
        tr("Un conte du soir inventé ensemble, avec l'enfant en héros.", "A bedtime story made up together, with the child as the hero."),
        tr("Un cadeau d'anniversaire unique, à télécharger en PDF.", "A one-of-a-kind birthday gift, downloadable as a PDF."),
      ],
      outils: [tr("Personnages à partir d'une photo", "Characters from a photo"), tr("Style kodomo pour les plus jeunes", "Kodomo style for the youngest"), tr("Export PDF", "PDF export")],
      cta: { texte: tr("Créer notre histoire", "Create our story"), to: "/inscription" },
      Illustration: IlluFamilles,
    },
  ];
}

function CasUsage() {
  const liste = cas();
  return (
    <div className="overflow-x-clip">
      {/* ───── En-tête ───── */}
      <section className="anime relative">
        <div className="relative mx-auto grid max-w-[1200px] items-center gap-10 px-4 pb-12 pt-12 sm:px-6 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="label-caps mb-4">{tr("Cas d'usage", "Use cases")}</p>
            <h1 className="font-display text-[38px] leading-[44px] sm:text-[56px] sm:leading-[62px]">
              {tr("Bien plus qu'un loisir :", "Much more than a hobby:")}{" "}
              <span className="text-vermillon">{tr("apprendre, transmettre, sensibiliser.", "learn, pass on, raise awareness.")}</span>
            </h1>
            <p className="mt-6 max-w-xl text-[18px] leading-7 text-encre-douce">
              {tr("Le manga fait lire ceux qui ne lisent pas, aide à retenir et met chaque culture en images. Voici ce qu'écoles, associations, entreprises et familles peuvent en faire avec MangaStudio.",
                "Manga gets non-readers reading, helps people remember and puts every culture into pictures. Here is what schools, associations, companies and families can do with it on MangaStudio.")}
            </p>
          </div>
          <div className="relative mx-auto w-full max-w-[360px]">
            <div className="grid grid-cols-3 gap-3">
              {liste.map((c, i) => (
                <a key={c.id} href={`#${c.id}`} className={cn("pop carte-penchee flex aspect-square flex-col items-center justify-center gap-1 rounded-[8px] border-2 border-encre p-2 text-center shadow-ink", c.fond)}
                  style={{ ...d(0.2 + i * 0.12), "--r": i % 2 ? "2deg" : "-2deg" } as CSSProperties}>
                  <c.Icone size={26} strokeWidth={2} aria-hidden />
                  <span className="text-[12px] font-bold leading-4">{c.titre.split(/[:：]/)[0]}</span>
                </a>
              ))}
              <div className="flex aspect-square items-end justify-center"><Mascotte pose="salut" className="h-auto w-full" /></div>
            </div>
            <Etincelle className="absolute -right-4 -top-5 size-10" />
          </div>
        </div>
      </section>

      {/* ───── Sommaire collant ───── */}
      <nav aria-label={tr("Cas d'usage", "Use cases")} className="sticky top-0 z-10 border-y-2 border-encre bg-bulle/95 backdrop-blur">
        <ul className="mx-auto flex max-w-[1200px] gap-2 overflow-x-auto px-4 py-2 sm:px-6">
          {liste.map((c) => (
            <li key={c.id} className="shrink-0">
              <a href={`#${c.id}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border-2 border-encre bg-papier px-3 text-[13px] font-bold hover:bg-soleil">
                <c.Icone size={16} strokeWidth={2} aria-hidden />{c.titre.split(/[:：]/)[0]}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {/* ───── Les cas ───── */}
      {liste.map((c, i) => (
        <section key={c.id} id={c.id} className={cn("scroll-mt-16 border-b-2 border-encre/10", i % 2 ? "bg-bulle" : "")}>
          <div className={cn("mx-auto grid max-w-[1200px] items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2", i % 2 && "lg:[&>*:first-child]:order-2")}>
            <Revele>
              <p className="label-caps flex items-center gap-2"><c.Icone size={16} strokeWidth={2} aria-hidden />{c.pourQui}</p>
              <h2 className="mt-3 font-display text-[30px] leading-[36px] sm:text-[38px] sm:leading-[44px]">{c.titre}</h2>
              <p className="mt-4 text-[18px] leading-7">{c.accroche}</p>
              <ul className="mt-6 flex flex-col gap-3">
                {c.exemples.map((e) => (
                  <li key={e} className="flex gap-3"><span className="mt-1.5 size-3 shrink-0 rotate-45 border-2 border-encre bg-vermillon" aria-hidden />{e}</li>
                ))}
              </ul>
              <p className="label-caps mt-7">{tr("Avec MangaStudio", "With MangaStudio")}</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {c.outils.map((o) => <li key={o} className="rounded-full border-2 border-encre bg-papier px-3 py-0.5 text-[13px] font-bold">{o}</li>)}
              </ul>
              <Link to={c.cta.to} className={cn(btnClass(i === 0 ? "primary" : "secondary"), "gigote mt-7")}>{c.cta.texte}<ArrowRight size={18} strokeWidth={2.5} aria-hidden /></Link>
            </Revele>
            <Revele delai={0.15}>
              <div className={cn("relative mx-auto aspect-[4/3] w-full max-w-[520px] overflow-hidden rounded-[8px] border-2 border-encre shadow-ink-lg", c.fond)}>
                <c.Illustration />
                <Mascotte pose={c.pose} className="absolute -bottom-2 right-3 h-auto w-[86px] sm:w-[104px]" />
              </div>
            </Revele>
          </div>
        </section>
      ))}

      {/* ───── Appel final ───── */}
      <section className="relative overflow-hidden bg-vermillon text-sur-vermillon">
        <div className="vitesse pointer-events-none absolute inset-0" aria-hidden />
        <Revele className="relative mx-auto flex max-w-[900px] flex-col items-center px-4 py-16 text-center sm:px-6">
          <Globe2 size={40} strokeWidth={2} aria-hidden />
          <h2 className="mt-4 font-display text-[32px] leading-[38px] sm:text-[46px] sm:leading-[52px]">{tr("Votre cas n'est pas dans la liste ?", "Your use case isn't listed?")}</h2>
          <p className="mt-4 max-w-xl text-[18px] leading-7">{tr("Partout où une histoire aide à comprendre, un manga peut le faire. Racontez-nous votre projet.", "Wherever a story helps people understand, a manga can do it. Tell us about your project.")}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/inscription" className="gigote inline-flex min-h-12 items-center gap-2 rounded-[4px] border-2 border-encre bg-bulle px-6 font-bold text-encre shadow-ink">{tr("Commencer gratuitement", "Start for free")}<ArrowRight size={20} strokeWidth={2} aria-hidden /></Link>
            <Link to="/contact" className="inline-flex min-h-12 items-center rounded-[4px] border-2 border-bulle px-6 font-bold">{tr("Nous écrire", "Write to us")}</Link>
          </div>
        </Revele>
      </section>
    </div>
  );
}

/* ───────────── Illustrations animées (elles se dessinent quand la section arrive à l'écran) ───────────── */

function Bulle({ x, y, w, h, texte, at, queue = "bas" }: { x: number; y: number; w: number; h: number; texte: string; at: number; queue?: "bas" | "gauche" }) {
  return (
    <g className="pop" style={d(at)}>
      <rect x={x} y={y} width={w} height={h} rx={h / 2.4} fill="#fff" stroke="var(--encre)" strokeWidth="3" />
      {queue === "bas"
        ? <path d={`M${x + 24},${y + h - 2} l-6,16 l18,-14`} fill="#fff" stroke="var(--encre)" strokeWidth="3" strokeLinejoin="round" />
        : <path d={`M${x + 2},${y + h / 2} l-16,8 l16,4`} fill="#fff" stroke="var(--encre)" strokeWidth="3" strokeLinejoin="round" />}
      <text x={x + w / 2} y={y + h / 2 + 5} textAnchor="middle" fontFamily="DM Sans, sans-serif" fontWeight="700" fontSize="14" fill="var(--encre)">{texte}</text>
    </g>
  );
}

function IlluClasse() {
  const eleves = ["Awa", "Léo", "Mina", "Kai"];
  return (
    <div className="absolute inset-0 flex items-center justify-center p-6">
      <div className="relative h-[70%] w-[70%]">
        {eleves.map((n, i) => (
          <div key={n} className="pop absolute rounded-[6px] border-2 border-dashed border-encre bg-bulle p-3 shadow-ink-sm"
            style={{ ...d(0.2 + i * 0.25), left: `${i * 12}%`, top: `${i * 14}%`, width: "62%", transform: `rotate(${(i - 1.5) * 3}deg)` }}>
            <p className="font-display text-[16px] leading-5">{n}</p>
            <p className="tabular mt-1 text-[11px]">{n.toLowerCase()}.x7k2p9</p>
            <p className="tabular text-[11px]">mango-{42 + i}-kte</p>
          </div>
        ))}
        <span className="pop absolute -right-2 -top-3 rounded-full border-2 border-encre bg-succes px-3 py-0.5 text-[12px] font-bold text-bulle" style={d(1.4)}>{tr("+20 crédits", "+20 credits")}</span>
      </div>
    </div>
  );
}

function IlluSciences() {
  return (
    <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" role="img" aria-label={tr("Le cycle de l'eau qui se dessine", "The water cycle drawing itself")}>
      <circle className="aplat" style={d(0.3)} cx="70" cy="60" r="28" fill="var(--soleil)" />
      <circle {...T} style={dt(0.1)} cx="70" cy="60" r="28" />
      <path {...T} style={dt(0.5, 1)} d="M210,70 c-10,-30 40,-40 50,-14 c20,-14 50,0 40,22 c20,4 16,32 -6,32 h-80 c-24,0 -26,-34 -4,-40 z" />
      {[0, 1, 2, 3].map((k) => <path key={k} {...T} style={dt(1.2 + k * 0.12, 0.4)} d={`M${230 + k * 20},122 l-6,22`} stroke="var(--indigo)" />)}
      <path {...T} style={dt(0.8, 1)} d="M10,240 q30,-14 60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0" stroke="var(--indigo)" strokeWidth={4} />
      <path {...T} style={dt(1.6, 0.8)} d="M110,220 C116,180 150,140 196,116" />
      <path {...T} style={dt(2.1, 0.4)} d="M182,110 l15,5 l-9,12" />
      <text className="pop" style={d(2.3)} x="30" y="196" fontFamily="Bangers, sans-serif" fontSize="22" fill="var(--encre)" transform="rotate(-8 30 196)">{tr("ÉVAPORATION !", "EVAPORATION!")}</text>
      <Bulle x={196} y={162} w={170} h={36} texte={tr("Je reviendrai en pluie !", "I'll be back as rain!")} at={2.7} />
    </svg>
  );
}

function IlluHistoire() {
  const points = [tr("Avant", "Before"), tr("L'événement", "The event"), tr("Après", "After"), tr("À retenir", "Remember")];
  return (
    <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" role="img" aria-label={tr("Une frise chronologique qui se dessine", "A timeline drawing itself")}>
      <path {...T} style={dt(0.1, 1.2)} d="M30,150 H370" strokeWidth={5} />
      <path {...T} style={dt(1.2, 0.3)} d="M356,140 l14,10 l-14,10" strokeWidth={5} />
      {points.map((p, i) => {
        const x = 60 + i * 95;
        return (
          <g key={p}>
            <circle className="pop" style={d(0.5 + i * 0.3)} cx={x} cy="150" r="12" fill={i === 1 ? "var(--vermillon)" : "#fff"} stroke="var(--encre)" strokeWidth="3" />
            <text className="pop" style={d(0.6 + i * 0.3)} x={x} y={i % 2 ? 196 : 116} textAnchor="middle" fontFamily="DM Sans, sans-serif" fontWeight="700" fontSize="15" fill="var(--encre)">{p}</text>
          </g>
        );
      })}
      <g className="pop" style={d(1.9)}>
        <rect x="90" y="214" width="220" height="56" rx="4" fill="#fff" stroke="var(--encre)" strokeWidth="3" />
        <text x="104" y="237" fontFamily="DM Sans, sans-serif" fontWeight="700" fontSize="12" fill="var(--succes)">✓ {tr("Documenté", "Documented")}</text>
        <text x="104" y="257" fontFamily="DM Sans, sans-serif" fontWeight="700" fontSize="12" fill="var(--indigo)">✎ {tr("Imaginé pour le récit", "Imagined for the story")}</text>
      </g>
    </svg>
  );
}

function IlluCultures() {
  return (
    <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" role="img" aria-label={tr("Un masque et un conte qui commence", "A mask and a tale beginning")}>
      <path className="aplat" style={d(1.0)} d="M150,40 C200,40 220,90 214,140 C208,190 182,230 150,240 C118,230 92,190 86,140 C80,90 100,40 150,40 Z" fill="var(--vermillon)" />
      <path {...T} style={dt(0.1, 1.2)} d="M150,40 C200,40 220,90 214,140 C208,190 182,230 150,240 C118,230 92,190 86,140 C80,90 100,40 150,40 Z" strokeWidth={4} />
      <path {...T} style={dt(0.9, 0.5)} d="M112,118 l26,-8 v18 z M188,118 l-26,-8 v18 z" />
      <path {...T} style={dt(1.2, 0.5)} d="M150,140 v40 M132,200 h36" />
      <path {...T} style={dt(1.4, 0.6)} d="M100,80 h100 M96,96 h108" stroke="var(--soleil)" strokeWidth={5} />
      {[0, 1, 2].map((k) => <circle key={k} className="pop" style={d(1.7 + k * 0.1)} cx={126 + k * 24} cy="222" r="5" fill="var(--soleil)" stroke="var(--encre)" strokeWidth="2" />)}
      <Bulle x={226} y={60} w={160} h={40} texte={tr("Il était une fois…", "Once upon a time…")} at={2.0} queue="gauche" />
      <Bulle x={232} y={130} w={140} h={36} texte={tr("…et la morale ?", "…and the moral?")} at={2.6} queue="gauche" />
    </svg>
  );
}

function IlluLangues() {
  const page = (x: number, lang: string, texte: string, at: number, r: number) => (
    <g className="pop" style={d(at)} transform={`rotate(${r} ${x + 70} 150)`}>
      <rect x={x} y="50" width="140" height="200" fill="#fff" stroke="var(--encre)" strokeWidth="3" />
      <rect x={x + 10} y="60" width="120" height="80" fill="none" stroke="var(--encre)" strokeWidth="2" />
      <circle cx={x + 70} cy="104" r="20" fill="var(--encre)" />
      <rect x={x + 14} y="150" width="112" height="40" rx="16" fill="#fff" stroke="var(--encre)" strokeWidth="2.5" />
      <text x={x + 70} y="175" textAnchor="middle" fontFamily="DM Sans, sans-serif" fontWeight="700" fontSize="13" fill="var(--encre)">{texte}</text>
      <rect x={x + 44} y="214" width="52" height="24" rx="12" fill="var(--encre)" />
      <text x={x + 70} y="231" textAnchor="middle" fontFamily="DM Sans, sans-serif" fontWeight="700" fontSize="13" fill="var(--bulle)">{lang}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" role="img" aria-label={tr("La même page en français et en anglais", "The same page in French and English")}>
      {page(40, "FR", "On y va !", 0.2, -4)}
      <path {...T} style={dt(0.9, 0.6)} d="M190,150 h30 M210,140 l12,10 l-12,10" strokeWidth={4} />
      {page(232, "EN", "Let's go!", 1.3, 4)}
    </svg>
  );
}

function IlluSensibilisation() {
  const lignes = [tr("Se laver les mains", "Wash your hands"), tr("Boire de l'eau propre", "Drink clean water"), tr("En parler autour de soi", "Talk about it")];
  return (
    <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" role="img" aria-label={tr("Une liste de bons gestes qui se coche", "A checklist of good habits being ticked")}>
      <rect className="aplat" style={d(0.2)} x="40" y="40" width="250" height="210" rx="6" fill="#fff" />
      <rect {...T} style={dt(0.1, 0.9)} x="40" y="40" width="250" height="210" rx="6" />
      <text className="pop" style={d(0.6)} x="60" y="78" fontFamily="Dela Gothic One, sans-serif" fontSize="18" fill="var(--encre)">{tr("Les bons gestes", "Good habits")}</text>
      {lignes.map((l, i) => (
        <g key={l}>
          <rect x="60" y={100 + i * 46} width="24" height="24" rx="4" fill="#fff" stroke="var(--encre)" strokeWidth="3" className="pop" style={d(0.8 + i * 0.3)} />
          <path {...T} style={dt(1.1 + i * 0.3, 0.3)} d={`M64,${112 + i * 46} l6,7 l12,-14`} stroke="var(--succes)" strokeWidth={4} />
          <text className="pop" style={d(0.9 + i * 0.3)} x="96" y={118 + i * 46} fontFamily="DM Sans, sans-serif" fontWeight="700" fontSize="15" fill="var(--encre)">{l}</text>
        </g>
      ))}
      <path className="pop" style={d(2.2)} d="M330,70 c-14,-24 -50,-10 -36,18 l36,34 l36,-34 c14,-28 -22,-42 -36,-18 z" fill="var(--vermillon)" stroke="var(--encre)" strokeWidth="3" />
    </svg>
  );
}

function IlluFormation() {
  const etapes = [tr("Accueil", "Welcome"), tr("Sécurité", "Safety"), tr("Premier jour", "Day one")];
  return (
    <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" role="img" aria-label={tr("Trois étapes d'une procédure en cases", "Three steps of a procedure in panels")}>
      {etapes.map((e, i) => {
        const x = 24 + i * 122;
        return (
          <g key={e}>
            <rect {...T} style={dt(0.1 + i * 0.3, 0.7)} x={x} y="60" width="108" height="130" strokeWidth={4} />
            <circle className="pop" style={d(0.6 + i * 0.3)} cx={x + 54} cy="110" r="22" fill="var(--encre)" />
            <circle className="pop" style={d(0.7 + i * 0.3)} cx={x + 22} cy="78" r="13" fill="var(--soleil)" stroke="var(--encre)" strokeWidth="2.5" />
            <text className="pop" style={d(0.7 + i * 0.3)} x={x + 22} y="83" textAnchor="middle" fontFamily="DM Sans, sans-serif" fontWeight="700" fontSize="13">{i + 1}</text>
            <text className="pop" style={d(0.8 + i * 0.3)} x={x + 54} y="172" textAnchor="middle" fontFamily="DM Sans, sans-serif" fontWeight="700" fontSize="13" fill="var(--encre)">{e}</text>
          </g>
        );
      })}
      <text className="pop" style={d(1.8)} x="120" y="240" fontFamily="Bangers, sans-serif" fontSize="30" fill="var(--vermillon)" stroke="var(--encre)" strokeWidth="1.5" transform="rotate(-6 120 240)">{tr("C'EST CLAIR !", "GOT IT!")}</text>
    </svg>
  );
}

function IlluFamilles() {
  return (
    <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" role="img" aria-label={tr("Une grand-mère raconte, un enfant dessine", "A grandmother tells, a child draws")}>
      <g className="pop" style={d(0.2)}>
        <circle cx="90" cy="110" r="26" fill="var(--encre)" />
        <path d="M54,250 C54,180 70,150 90,150 C110,150 126,180 126,250 Z" fill="var(--encre)" />
        <path d="M70,92 q20,-22 40,0" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      </g>
      <g className="pop" style={d(0.5)}>
        <circle cx="230" cy="150" r="20" fill="var(--encre)" />
        <path d="M204,250 C204,200 214,180 230,180 C246,180 256,200 256,250 Z" fill="var(--encre)" />
      </g>
      <Bulle x={40} y={24} w={180} h={40} texte={tr("Quand j'étais petite…", "When I was little…")} at={0.9} />
      <g className="pop" style={d(1.5)} transform="rotate(8 320 120)">
        <rect x="282" y="66" width="80" height="104" fill="#fff" stroke="var(--encre)" strokeWidth="3" />
        <rect x="290" y="74" width="64" height="40" fill="var(--vermillon)" stroke="var(--encre)" strokeWidth="2" />
        <path d="M292,128 h60 M292,140 h48 M292,152 h56" stroke="var(--encre)" strokeWidth="2.5" />
      </g>
      <path {...T} style={dt(1.2, 0.8)} d="M248,166 C262,146 270,136 282,130" />
    </svg>
  );
}
