import { tr } from "@/lib/i18n";

/**
 * Modèles pédagogiques de la création de série (écoles, clubs, associations).
 * Les champs guidés composent l'idée envoyée au scénariste ; le modèle ajoute ses propres consignes
 * côté serveur (pipeline/prompts.py, TEMPLATES) : morale du conte, faits respectés, notion exacte.
 */
export type Modele = "" | "conte" | "biographie" | "sciences" | "histoire";
type Champ = { id: string; label: string; exemple: string; long?: boolean };

export const MODELES_SERIE: Record<Exclude<Modele, "">, { nom: () => string; aide: () => string; champs: () => Champ[] }> = {
  conte: {
    nom: () => tr("Conte", "Tale"),
    aide: () => tr("Un conte de la tradition orale, avec une épreuve et une morale à la fin.", "A tale from the oral tradition, with a test and a moral at the end."),
    champs: () => [
      { id: "heros", label: tr("Le héros du conte", "The hero of the tale"), exemple: tr("Kulu la tortue, rusée mais impatiente", "Kulu the tortoise, cunning but impatient") },
      { id: "lieu", label: tr("Où se passe-t-il ?", "Where does it take place?"), exemple: tr("Un village au bord d'un grand fleuve", "A village on the banks of a great river") },
      { id: "epreuve", label: tr("L'épreuve ou le problème", "The test or the problem"), exemple: tr("La saison sèche arrive et le puits du village est vide", "The dry season comes and the village well is empty"), long: true },
      { id: "morale", label: tr("La morale (facultatif)", "The moral (optional)"), exemple: tr("Seul on va vite, ensemble on va loin", "Alone you go fast, together you go far") },
    ],
  },
  biographie: {
    nom: () => tr("Biographie", "Biography"),
    aide: () => tr("La vie d'une personne réelle. Donnez des faits sûrs : le scénario s'y tient et n'invente ni dates ni citations. Relisez le résultat avec vos élèves.",
      "The life of a real person. Give reliable facts: the script sticks to them and invents no dates or quotes. Review the result with your students."),
    champs: () => [
      { id: "personne", label: tr("La personne", "The person"), exemple: tr("Wangari Maathai", "Wangari Maathai") },
      { id: "epoque", label: tr("Époque et lieu", "Period and place"), exemple: tr("Kenya, de 1940 à 2011", "Kenya, from 1940 to 2011") },
      { id: "faits", label: tr("Les faits importants", "The key facts"), exemple: tr("Le Mouvement de la ceinture verte en 1977, des millions d'arbres plantés, le prix Nobel de la paix en 2004…", "The Green Belt Movement in 1977, millions of trees planted, the 2004 Nobel Peace Prize…"), long: true },
      { id: "retenir", label: tr("Ce qu'il faut retenir", "What to remember"), exemple: tr("Protéger la nature, c'est protéger les gens", "Protecting nature means protecting people") },
    ],
  },
  sciences: {
    nom: () => tr("Sciences", "Science"),
    aide: () => tr("Une notion expliquée à travers une aventure, avec des mots simples et des exemples du quotidien.", "A concept explained through an adventure, in simple words with everyday examples."),
    champs: () => [
      { id: "notion", label: tr("La notion à expliquer", "The concept to explain"), exemple: tr("Le cycle de l'eau", "The water cycle") },
      { id: "niveau", label: tr("Pour quels lecteurs ?", "For which readers?"), exemple: tr("Élèves de CM2, 10 ans", "Year 6 pupils, age 10") },
      { id: "aventure", label: tr("Le héros et son aventure", "The hero and their adventure"), exemple: tr("Une goutte d'eau qui veut revoir l'océan", "A water drop who wants to see the ocean again"), long: true },
      { id: "retenir", label: tr("Ce qu'il faut retenir", "What to remember"), exemple: tr("Évaporation, condensation, précipitation", "Evaporation, condensation, precipitation") },
    ],
  },
  histoire: {
    nom: () => tr("Histoire", "History"),
    aide: () => tr("Un événement historique raconté aux élèves. Le scénario respecte vos faits et dit à la fin ce qui est documenté et ce qui est imaginé.",
      "A historical event told to students. The script respects your facts and states at the end what is documented and what is imagined."),
    champs: () => [
      { id: "evenement", label: tr("L'événement", "The event"), exemple: tr("Les premiers pas sur la Lune", "The first steps on the Moon") },
      { id: "date", label: tr("Date et lieu", "Date and place"), exemple: tr("20 juillet 1969, mission Apollo 11", "20 July 1969, Apollo 11 mission") },
      { id: "faits", label: tr("Les faits à respecter", "The facts to respect"), exemple: tr("Neil Armstrong et Buzz Aldrin sur la Lune, Michael Collins en orbite…", "Neil Armstrong and Buzz Aldrin on the Moon, Michael Collins in orbit…"), long: true },
      { id: "regard", label: tr("Qui raconte ? (facultatif)", "Who tells it? (optional)"), exemple: tr("Une enfant qui regarde la retransmission à la radio", "A child following the broadcast on the radio") },
    ],
  },
};
