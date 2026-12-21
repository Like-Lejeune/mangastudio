import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { BookOpenCheck, GraduationCap, KeyRound, Plus, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { tr } from "@/lib/i18n";
import { useMe } from "@/lib/session";
import { Button, Card, Container, ErrorNote, Field, Input, PageTitle, Pill, RequireAuth } from "@/components/ink";
import { Mascotte } from "@/components/accueil/Mascotte";

export const Route = createFileRoute("/classe/")({
  head: () => ({ meta: [{ title: tr("Espace classe — MangaStudio", "Classroom — MangaStudio") }] }),
  component: () => <RequireAuth><EspaceClasse /></RequireAuth>,
});

export type Classe = { id: string; name: string; school: string; code: string; archived: boolean; students: number; created_at: string };

function EspaceClasse() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const { data: classes, error, isLoading } = useQuery({ queryKey: ["classes"], queryFn: () => api<Classe[]>("/classes"), enabled: me?.role !== "eleve" });
  const [name, setName] = useState("");
  const [school, setSchool] = useState("");
  const [consent, setConsent] = useState(false);
  const creer = useMutation({
    mutationFn: () => api<Classe>("/classes", { body: { name, school, consent } }),
    onSuccess: () => { setName(""); setSchool(""); setConsent(false); qc.invalidateQueries({ queryKey: ["classes"] }); },
  });

  if (me?.role === "eleve") {
    return <Container><Card><p>{tr("L'espace classe est réservé aux enseignants.", "The classroom space is for teachers.")}</p></Card></Container>;
  }
  const actives = (classes ?? []).filter((c) => !c.archived);
  const archivees = (classes ?? []).filter((c) => c.archived);

  return (
    <Container>
      <PageTitle sub={tr("Créez les comptes de vos élèves, donnez-leur des crédits et lisez leurs mangas.", "Create your students' accounts, give them credits and read their manga.")}>
        {tr("Espace classe", "Classroom")}
      </PageTitle>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <section aria-label={tr("Mes classes", "My classes")}>
          {isLoading && <p className="text-encre-douce">{tr("Chargement…", "Loading…")}</p>}
          <ErrorNote error={error} />
          {!isLoading && actives.length === 0 && (
            <Card className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
              <Mascotte pose="curieux" className="h-auto w-[110px] shrink-0" />
              <div>
                <p className="font-display text-[22px] leading-[28px]">{tr("Votre première classe", "Your first class")}</p>
                <p className="mt-2 text-encre-douce">{tr("Un atelier d'écriture qui se termine par un vrai manga : créez la classe avec le formulaire, ajoutez les prénoms de vos élèves, imprimez leurs cartes de connexion.",
                  "A writing workshop that ends with a real manga: create the class with the form, add your students' first names, print their login cards.")}</p>
              </div>
            </Card>
          )}
          <ul className="grid gap-5 sm:grid-cols-2">
            {actives.map((c) => (
              <li key={c.id}>
                <Link to="/classe/$id" params={{ id: c.id }} className="carte-penchee block rounded-[8px] border-2 border-encre bg-bulle p-5 shadow-ink">
                  <span className="flex items-center gap-2 font-display text-[22px] leading-[28px]"><GraduationCap size={22} strokeWidth={2} aria-hidden />{c.name}</span>
                  {c.school && <span className="mt-1 block text-encre-douce">{c.school}</span>}
                  <span className="mt-3 flex flex-wrap gap-2"><Pill>{tr(`${c.students} élève(s)`, `${c.students} student(s)`)}</Pill><Pill tone="soleil">{tr("Code", "Code")} <span className="tabular">{c.code}</span></Pill></span>
                </Link>
              </li>
            ))}
          </ul>
          {archivees.length > 0 && (
            <details className="mt-8">
              <summary className="cursor-pointer font-bold">{tr(`Classes archivées (${archivees.length})`, `Archived classes (${archivees.length})`)}</summary>
              <ul className="mt-3 flex flex-col gap-2">
                {archivees.map((c) => <li key={c.id}><Link to="/classe/$id" params={{ id: c.id }} className="font-bold text-indigo underline">{c.name}</Link></li>)}
              </ul>
            </details>
          )}

          <ul className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              [KeyRound, tr("Sans e-mail", "No email"), tr("Chaque élève reçoit un identifiant et un mot de passe à recopier : pas besoin d'adresse e-mail.", "Each student gets a username and password to copy: no email address needed.")],
              [ShieldCheck, tr("Protégé", "Protected"), tr("Pas de paiement, pas de partage public, pas de galerie ni de concours pour les élèves.", "No payments, no public sharing, no gallery or contests for students.")],
              [BookOpenCheck, tr("Suivi", "Follow-up"), tr("Vous lisez chaque épisode de vos élèves et vous gardez la main sur leurs crédits.", "You read every episode your students make and control their credits.")],
            ].map(([Icone, t, d]) => {
              const I = Icone as typeof KeyRound;
              return (
                <li key={t as string} className="rounded-[8px] border-2 border-encre bg-bulle p-4">
                  <I size={22} strokeWidth={2} aria-hidden />
                  <p className="mt-2 font-bold">{t as string}</p>
                  <p className="text-[14px] leading-5 text-encre-douce">{d as string}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <Card featured className="h-fit">
          <h2 className="font-display text-[24px] leading-[30px]">{tr("Nouvelle classe", "New class")}</h2>
          <form className="mt-6 flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); creer.mutate(); }}>
            <Field label={tr("Nom de la classe", "Class name")} htmlFor="classe-nom">
              <Input id="classe-nom" required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("6e B, club manga…", "Year 7 B, manga club…")} />
            </Field>
            <Field label={tr("Établissement (facultatif)", "School (optional)")} htmlFor="classe-ecole">
              <Input id="classe-ecole" maxLength={120} value={school} onChange={(e) => setSchool(e.target.value)} />
            </Field>
            <label className="flex items-start gap-3 text-[14px] leading-5">
              <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-vermillon" />
              <span>{tr("J'atteste avoir l'accord des parents ou de mon établissement pour créer des comptes à mes élèves, et je supervise leur utilisation.",
                "I confirm I have the consent of the parents or my school to create accounts for my students, and I supervise their use.")}</span>
            </label>
            <ErrorNote error={creer.error} />
            <Button type="submit" variant="primary" disabled={creer.isPending || !consent}><Plus size={20} strokeWidth={2} aria-hidden />{creer.isPending ? tr("Création…", "Creating…") : tr("Créer la classe", "Create the class")}</Button>
          </form>
        </Card>
      </div>
    </Container>
  );
}
