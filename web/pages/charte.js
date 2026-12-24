import { h, t, icone, vider, calme } from "./outils.js";
import { api, etat, agir } from "./donnees.js";
import { croquis } from "./croquis.js";
import { depeche } from "./panneaux.js";
import { parchemin } from "./signature.js";

const DESSINS = ["expressions", "cyber", "documentation", "reseau", "defense", "sommet"];
const TEINTES = ["#6ea8ff", "#f0566a", "#f5b84b", "#8ad18f", "#b98aff", "#ff8e2e"];
const jour = (date) => new Date(date + "T12:00").toLocaleDateString(etat.reglages.langue, { day: "numeric", month: "long", year: "numeric" });

export const lireCharte = () => api("charte");

export function regles(liste) {
	return h("ol.charte-regles", null, liste.map((r, i) => h("li", { "--n": TEINTES[i], "--k": i }, croquis(DESSINS[i]), h("div", null, h("b", null, r.titre), h("p", null, r.texte)))));
}

export const signature = () => parchemin(t("Signée le {0}", jour(etat.reglages.charte)));

export async function signer(place) {
	if (!etat.reglages.charte) await agir("reglage", { cle: "charte", valeur: "signer" });
	if (!etat.reglages.charte) { depeche({ genre: "alerte", texte: t("Je n'ai pas pu enregistrer ta signature. Essaie encore.") }); return false; }
	const { feuille, signer: animer } = signature();
	vider(place, feuille);
	place.scrollIntoView({ block: "center", behavior: calme() ? "auto" : "smooth" });
	await animer();
	return true;
}

export function ouvrir(scene) {
	const place = h(".charte-pied", { "aria-live": "polite" }), corps = h("section.plaque.charte");
	scene.append(h(".hub.vue-charte", null, h("header", null, h("h1", null, t("La charte des fous"))), corps));
	const inviter = () => vider(place, h("p", null, t("Pas encore signée")), h("button.touche.or", { type: "button", onclick: async (e) => { e.currentTarget.disabled = true; if (!await signer(place)) inviter(); } }, icone("plume"), t("Je signe")));
	lireCharte().then((r) => { corps.append(h("p.charte-debut", null, r.debut), regles(r.regles), place); etat.reglages.charte ? vider(place, signature().feuille) : inviter(); });
	return {};
}
