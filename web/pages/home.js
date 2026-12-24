import { h, t, icone, garde } from "./outils.js";
import { etat, api } from "./donnees.js";
import { copier } from "./effets.js";
import { depeche } from "./panneaux.js";
import { terminal } from "./terminal.js";

export async function ouvrirTerminal(id, secours) {
	const r = await api("terminal", id ? { id } : { oui: 1 });
	if (!r.bien) { depeche({ genre: "alerte", texte: r.message || t("Je n'arrive pas à ouvrir de terminal.") }); return; }
	if (r.ouvert) depeche({ genre: "bien", texte: id ? t("Un terminal s'ouvre dans le dossier du défi.") : t("Un terminal s'ouvre dans ton Home des fous.") });
	else { depeche({ genre: "info", texte: t("Je n'ai pas trouvé de terminal à ouvrir. Colle la commande dans le tien.") }); secours && secours.focus(); }
}

export const commande = (texte) => copier(h("button.commande", { type: "button", "aria-label": t("Copier la commande") }, h("code", null, texte), icone("copier")), texte);

export function ailleurs(id, texte) {
	const ligne = commande(texte);
	return h("details.terme-ailleurs", null, h("summary", null, t("Je préfère mon propre terminal")), h("div", null, h("button.touche.fine", { type: "button", onclick: () => ouvrirTerminal(id, ligne) }, icone("clavier"), t("L'ouvrir pour moi")), h("small", null, t("ou, dans ton terminal :")), ligne));
}

export function carteHome() {
	return h("a.plaque.home-lien", { href: "#/home" }, icone("maison"), h("div", null, h("h2", null, t("Ton Home des fous")), h("p", null, t("Les fichiers de tous ces défis t'attendent là, avec un vrai terminal."))), icone("droite"));
}

const TOIT = ["...........##......###..", ".........######....###..", ".......##########..###..", ".....##################.", "...###################..", ".######################.", "########################"];

export function ouvrir(scene) {
	const chez = t("Chez toi"), sur = etat.home || "~/home-des-fous", ecran = terminal();
	const piece = (nom, dessin, titre, texte) => h("button.piece", { type: "button", "data-piece": nom || "tout", onclick: () => ecran.taper(`cd '${sur.replace(/'/g, "'\\''")}${nom ? "/" + nom : ""}' && ls\r`) }, icone(dessin), h("b", null, titre), h("code", null, nom ? nom + "/" : "~"), h("span", null, texte));
	const toit = h("svg.toit", { viewBox: "0 0 24 7", preserveAspectRatio: "none", "shape-rendering": "crispEdges", "aria-hidden": "true" }, h("path", { fill: "currentColor", d: TOIT.map((r, y) => [...r.matchAll(/#+/g)].map((m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`).join("")).join("") }));
	const explique = h("details.home-explique", { open: garde.lire("home-lu") !== "1", ontoggle: (e) => { if (!e.target.open) garde.ecrire("home-lu", "1"); } }, h("summary", null, t("C'est quoi, un Home ?")),
		h("p", null, t("Sur un ordinateur, « home » est le nom de ta maison : le dossier où vivent tes fichiers à toi.")),
		h("p", null, t("Ici, c'est pareil. Tout ce que tu ouvres ou fabriques avec l'Atlas arrive dans cette maison, et nulle part ailleurs. C'est un vrai dossier de ton ordinateur : il reste à toi, même sans l'Atlas.")));
	scene.append(h(".maison-page", null,
		h("header", null, h("h1", null, t("Home des fous")), h("code.chemin", null, sur)),
		h("aside", null, explique, h(".maison", { role: "group", "aria-label": chez }, toit, h(".pieces", null,
			piece("ctf", "drapeau", t("Les défis"), t("Un dossier par CTF ouvert")),
			piece("projets", "marteau", t("Les projets"), t("Ceux que le Testeur corrige")),
			piece("outils", "roue", t("Tes outils"), t("Ils se lancent par leur nom")),
			piece("", "maison", t("L'entrée"), t("Le reste est à toi : notes, essais")))),
			h("small", null, t("Clique sur une pièce : le terminal y va.")), ailleurs("", "adf home")),
		ecran.racine));
	return { fermer: ecran.fermer };
}
