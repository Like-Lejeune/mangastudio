import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Archive, ChevronLeft, Coins, KeyRound, Printer, RotateCcw, UserPlus } from "lucide-react";
import { api, statusLabel } from "@/lib/api";
import { intlLocale, tr } from "@/lib/i18n";
import { Button, Card, Container, ErrorNote, Field, Input, PageTitle, Pill, RequireAuth, Textarea } from "@/components/ink";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/classe/$id")({
  head: () => ({ meta: [{ title: tr("Ma classe — MangaStudio", "My class — MangaStudio") }] }),
  component: () => <RequireAuth><MaClasse /></RequireAuth>,
});

type Eleve = { id: string; display_name: string; username: string; credits: number; episodes_done: number; active: boolean };
type Detail = { id: string; name: string; school: string; code: string; archived: boolean; students: number; teacher_credits: number; students_list: Eleve[] };
type Carte = { id: string; display_name?: string; username: string; password: string };
type EpisodeEleve = { id: string; number: number; title: string | null; status: string; page_count: number; series_title: string; template: string; student: string; created_at: string };

const MODELES: Record<string, () => string> = {
  conte: () => tr("Conte", "Tale"), biographie: () => tr("Biographie", "Biography"), sciences: () => tr("Sciences", "Science"), histoire: () => tr("Histoire", "History"),
};

function MaClasse() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const { data: c, error, isLoading } = useQuery({ queryKey: ["classe", id], queryFn: () => api<Detail>(`/classes/${id}`) });
  const { data: episodes } = useQuery({ queryKey: ["classe", id, "episodes"], queryFn: () => api<EpisodeEleve[]>(`/classes/${id}/episodes`), refetchInterval: 15000 });
  const [noms, setNoms] = useState("");
  const [cartes, setCartes] = useState<Carte[]>([]);
  const [montant, setMontant] = useState(10);
  const [choisis, setChoisis] = useState<string[]>([]);
  const rafraichir = () => { qc.invalidateQueries({ queryKey: ["classe", id] }); qc.invalidateQueries({ queryKey: ["me"] }); };

  const ajouter = useMutation({
    mutationFn: () => api<{ students: Carte[] }>(`/classes/${id}/students`, { body: { names: noms.split("\n").map((n) => n.trim()).filter(Boolean) } }),
    onSuccess: (r) => { setCartes(r.students); setNoms(""); rafraichir(); },
  });
  const nouveauMdp = useMutation({
    mutationFn: (e: Eleve) => api<Carte>(`/classes/${id}/students/${e.id}/password`, { method: "POST" }).then((r) => ({ ...r, display_name: e.display_name })),
    onSuccess: (r) => setCartes([r]),
  });
  const actif = useMutation({
    mutationFn: (e: Eleve) => api(`/classes/${id}/students/${e.id}/active`, { body: { active: !e.active } }),
    onSuccess: rafraichir,
  });
  const donner = useMutation({
    mutationFn: () => api<{ given: number; students: number }>(`/classes/${id}/credits`, { body: { amount: montant, student_ids: choisis } }),
    onSuccess: () => { setChoisis([]); rafraichir(); },
  });
  const reprendre = useMutation({
    mutationFn: () => api<{ returned: number }>(`/classes/${id}/credits/take-back`, { method: "POST" }),
    onSuccess: rafraichir,
  });
  const archiver = useMutation({
    mutationFn: (archived: boolean) => api(`/classes/${id}`, { method: "PATCH", body: { archived } }),
    onSuccess: () => { rafraichir(); qc.invalidateQueries({ queryKey: ["classes"] }); },
  });

  if (isLoading) return <Container><p className="text-encre-douce">{tr("Chargement…", "Loading…")}</p></Container>;
  if (error || !c) return <Container><ErrorNote error={error ?? new Error(tr("Classe introuvable.", "Class not found."))} /></Container>;
  const eleves = c.students_list;
  const actifs = eleves.filter((e) => e.active);
  const cible = choisis.length ? choisis.length : actifs.length;
  const site = typeof window !== "undefined" ? window.location.host : "mangastudio.psikalab.space";

  return (
    <Container>
      <Link to="/classe" className="mb-4 inline-flex min-h-11 items-center gap-1 font-bold hover:underline print:hidden"><ChevronLeft size={18} strokeWidth={2.5} aria-hidden />{tr("Mes classes", "My classes")}</Link>
      <div className="print:hidden">
        <PageTitle sub={<span className="flex flex-wrap items-center gap-2">{c.school && <span>{c.school}</span>}<Pill tone="soleil">{tr("Code", "Code")} <span className="tabular">{c.code}</span></Pill>{c.archived && <Pill tone="alerte">{tr("Archivée", "Archived")}</Pill>}</span>}>
          {c.name}
        </PageTitle>
      </div>

      {cartes.length > 0 && (
        <section className="zone-impression mb-10" aria-label={tr("Cartes de connexion", "Login cards")}>
          <div className="mb-4 flex flex-wrap items-center gap-3 print:hidden">
            <p className="font-bold">{tr("Notez ou imprimez ces cartes maintenant : les mots de passe ne seront plus affichés.", "Write down or print these cards now: the passwords won't be shown again.")}</p>
            <Button variant="primary" onClick={() => window.print()}><Printer size={20} strokeWidth={2} aria-hidden />{tr("Imprimer les cartes", "Print the cards")}</Button>
            <Button onClick={() => setCartes([])}>{tr("Fermer", "Close")}</Button>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2">
            {cartes.map((k) => (
              <li key={k.id} className="break-inside-avoid rounded-[8px] border-2 border-dashed border-encre bg-bulle p-4">
                <img src="/brand/logo.svg" alt="MangaStudio" className="h-7" />
                <p className="mt-3 font-display text-[20px] leading-6">{k.display_name}</p>
                <p className="text-[13px] text-encre-douce">{tr(`Classe ${c.name} · ${site}`, `Class ${c.name} · ${site}`)}</p>
                <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 text-[15px]">
                  <dt className="font-bold">{tr("Identifiant", "Username")}</dt><dd className="tabular break-all">{k.username}</dd>
                  <dt className="font-bold">{tr("Mot de passe", "Password")}</dt><dd className="tabular">{k.password}</dd>
                </dl>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-8 print:hidden lg:grid-cols-[1fr_360px]">
        <section aria-label={tr("Élèves", "Students")}>
          <h2 className="mb-3 font-display text-[22px] leading-[28px]">{tr(`Élèves (${eleves.length})`, `Students (${eleves.length})`)}</h2>
          {eleves.length === 0 ? (
            <Card><p className="text-encre-douce">{tr("Aucun élève pour l'instant : ajoutez leurs prénoms avec le formulaire.", "No students yet: add their first names with the form.")}</p></Card>
          ) : (
            <div className="overflow-x-auto rounded-[8px] border-2 border-encre bg-bulle">
              <table className="w-full min-w-[640px] text-[14px]">
                <thead>
                  <tr className="border-b-2 border-encre text-left">
                    <th className="p-3"><span className="sr-only">{tr("Choisir", "Select")}</span></th>
                    <th className="p-3">{tr("Élève", "Student")}</th><th className="p-3">{tr("Identifiant", "Username")}</th>
                    <th className="p-3 text-right">{tr("Crédits", "Credits")}</th><th className="p-3 text-right">{tr("Épisodes", "Episodes")}</th><th className="p-3" />
                  </tr>
                </thead>
                <tbody>
                  {eleves.map((e) => (
                    <tr key={e.id} className={cn("border-b border-encre/20 last:border-0", !e.active && "text-encre-douce")}>
                      <td className="p-3"><input type="checkbox" aria-label={tr(`Choisir ${e.display_name}`, `Select ${e.display_name}`)} disabled={!e.active} checked={choisis.includes(e.id)}
                        onChange={(ev) => setChoisis((l) => ev.target.checked ? [...l, e.id] : l.filter((x) => x !== e.id))} className="size-5 accent-vermillon" /></td>
                      <td className="p-3 font-bold">{e.display_name}{!e.active && <> · {tr("désactivé", "disabled")}</>}</td>
                      <td className="tabular p-3">{e.username}</td>
                      <td className="tabular p-3 text-right">{e.credits}</td>
                      <td className="tabular p-3 text-right">{e.episodes_done}</td>
                      <td className="p-3">
                        <span className="flex justify-end gap-2">
                          <button type="button" onClick={() => nouveauMdp.mutate(e)} className="inline-flex min-h-9 items-center gap-1 rounded-[4px] border-2 border-encre px-2 font-bold hover:bg-papier" title={tr("Nouveau mot de passe", "New password")}>
                            <KeyRound size={16} strokeWidth={2} aria-hidden /><span className="sr-only sm:not-sr-only">{tr("Mot de passe", "Password")}</span>
                          </button>
                          <button type="button" onClick={() => actif.mutate(e)} className="inline-flex min-h-9 items-center rounded-[4px] border-2 border-encre px-2 font-bold hover:bg-papier">
                            {e.active ? tr("Désactiver", "Disable") : tr("Réactiver", "Enable")}
                          </button>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <ErrorNote error={nouveauMdp.error ?? actif.error} />

          <h2 className="mb-3 mt-10 font-display text-[22px] leading-[28px]">{tr("Leurs épisodes", "Their episodes")}</h2>
          {!episodes?.length ? (
            <Card><p className="text-encre-douce">{tr("Les épisodes de vos élèves apparaîtront ici, à lire dès qu'ils sont terminés.", "Your students' episodes will show up here, ready to read as soon as they're done.")}</p></Card>
          ) : (
            <ul className="flex flex-col gap-3">
              {episodes.map((e) => (
                <li key={e.id}>
                  <Link to="/episodes/$id" params={{ id: e.id }} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-[8px] border-2 border-encre bg-bulle p-4 hover:bg-papier">
                    <span className="font-bold">{e.student}</span>
                    <span className="min-w-0 flex-1">{e.series_title || tr("Nouvelle série", "New series")} · {e.title || tr(`Épisode ${e.number}`, `Episode ${e.number}`)}</span>
                    {MODELES[e.template] && <Pill>{MODELES[e.template]!()}</Pill>}
                    <Pill tone={e.status === "done" ? "succes" : e.status === "failed" || e.status === "blocked" ? "alerte" : "indigo"}>{statusLabel(e.status)}</Pill>
                    <span className="text-[13px] text-encre-douce">{new Date(e.created_at).toLocaleDateString(intlLocale())}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-6">
          {!c.archived && (
            <Card featured>
              <h2 className="flex items-center gap-2 font-display text-[22px] leading-[28px]"><UserPlus size={22} strokeWidth={2} aria-hidden />{tr("Ajouter des élèves", "Add students")}</h2>
              <form className="mt-4 flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); ajouter.mutate(); }}>
                <Field label={tr("Un prénom par ligne", "One first name per line")} htmlFor="noms" hint={<p className="text-[13px] text-encre-douce">{tr("Le prénom (et l'initiale du nom si besoin) suffit : évitez les noms complets.", "A first name (and last-name initial if needed) is enough: avoid full names.")}</p>}>
                  <Textarea id="noms" rows={6} required value={noms} onChange={(e) => setNoms(e.target.value)} placeholder={"Awa\nÉric N.\nKai"} />
                </Field>
                <ErrorNote error={ajouter.error} />
                <Button type="submit" variant="primary" disabled={ajouter.isPending || !noms.trim()}>{ajouter.isPending ? tr("Création des comptes…", "Creating accounts…") : tr("Créer les comptes", "Create the accounts")}</Button>
              </form>
            </Card>
          )}

          <Card>
            <h2 className="flex items-center gap-2 font-display text-[22px] leading-[28px]"><Coins size={22} strokeWidth={2} aria-hidden />{tr("Crédits", "Credits")}</h2>
            <p className="mt-2">{tr("Votre solde : ", "Your balance: ")}<b className="tabular">{c.teacher_credits}</b> {tr("crédits", "credits")}</p>
            <form className="mt-4 flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); donner.mutate(); }}>
              <Field label={tr("Crédits par élève", "Credits per student")} htmlFor="montant">
                <Input id="montant" type="number" min={1} max={200} required value={montant} onChange={(e) => setMontant(Number(e.target.value))} />
              </Field>
              <p className="text-[14px] text-encre-douce">
                {choisis.length ? tr(`Pour les ${choisis.length} élève(s) cochés`, `For the ${choisis.length} selected student(s)`) : tr("Pour toute la classe (cochez des élèves pour choisir)", "For the whole class (tick students to choose)")}
                {" : "}<b className="tabular">{montant * cible}</b> {tr("crédits au total.", "credits in total.")}
              </p>
              <ErrorNote error={donner.error} />
              {donner.isSuccess && <p role="status" className="font-bold text-succes">{tr("Crédits donnés.", "Credits given.")}</p>}
              <Button type="submit" variant="primary" disabled={donner.isPending || !actifs.length || c.archived}>{tr("Donner les crédits", "Give credits")}</Button>
            </form>
            <button type="button" disabled={reprendre.isPending} className="mt-4 inline-flex min-h-11 items-center gap-2 text-[14px] font-bold text-indigo underline"
              onClick={() => { if (confirm(tr("Récupérer les crédits non utilisés de tous les élèves ?", "Take back all students' unused credits?"))) reprendre.mutate(); }}>
              <RotateCcw size={16} strokeWidth={2} aria-hidden />{tr("Récupérer les crédits non utilisés", "Take back unused credits")}
            </button>
            {reprendre.isSuccess && <p role="status" className="text-[14px] font-bold text-succes">{tr(`${reprendre.data.returned} crédit(s) récupéré(s).`, `${reprendre.data.returned} credit(s) taken back.`)}</p>}
          </Card>

          <Card>
            <h2 className="flex items-center gap-2 font-display text-[20px] leading-[26px]"><Archive size={20} strokeWidth={2} aria-hidden />{c.archived ? tr("Classe archivée", "Archived class") : tr("Fin d'année", "End of year")}</h2>
            <p className="mt-2 text-[14px] text-encre-douce">{c.archived
              ? tr("Les élèves ne peuvent plus se connecter. Leurs épisodes restent lisibles ici.", "Students can no longer sign in. Their episodes stay readable here.")
              : tr("Archiver ferme les comptes des élèves ; vous gardez leurs épisodes. Récupérez d'abord les crédits non utilisés.", "Archiving closes the students' accounts; you keep their episodes. Take back unused credits first.")}</p>
            <Button className="mt-4" disabled={archiver.isPending} onClick={() => { if (c.archived || confirm(tr("Archiver cette classe ?", "Archive this class?"))) archiver.mutate(!c.archived); }}>
              {c.archived ? tr("Réactiver la classe", "Reactivate the class") : tr("Archiver la classe", "Archive the class")}
            </Button>
            <ErrorNote error={archiver.error} />
          </Card>
        </div>
      </div>
    </Container>
  );
}
