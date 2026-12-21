import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { ArrowRight, BookOpen, Briefcase, Check, Dices, FlaskConical, Gift, GraduationCap, HeartHandshake, Hourglass, Landmark, Languages, PenLine, Smartphone, Sparkles, Star, Users } from "lucide-react";
import { api, planName, type Plans } from "@/lib/api";
import { getLang, intlLocale, tr } from "@/lib/i18n";
import { AVIS, CLE_IDEE, IDEES, PARTENAIRES, type Avis, type Partenaire } from "@/content/accueil";
import { btnClass, Onomatopee } from "@/components/ink";
import { cn } from "@/lib/utils";
import { stylesManga } from "@/content/styles";
import { VignetteStyle } from "@/components/StyleManga";
import { Esquisses, PlancheAnimee } from "./Planche";
import { Etincelle, Mascotte, type Pose } from "./Mascotte";
import { CarteHistoire } from "@/components/galerie/CarteHistoire";
import { BandeauConcours } from "@/components/BandeauConcours";
import type { PageGalerie, TriGalerie } from "@/lib/galerie";

/** Ajoute .anime quand l'élément arrive à l'écran (une seule fois). */
export function useRevele<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [vu, setVu] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || vu) return;
    if (!("IntersectionObserver" in window)) { setVu(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setVu(true); io.disconnect(); } }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, [vu]);
  return [ref, vu] as const;
}

export function Revele({ children, className, delai = 0, as: Tag = "div" }: { children: ReactNode; className?: string; delai?: number; as?: "div" | "li" }) {
  const [ref, vu] = useRevele<HTMLDivElement & HTMLLIElement>();
  return <Tag ref={ref} className={cn("revele", vu && "anime", className)} style={{ "--d": `${delai}s` } as CSSProperties}>{children}</Tag>;
}

function Titre({ sur, children, sous }: { sur: string; children: ReactNode; sous?: ReactNode }) {
  return (
    <Revele className="mx-auto mb-10 max-w-2xl text-center">
      <p className="label-caps mb-3">{sur}</p>
      <h2 className="font-display text-[32px] leading-[38px] sm:text-[44px] sm:leading-[50px]">{children}</h2>
      {sous && <p className="mt-4 text-[18px] leading-7 text-encre-douce">{sous}</p>}
    </Revele>
  );
}

const fcfa = (n: number) => `${new Intl.NumberFormat(intlLocale()).format(n)} FCFA`;

export function Accueil() {
  const { data: plans } = useQuery({ queryKey: ["plans"], queryFn: () => api<Plans>("/plans"), staleTime: 3_600_000 });
  const studio = plans?.plans.find((p) => p.id === "studio");
  // Avis validés dans l'administration, puis ceux écrits à la main dans content/accueil.ts.
  const { data: avisEnLigne } = useQuery({ queryKey: ["avis-publics"], queryFn: () => api<(Avis & { id: string })[]>("/testimonials"), staleTime: 300_000 });
  const avis: Avis[] = [...(avisEnLigne ?? []), ...AVIS];
  // Galerie : rien n'est affiché tant qu'aucune histoire réelle n'est publiée.
  const galerie = (tri: TriGalerie) => ({ queryKey: ["galerie", "accueil", tri], queryFn: () => api<PageGalerie>(`/gallery?tri=${tri}&size=4`), staleTime: 300_000 });
  const semaine = (useQuery(galerie("semaine")).data?.items ?? []).filter((c) => (c.likes_week ?? 0) > 0);
  const coups = useQuery(galerie("coups")).data?.items ?? [];
  const recentes = useQuery(galerie("recentes")).data?.items ?? [];

  return (
    <div className="overflow-x-clip">
      {/* ───── En-tête : la planche se dessine ───── */}
      <section className="anime relative">
        <Esquisses className="pointer-events-none absolute inset-0 h-full w-full" />
        <div className="relative mx-auto grid max-w-[1200px] items-center gap-12 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:pb-24 lg:pt-16">
          <div>
            <p className="label-caps mb-4">{tr("Studio de manga en ligne", "Online manga studio")}</p>
            <h1 className="font-display text-[40px] leading-[46px] sm:text-[60px] sm:leading-[66px]">
              {tr("Votre idée. Vos personnages.", "Your idea. Your characters.")}{" "}
              <span className="relative inline-block whitespace-nowrap text-vermillon">
                {tr("Votre manga.", "Your manga.")}
                <svg viewBox="0 0 300 20" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full" aria-hidden>
                  <path pathLength={1} className="trait" style={{ "--d": "1.2s", "--t": "0.7s" } as CSSProperties}
                    d="M4,14 C80,4 180,4 296,10" fill="none" stroke="var(--encre)" strokeWidth="5" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className="mt-8 max-w-xl text-[18px] leading-7 text-encre-douce">
              {tr("Une idée en une phrase suffit. MangaStudio écrit le scénario et dessine chaque page, case après case, avec des bulles en français ou en anglais.",
                "One sentence is enough. MangaStudio writes the script and draws every page, panel by panel, with balloons in English or French.")}
            </p>
            <IdeeEclair />
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[14px] font-bold">
              <li className="flex items-center gap-1.5"><Gift size={18} strokeWidth={2} aria-hidden />{plans ? tr(`${plans.plans[0]?.credits} crédits offerts`, `${plans.plans[0]?.credits} free credits`) : tr("Crédits offerts", "Free credits")}</li>
              <li className="flex items-center gap-1.5"><Smartphone size={18} strokeWidth={2} aria-hidden />{tr("Paiement mobile money", "Mobile money payments")}</li>
              <li className="flex items-center gap-1.5"><Languages size={18} strokeWidth={2} aria-hidden />Français · English</li>
            </ul>
          </div>
          <div className="relative mx-auto w-full max-w-[400px]">
            <div className="rotate-[1.5deg] border-2 border-encre bg-blanc shadow-ink-lg">
              <PlancheAnimee className="block h-auto w-full" />
            </div>
            <span className="pop absolute -left-6 -top-5" style={{ "--d": "4.6s" } as CSSProperties}>
              <Onomatopee>NEW !</Onomatopee>
            </span>
            <Etincelle className="absolute -right-5 -top-6 size-12" />
            <Etincelle className="absolute -right-8 bottom-24 size-8" couleur="var(--vermillon)" />
            {/* Tachou passe la tête derrière la planche */}
            <div className="absolute -bottom-14 -left-2 w-[92px] sm:-bottom-10 sm:-left-24 sm:w-[150px]">
              <span className="pop absolute -top-9 left-12 whitespace-nowrap rounded-[16px] border-2 border-encre bg-bulle px-3 py-1 text-[14px] font-bold shadow-ink-sm sm:left-24" style={{ "--d": "5.2s" } as CSSProperties}>
                {tr("Psst… essayez !", "Psst… try it!")}
              </span>
              <Mascotte pose="salut" className="h-auto w-full" />
            </div>
          </div>
        </div>
      </section>

      <BandeauxCroises />

      {/* ───── Partenaires ───── */}
      {PARTENAIRES.length > 0 && <BandeauPartenaires items={PARTENAIRES} />}

      {/* ───── Comment ça marche : une petite quête en trois étapes ───── */}
      <section className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6">
        <Titre sur={tr("Comment ça marche", "How it works")} sous={tr("Trois étapes, quelques minutes, et votre épisode se lit page après page.", "Three steps, a few minutes, and your episode reads page after page.")}>{tr("De l'idée à la planche", "From idea to page")}</Titre>
        <Quete maxPages={studio?.max_pages ?? 24} maxPersos={studio?.max_characters ?? 10} />
      </section>

      {/* ───── Les styles ───── */}
      <section className="mx-auto max-w-[1200px] px-4 pb-20 sm:px-6">
        <Titre sur={tr("Cinq styles", "Five styles")} sous={tr("Du combat épique au conte pour enfants, et un style né ici : l'afro-manga.", "From epic fights to children's tales, and a style born here: afro-manga.")}>{tr("Choisissez votre trait", "Choose your style")}</Titre>
        <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
          {stylesManga().map((st, i) => (
            <Revele as="li" key={st.id} delai={i * 0.08}>
              <Link to="/styles" hash={st.id} className="group block">
                <div className="relative">
                  <VignetteStyle style={st} legende className="aspect-[2/3] w-full shadow-ink transition-transform group-hover:-translate-y-1" />
                  {st.nouveau && <span className="absolute -right-2 -top-3 rotate-6 rounded-[4px] border-2 border-encre bg-soleil px-2 py-0.5 text-[12px] font-bold">{tr("Nouveau", "New")}</span>}
                </div>
                <p className="mt-3 font-display text-[20px] leading-[26px]">{st.nom}</p>
                <p className="text-[14px] leading-5 text-encre-douce">{st.accroche}</p>
              </Link>
            </Revele>
          ))}
        </ul>
        <p className="mt-8 text-center"><Link to="/styles" className="font-bold text-indigo underline">{tr("Comparer les styles en détail", "Compare the styles in detail")}</Link></p>
      </section>

      {/* ───── Ce qui est inclus ───── */}
      <section className="border-y-2 border-encre bg-encre text-papier">
        <ul className="mx-auto grid max-w-[1200px] gap-6 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {([
            [BookOpen, `${studio?.max_pages ?? 24}`, tr("pages par épisode", "pages per episode"), tr("avec le plan Studio", "with the Studio plan"), "-2deg"],
            [Users, `${studio?.max_characters ?? 10}`, tr("personnages par épisode", "characters per episode"), tr("visages gardés d'une page à l'autre", "faces kept from page to page"), "1.5deg"],
            [Languages, "FR · EN", tr("bulles lettrées", "lettered balloons"), tr("dans la langue de votre série", "in your series' language"), "-1deg"],
            [Smartphone, "Mobile money", tr("pour payer", "to pay"), tr("sans carte bancaire", "no bank card needed"), "2deg"],
          ] as const).map(([Icone, chiffre, quoi, detail, r], i) => (
            <Revele as="li" key={quoi} delai={i * 0.1}>
              <div className="carte-penchee flex h-full items-start gap-4 rounded-[8px] border-2 border-papier bg-[#1f1b17] p-5" style={{ "--r": r } as CSSProperties}>
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-papier bg-soleil text-encre"><Icone size={24} strokeWidth={2} aria-hidden /></span>
                <span>
                  <span className="block font-display text-[30px] leading-[36px] text-soleil">{chiffre}</span>
                  <span className="mt-1 block text-[17px] font-bold">{quoi}</span>
                  <span className="block text-[14px] text-[#b5ad9c]">{detail}</span>
                </span>
              </div>
            </Revele>
          ))}
        </ul>
      </section>

      {/* ───── Concours ───── */}
      <div className="mx-auto max-w-[1200px] px-4 pt-20 empty:hidden sm:px-6"><BandeauConcours /></div>

      {/* ───── Galerie « À lire » ───── */}
      {semaine.length > 0 ? (
        <SectionGalerie sur={tr("À lire", "Read")} titre={tr("Les plus aimées de la semaine", "Most liked this week")} items={semaine} tri="semaine" />
      ) : recentes.length > 0 && (
        // Pas encore de « j'aime » cette semaine : on montre les dernières histoires publiées.
        <SectionGalerie sur={tr("À lire", "Read")} titre={tr("Les dernières histoires publiées", "Latest published stories")} items={recentes} tri="recentes" />
      )}
      {coups.length > 0 && (
        <SectionGalerie sur={tr("Choisies par l'équipe", "Chosen by the team")} titre={tr("Coups de cœur", "Staff picks")} items={coups} tri="coups" />
      )}

      {/* ───── Avis ───── */}
      {avis.length > 0 && (
        <section className="mx-auto max-w-[1200px] px-4 pt-20 sm:px-6">
          <Titre sur={tr("Ils nous font confiance", "They trust us")}>{tr("Ce qu'en disent nos auteurs", "What our authors say")}</Titre>
          {/* Centré : un ou deux avis au lancement ne restent pas collés à gauche. */}
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-10 [&>li]:w-full md:[&>li]:w-[calc(50%-12px)] lg:[&>li]:w-[calc(33.333%-16px)]">
            {avis.map((a, i) => <CarteAvis key={a.nom + i} avis={a} delai={(i % 3) * 0.15} />)}
          </ul>
        </section>
      )}

      {/* ───── Pour qui ───── */}
      <PourQui />
      <TeaserCasUsage />

      {/* ───── Tarifs ───── */}
      <section id="tarifs" className="mx-auto max-w-[1200px] scroll-mt-24 px-4 py-20 sm:px-6">
        <Titre sur={tr("Tarifs", "Pricing")} sous={tr("1 crédit = 1 image livrée. Les crédits réservés pour un épisode interrompu vous sont rendus.", "1 credit = 1 delivered image. Credits reserved for an interrupted episode are refunded.")}>{tr("Commencez gratuitement", "Start for free")}</Titre>
        {plans && (
          <ul className="grid gap-6 md:grid-cols-3">
            {plans.plans.map((p, i) => {
              const vedette = p.id === "creator";
              return (
                <Revele as="li" key={p.id} delai={i * 0.12}
                  className={cn("flex flex-col rounded-[8px] border-2 border-encre bg-bulle p-6", vedette ? "shadow-ink-lg md:-translate-y-2" : "shadow-ink")}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-[24px] leading-[30px]">{planName(p.id, p.name)}</h3>
                    {vedette && <span className="rounded-full border-2 border-encre bg-soleil px-3 py-0.5 text-[12px] font-bold">{tr("Recommandé", "Recommended")}</span>}
                  </div>
                  <p className="mt-4"><span className="tabular text-[32px] font-bold">{p.price_xaf ? fcfa(p.price_xaf) : tr("Gratuit", "Free")}</span>{p.price_xaf > 0 && <span className="text-encre-douce">{tr(" / mois", " / month")}</span>}</p>
                  <ul className="mt-6 flex flex-1 flex-col gap-2 text-[15px]">
                    {[p.price_xaf ? tr(`${p.credits} crédits par mois`, `${p.credits} credits per month`) : tr(`${p.credits} crédits offerts`, `${p.credits} free credits`),
                      tr(`Jusqu'à ${p.max_pages} pages par épisode`, `Up to ${p.max_pages} pages per episode`), tr(`Jusqu'à ${p.max_characters} personnages`, `Up to ${p.max_characters} characters`),
                      p.color ? tr("Noir et blanc ou couleur", "Black & white or colour") : tr("Noir et blanc", "Black & white"), ...(p.redraw ? [tr("Redessiner une page", "Redraw a page")] : [])].map((l) => (
                      <li key={l} className="flex gap-2"><Check size={20} strokeWidth={2.5} className="mt-0.5 shrink-0 text-succes" aria-hidden />{l}</li>
                    ))}
                  </ul>
                  <Link to="/inscription" className={cn(btnClass(vedette ? "primary" : "secondary"), "mt-6 justify-center")}>
                    {p.price_xaf ? tr(`Choisir ${planName(p.id, p.name)}`, `Choose ${planName(p.id, p.name)}`) : tr("Commencer gratuitement", "Start for free")}
                  </Link>
                </Revele>
              );
            })}
          </ul>
        )}
        {plans && (() => {
          const packs = plans.packs ?? [{ id: "pack", ...plans.pack }];
          const petit = packs[0]!;
          const liste = packs.map((p) => p.credits).join(", ").replace(/, (\d+)$/, tr(" ou $1", " or $1"));
          return <p className="mt-8 text-center text-encre-douce">{tr("Besoin de plus ? Des packs de ", "Need more? Packs of ")}<b>{liste} {tr("crédits", "credits")}</b>{tr(", dès ", ", from ")}<b>{fcfa(petit.price_xaf)}</b>{tr(", sans date d'expiration.", ", with no expiry date.")}</p>;
        })()}
      </section>

      {/* ───── Signature ───── */}
      <p className="mx-auto mb-10 flex max-w-[1200px] items-center justify-center gap-2 px-4 text-center text-[15px] font-bold sm:px-6">
        <Sparkles size={18} strokeWidth={2} aria-hidden className="text-vermillon" />
        {tr("Un studio imaginé et fabriqué par ", "A studio designed and built by ")}<a href="https://psikalab.space" target="_blank" rel="noreferrer" className="text-indigo underline">PsikaLab</a>
      </p>

      {/* ───── Appel final ───── */}
      <section className="relative overflow-hidden border-t-2 border-encre bg-vermillon text-sur-vermillon">
        <div className="vitesse pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative mx-auto grid max-w-[1100px] items-center gap-8 px-4 py-16 sm:px-6 md:grid-cols-[1fr_220px]">
          <Revele className="text-center md:text-left">
            <h2 className="font-display text-[36px] leading-[42px] sm:text-[52px] sm:leading-[58px]">{tr("Le premier chapitre commence par une idée.", "The first chapter starts with an idea.")}</h2>
            <p className="mt-4 max-w-xl text-[18px] leading-7">{tr("Écrivez-la, on s'occupe du dessin.", "Write it down, we'll handle the drawing.")}</p>
            <Link to="/inscription" className="gigote mt-8 inline-flex min-h-12 items-center gap-2 rounded-[4px] border-2 border-encre bg-bulle px-6 font-bold text-encre shadow-ink transition-transform hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-ink-sm">
              {tr("Créer mon premier épisode", "Create my first episode")}<ArrowRight size={20} strokeWidth={2} aria-hidden />
            </Link>
          </Revele>
          <Mascotte pose="joie" className="mx-auto h-auto w-[160px] md:w-[210px]" />
        </div>
      </section>

    </div>
  );
}

function SectionGalerie({ sur, titre, items, tri }: { sur: string; titre: string; items: PageGalerie["items"]; tri: TriGalerie }) {
  return (
    <section className="mx-auto max-w-[1200px] px-4 pt-20 sm:px-6">
      <Titre sur={sur} sous={tr("Des chapitres créés par nos auteurs, à lire gratuitement.", "Chapters created by our authors, free to read.")}>{titre}</Titre>
      <ul className="flex flex-wrap justify-center gap-6 [&>li]:w-full sm:[&>li]:w-[calc(50%-12px)] lg:[&>li]:w-[calc(25%-18px)]">
        {items.map((c, i) => <Revele as="li" key={c.id} delai={i * 0.1}><CarteHistoire c={c} semaine={tri === "semaine"} /></Revele>)}
      </ul>
      <p className="mt-8 text-center"><Link to="/galerie" search={{ tri }} className="font-bold text-indigo underline">{tr("Voir toute la galerie", "See the whole gallery")}</Link></p>
    </section>
  );
}

function BandeauPartenaires({ items }: { items: Partenaire[] }) {
  // La liste est doublée pour boucler sans saut ; la copie est cachée aux lecteurs d'écran.
  const piste = (copie: boolean) => (
    <ul className="flex shrink-0 items-center gap-16 pr-16" aria-hidden={copie || undefined}>
      {items.map((p, i) => (
        <li key={p.nom + i} className="shrink-0">
          {(() => {
            const contenu = p.logo
              ? <img src={p.logo} alt={copie ? "" : p.nom} className="h-10 w-auto max-w-[180px] object-contain opacity-70 grayscale transition hover:opacity-100 hover:grayscale-0" />
              : <span className="font-display text-[22px] leading-none text-encre-douce">{p.nom}</span>;
            return p.lien && !copie ? <a href={p.lien} target="_blank" rel="noreferrer">{contenu}</a> : contenu;
          })()}
        </li>
      ))}
    </ul>
  );
  return (
    <section aria-label={tr("Ils nous font confiance", "They trust us")} className="border-y-2 border-encre bg-bulle py-8">
      <p className="label-caps mb-6 text-center">{tr("Ils nous font confiance", "They trust us")}</p>
      <div className="defilement overflow-hidden">
        <div className="defilement-piste flex w-max" style={{ "--duree": `${Math.max(20, items.length * 5)}s` } as CSSProperties}>
          {piste(false)}{piste(true)}
        </div>
      </div>
    </section>
  );
}

function CarteAvis({ avis, delai }: { avis: Avis; delai: number }) {
  const initiales = avis.nom.split(/\s+/).map((m) => m[0]).join("").slice(0, 2).toUpperCase();
  return (
    <Revele as="li" delai={delai} className="flex flex-col">
      <figure className="m-0 flex h-full flex-col">
        <blockquote className="relative flex-1 rounded-[20px] border-2 border-encre bg-bulle p-6 shadow-ink">
          {avis.note && (
            <p className="mb-3 flex gap-0.5" aria-label={tr(`${avis.note} sur 5`, `${avis.note} out of 5`)}>
              {Array.from({ length: 5 }, (_, i) => <Star key={i} size={18} strokeWidth={2} aria-hidden className={i < avis.note! ? "fill-soleil text-encre" : "text-trait"} />)}
            </p>
          )}
          <p className="text-[17px] leading-7">{tr(`« ${avis.texte} »`, `“${avis.texte}”`)}</p>
          {/* queue de bulle */}
          <svg viewBox="0 0 40 24" className="absolute -bottom-[22px] left-10 h-6 w-10" aria-hidden>
            <path d="M0,0 L14,22 L30,0" fill="var(--bulle)" stroke="var(--encre)" strokeWidth="2" strokeLinejoin="round" />
            <path d="M2,0 H28" stroke="var(--bulle)" strokeWidth="4" />
          </svg>
        </blockquote>
        <figcaption className="mt-7 flex items-center gap-3 pl-2">
          {avis.photo
            ? <img src={avis.photo} alt="" className="size-12 rounded-full border-2 border-encre object-cover" />
            : <span className="flex size-12 items-center justify-center rounded-full border-2 border-encre bg-soleil font-bold" aria-hidden>{initiales}</span>}
          <span><span className="block font-bold">{avis.nom}</span><span className="block text-[14px] text-encre-douce">{avis.role}</span></span>
        </figcaption>
      </figure>
    </Revele>
  );
}


/** En-tête : l'idée se tape tout de suite ; « Une idée au hasard » en propose une, lettre après lettre. */
function IdeeEclair() {
  const navigate = useNavigate();
  const [idee, setIdee] = useState("");
  const tirage = useRef<number | null>(null);
  const dernier = useRef(-1);
  useEffect(() => () => { if (tirage.current) window.clearInterval(tirage.current); }, []);
  const auHasard = () => {
    let i = Math.floor(Math.random() * IDEES.length);
    if (i === dernier.current) i = (i + 1) % IDEES.length;
    dernier.current = i;
    const [fr, en] = IDEES[i]!;
    const texte = getLang() === "en" ? en : fr;
    if (tirage.current) window.clearInterval(tirage.current);
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setIdee(texte); return; }
    let n = 0;
    tirage.current = window.setInterval(() => {
      n += 2;
      setIdee(texte.slice(0, n));
      if (n >= texte.length && tirage.current) { window.clearInterval(tirage.current); tirage.current = null; }
    }, 22);
  };
  const lancer = (e: FormEvent) => {
    e.preventDefault();
    try { if (idee.trim()) localStorage.setItem(CLE_IDEE, idee.trim()); } catch { /* stockage indisponible */ }
    navigate({ to: "/inscription" });
  };
  return (
    <form onSubmit={lancer} className="relative mt-8 max-w-xl rounded-[8px] border-2 border-encre bg-bulle p-4 shadow-ink-lg">
      <label htmlFor="idee-eclair" className="label-caps flex items-center gap-1.5"><PenLine size={14} strokeWidth={2.5} aria-hidden />{tr("Votre idée en une phrase", "Your idea in one sentence")}</label>
      <textarea id="idee-eclair" rows={2} maxLength={300} value={idee} onChange={(e) => setIdee(e.target.value)}
        placeholder={tr("Un chat garde en secret la porte entre deux mondes…", "A cat secretly guards the gate between two worlds…")}
        className="mt-2 w-full resize-none rounded-[4px] border-2 border-encre bg-papier px-3 py-2 text-[17px] leading-6 outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-vermillon" />
      <div className="mt-3 flex flex-wrap gap-3">
        <button type="submit" className={cn(btnClass("primary"), "gigote")}>{tr("Dessiner mon idée", "Draw my idea")}<ArrowRight size={20} strokeWidth={2} aria-hidden /></button>
        <button type="button" onClick={auHasard} className={cn(btnClass(), "gigote")}><Dices size={20} strokeWidth={2} aria-hidden />{tr("Une idée au hasard", "Random idea")}</button>
      </div>
    </form>
  );
}

/** Deux bandeaux croisés qui défilent en sens contraires, comme des rubans de chapitre. */
function BandeauxCroises() {
  const mots = ["Shōnen", "Shōjo", "Seinen", "Kodomo", "Afro-manga", tr("Bulles en français", "French balloons"), tr("Bulles en anglais", "English balloons"), tr("Concours", "Contests"), tr("Galerie", "Gallery")];
  const piste = (copie: boolean, couleurEtoile: string) => (
    <ul className="flex shrink-0 items-center gap-8 pr-8" aria-hidden={copie || undefined}>
      {mots.map((m) => <li key={m} className="flex shrink-0 items-center gap-8"><span>{m}</span><span style={{ color: couleurEtoile }}>✦</span></li>)}
    </ul>
  );
  return (
    <div className="relative my-6 h-[150px] overflow-hidden" aria-hidden>
      <div className="absolute inset-x-[-5%] top-8 -rotate-2 border-y-2 border-encre bg-vermillon py-3 font-bangers text-[30px] tracking-wider text-sur-vermillon">
        <div className="defilement-piste flex w-max" style={{ "--duree": "38s" } as CSSProperties}>{piste(false, "var(--soleil)")}{piste(true, "var(--soleil)")}</div>
      </div>
      <div className="absolute inset-x-[-5%] top-[70px] rotate-[1.5deg] border-y-2 border-encre bg-encre py-3 font-bangers text-[30px] tracking-wider text-soleil">
        <div className="defilement-piste flex w-max" style={{ "--duree": "44s", animationDirection: "reverse" } as CSSProperties}>{piste(false, "var(--vermillon)")}{piste(true, "var(--vermillon)")}</div>
      </div>
    </div>
  );
}

/** Une silhouette de personnage, pour les maquettes de fiche. */
function Silhouette({ className, miroir }: { className?: string; miroir?: boolean }) {
  return (
    <svg viewBox="0 0 60 90" className={className} aria-hidden style={miroir ? { transform: "scaleX(-1)" } : undefined}>
      <circle cx="30" cy="20" r="12" fill="var(--encre)" />
      <path d="M18,16 q-10,14 -2,30 q3,-16 6,-22z M42,16 q10,14 2,30 q-3,-16 -6,-22z" fill="var(--encre)" />
      <path d="M17,38 Q30,32 43,38 L48,90 H12Z" fill="var(--encre)" />
      <circle cx="30" cy="58" r="4" fill="var(--vermillon)" />
    </svg>
  );
}

/** Compte les pages « dessinées » de la maquette quand elle arrive à l'écran. */
function CompteurPages({ total }: { total: number }) {
  const [ref, vu] = useRevele<HTMLSpanElement>();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!vu) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setN(total); return; }
    let k = 0;
    const id = window.setInterval(() => { k += 1; setN(k); if (k >= total) window.clearInterval(id); }, 2600 / total);
    return () => window.clearInterval(id);
  }, [vu, total]);
  return <span ref={ref} className="tabular">{n}/{total}</span>;
}

function Etape({ n, titre, texte, r, children, delai }: { n: number; titre: string; texte: string; r: string; children: ReactNode; delai: number }) {
  return (
    <Revele as="li" delai={delai} className="flex flex-col">
      <div className="mb-4 flex items-center gap-3">
        <span className="rebondit flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-encre bg-soleil font-display text-[22px] shadow-ink-sm" style={{ "--r": r } as CSSProperties}>{n}</span>
        <h3 className="font-display text-[22px] leading-[28px]">{titre}</h3>
      </div>
      <p className="mb-5 text-encre-douce">{texte}</p>
      <div className="carte-penchee relative mt-auto rounded-[8px] border-2 border-encre bg-bulle p-4 shadow-ink" style={{ "--r": r } as CSSProperties}>
        <span className="absolute -top-3 right-3 rounded-full border-2 border-encre bg-papier px-2 text-[11px] font-bold uppercase tracking-wide">{tr("Exemple", "Example")}</span>
        {children}
      </div>
    </Revele>
  );
}

/** Les trois étapes, chacune avec une maquette de l'écran correspondant. */
function Quete({ maxPages, maxPersos }: { maxPages: number; maxPersos: number }) {
  const chip = (t: string, on?: boolean) => (
    <span className={cn("rounded-full border-2 border-encre px-2.5 py-0.5 text-[12px] font-bold", on ? "bg-vermillon text-sur-vermillon" : "bg-papier")}>{t}</span>
  );
  const fait = (t: string) => <li className="flex items-center gap-2"><span className="flex size-5 items-center justify-center rounded-full bg-succes text-bulle"><Check size={14} strokeWidth={3} aria-hidden /></span>{t}</li>;
  return (
    <ol className="grid gap-10 md:grid-cols-3 md:gap-8">
      <Etape n={1} delai={0} r="-1.5deg" titre={tr("Racontez l'idée", "Tell your idea")}
        texte={tr("Une phrase ou une page, le style de la série et la langue des bulles.", "A sentence or a page, the series' style and the balloon language.")}>
        <p className="label-caps">{tr("Votre idée", "Your idea")}</p>
        <p className="mt-1 rounded-[4px] border-2 border-encre bg-papier p-2 text-[14px] leading-5">{tr("Une lycéenne entend un masque ancien lui parler…", "A schoolgirl hears an ancient mask speak to her…")}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">{chip("Shōnen")}{chip("Shōjo")}{chip("Afro-manga", true)}{chip("Seinen")}</div>
        <div className="mt-2 flex gap-1.5">{chip("Français", true)}{chip("English")}</div>
      </Etape>
      <Etape n={2} delai={0.15} r="1.5deg" titre={tr("Présentez vos héros", "Introduce your heroes")}
        texte={tr(`Nom, rôle, description, et une photo si vous le voulez. Jusqu'à ${maxPersos} personnages par épisode.`, `Name, role, description, and a photo if you like. Up to ${maxPersos} characters per episode.`)}>
        <div className="flex items-center gap-3">
          <span className="flex size-14 shrink-0 items-end justify-center overflow-hidden rounded-full border-2 border-encre bg-soleil"><Silhouette className="h-12 w-8" /></span>
          <span><span className="block font-display text-[20px] leading-6">Aïcha</span><span className="block text-[13px] text-encre-douce">{tr("Héroïne · 16 ans · courageuse", "Heroine · 16 · brave")}</span></span>
        </div>
        <p className="label-caps mt-4">{tr("Fiche modèle", "Model sheet")}</p>
        <div className="mt-1 flex items-end justify-between rounded-[4px] border-2 border-encre bg-papier px-3 pt-2">
          <Silhouette className="h-16 w-10" /><Silhouette className="h-16 w-10" miroir /><Silhouette className="h-16 w-10" />
          <span className="mb-2 rounded-full bg-succes px-2 text-[12px] font-bold text-bulle">{tr("Prête", "Ready")}</span>
        </div>
      </Etape>
      <Etape n={3} delai={0.3} r="-1deg" titre={tr("Regardez-le se dessiner", "Watch it being drawn")}
        texte={tr(`Le scénario est écrit et vérifié, puis chaque page se dessine sous vos yeux. Jusqu'à ${maxPages} pages.`, `The script is written and checked, then every page is drawn before your eyes. Up to ${maxPages} pages.`)}>
        <p className="font-display text-[18px] leading-6">{tr("Épisode 1 · Le masque", "Episode 1 · The mask")}</p>
        <ul className="mt-3 flex flex-col gap-1.5 text-[14px] font-bold">
          {fait(tr("Scénario écrit", "Script written"))}{fait(tr("Contenu vérifié", "Content checked"))}{fait(tr("Fiches des personnages", "Character sheets"))}
        </ul>
        <div className="mt-3 flex items-center justify-between text-[14px] font-bold"><span>{tr("Pages dessinées", "Pages drawn")}</span><CompteurPages total={5} /></div>
        <div className="mt-1 h-4 overflow-hidden rounded-full border-2 border-encre bg-papier"><div className="remplit h-full bg-vermillon" /></div>
      </Etape>
    </ol>
  );
}

/** Pour qui : trois portes d'entrée, chacune avec Tachou dans une pose différente. */
function PourQui() {
  const cartes: { pose: Pose; fond: string; qui: string; question: string; cta: string; to: "/inscription" | "/contact" | "/classe"; r: string }[] = [
    { pose: "pinceau", fond: "bg-soleil", r: "-1.5deg", to: "/inscription",
      qui: tr("Créateurs et fans de manga", "Creators and manga fans"),
      question: tr("Une histoire vous trotte dans la tête depuis des années ? Il est temps de la lire en vrai.", "A story has been running through your head for years? Time to read it for real."),
      cta: tr("Créer mon épisode", "Create my episode") },
    { pose: "curieux", fond: "bg-[#dfe3f6]", r: "1deg", to: "/classe",
      qui: tr("Écoles, clubs et ateliers", "Schools, clubs and workshops"),
      question: tr("Comptes élèves sans e-mail, contes, biographies, sciences, histoire : l'atelier d'écriture se termine par un vrai manga.", "Student accounts without email, tales, biographies, science, history: the writing workshop ends with a real manga."),
      cta: tr("Créer un espace classe", "Create a classroom") },
    { pose: "joie", fond: "bg-[#f7d6cf]", r: "-1deg", to: "/contact",
      qui: tr("Marques et associations", "Brands and associations"),
      question: tr("Un message à faire passer ? En manga, on le lit jusqu'à la dernière case.", "A message to share? In manga, people read it to the very last panel."),
      cta: tr("Nous écrire", "Write to us") },
  ];
  return (
    <section className="mx-auto max-w-[1200px] px-4 pt-20 sm:px-6">
      <Titre sur={tr("Pour qui ?", "Who is it for?")}>{tr("Une histoire à raconter ? C'est pour vous.", "A story to tell? It's for you.")}</Titre>
      <ul className="grid gap-8 md:grid-cols-3">
        {cartes.map((c, i) => (
          <Revele as="li" key={c.qui} delai={i * 0.12}>
            <Link to={c.to} className="carte-penchee group flex h-full flex-col overflow-hidden rounded-[8px] border-2 border-encre bg-bulle shadow-ink" style={{ "--r": c.r } as CSSProperties}>
              <div className={cn("flex h-[150px] items-end justify-center border-b-2 border-encre", c.fond)}>
                <Mascotte pose={c.pose} className="h-[140px] w-auto translate-y-3" />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h3 className="font-display text-[22px] leading-[28px]">{c.qui}</h3>
                <p className="mt-3 flex-1 text-encre-douce">{c.question}</p>
                <span className="mt-5 inline-flex items-center gap-2 font-bold text-indigo group-hover:underline">{c.cta}<ArrowRight size={18} strokeWidth={2.5} aria-hidden /></span>
              </div>
            </Link>
          </Revele>
        ))}
      </ul>
    </section>
  );
}


/** Aperçu des cas d'usage : huit pastilles qui mènent chacune à sa section de la page dédiée. */
function TeaserCasUsage() {
  const items = [
    [GraduationCap, "ecole", tr("École", "School")], [FlaskConical, "sciences", tr("Sciences", "Science")],
    [Hourglass, "histoire", tr("Histoire", "History")], [Landmark, "cultures", tr("Cultures", "Cultures")],
    [Languages, "langues", tr("Langues", "Languages")], [HeartHandshake, "sensibilisation", tr("Sensibilisation", "Awareness")],
    [Briefcase, "formation", tr("Formation", "Training")], [Users, "familles", tr("Familles", "Families")],
  ] as const;
  return (
    <section className="mx-auto max-w-[1200px] px-4 pt-20 sm:px-6">
      <Titre sur={tr("Cas d'usage", "Use cases")} sous={tr("Apprendre, transmettre, sensibiliser : le manga raconte bien plus que des combats.", "Learn, pass on, raise awareness: manga tells much more than fights.")}>
        {tr("Bien plus qu'un loisir", "Much more than a hobby")}
      </Titre>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {items.map(([Icone, id, nom], i) => (
          <Revele as="li" key={id} delai={i * 0.06}>
            <Link to="/cas-usage" hash={id} className={cn("carte-penchee flex items-center gap-3 rounded-[8px] border-2 border-encre p-4 font-bold shadow-ink", i % 2 ? "bg-bulle" : "bg-soleil")}
              style={{ "--r": i % 2 ? "1.5deg" : "-1.5deg" } as CSSProperties}>
              <Icone size={24} strokeWidth={2} aria-hidden />{nom}
            </Link>
          </Revele>
        ))}
      </ul>
      <p className="mt-8 text-center"><Link to="/cas-usage" className={cn(btnClass(), "gigote")}>{tr("Voir tous les cas d'usage", "See all use cases")}<ArrowRight size={18} strokeWidth={2.5} aria-hidden /></Link></p>
    </section>
  );
}
