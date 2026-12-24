import { h, t, icone, vider } from "./outils.js";
import { etat, api, relire } from "./donnees.js";
import { copier } from "./effets.js";
import { depeche } from "./panneaux.js";

export async function ouvrirTerminal(id, secours) {
	const r = await api("terminal", id ? { id } : { oui: 1 });
	if (!r.bien) { depeche({ genre: "alerte", texte: r.message || t("Je n'arrive pas à ouvrir de terminal.") }); return; }
	if (r.ouvert) depeche({ genre: "bien", texte: id ? t("Un terminal s'ouvre dans le dossier du défi.") : t("Un terminal s'ouvre dans ton Home des fous.") });
	else { depeche({ genre: "info", texte: t("Je n'ai pas trouvé de terminal à ouvrir. Colle la commande dans le tien.") }); secours && secours.focus(); }
	if (id) relire();
}

export const commande = (texte) => copier(h("button.commande", { type: "button", "aria-label": t("Copier la commande") }, h("code", null, texte), icone("copier")), texte);

export function carteHome() {
	const ligne = commande("adf home"), plus = h("details.home-plus");
	vider(plus, h("summary", null, t("À quoi sert ce dossier ?")), h("ul", null,
		h("li", null, h("code", null, "ctf/"), " ", t("les fichiers des défis que tu ouvres, un dossier par défi")),
		h("li", null, h("code", null, "outils/"), " ", t("tes propres programmes : ils se lancent par leur nom")),
		h("li", null, t("Le reste est à toi : notes, essais, scripts. L'outil n'y efface rien."))));
	return h("section.plaque.home", null,
		h("div", null, h("small", null, t("Chez toi")), h("h2", null, t("Home des fous")), h("p", null, t("Un vrai dossier sur ton ordinateur, avec un vrai terminal. Tu y fais ce que tu veux.")), h("code.chemin", null, etat.home), plus),
		h("div.home-actions", null, h("button.touche.or", { type: "button", onclick: () => ouvrirTerminal("", ligne) }, icone("clavier"), t("Ouvrir un terminal")), h("small", null, t("ou, dans ton terminal :")), ligne));
}
