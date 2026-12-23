import { t } from "./outils.js";

export const DOSAGE = () => [
	["combien", t("Combien par jour"), t("Le nombre de défis proposés chaque matin. Tu peux toujours en demander un de plus."), ["3", "1", "2", "4", "5", "6"], ["3", "1", "2", "4", "5", "6"]],
	["sortes", t("Sortes de défis"), t("Écrire un programme, trouver un bug, ou chercher un drapeau caché."), ["toutes", "programmes", "bugs", "drapeaux", "sans-drapeaux", "sans-bugs", "sans-programmes"], [t("Les trois"), t("Programmes seulement"), t("Bugs seulement"), t("Drapeaux seulement"), t("Programmes et bugs"), t("Programmes et drapeaux"), t("Bugs et drapeaux")]],
	["difficulte", t("Difficulté des défis"), t("« À mon niveau » suit tes derniers résultats. Sinon, tous les défis visent le niveau choisi."), ["adaptee", "1", "2", "3", "4"], [t("À mon niveau"), t("Facile"), t("Moyen"), t("Difficile"), t("Hardcore")]],
	["matiere", t("Sujet des défis"), t("Ce que tu préfères manipuler dans les programmes et les bugs."), ["toutes", "texte", "nombres", "logique"], [t("Un peu de tout"), t("Des textes"), t("Des nombres"), t("De la logique")]]
];
