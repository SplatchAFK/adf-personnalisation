import { h, t, icone, vider, accord, langueDite } from "./outils.js";
import { etat, agir, api, relire } from "./donnees.js";
import { monde } from "./monde.js";
import { relief } from "./effets.js";
import { depeche } from "./panneaux.js";
import { DOSAGE } from "./dosage.js";
import { reglages } from "./reglages.js";
import { series, partSerie } from "./series.js";
import { carteSerie, suivreFleches } from "./ctf.js";

export const DESSINS_JOUR = { programme: "plume", bug: "insecte", drapeau: "drapeau" };
export const adresseJour = (d) => "#/jour/" + d.id;
const SORTES = ["programme", "bug", "drapeau"];
export const joursDe = (age) => etat.jours.filter((d) => d.age === age).sort((a, b) => SORTES.indexOf(a.genre) - SORTES.indexOf(b.genre) || a.id.localeCompare(b.id));
const dire = (age) => { const d = new Date(); d.setDate(d.getDate() - age); return d.toLocaleDateString(langueDite(), { weekday: "long", day: "numeric", month: "long" }); };
const etatDit = (d) => d.etat === 2 ? t("réussi") : d.essais ? accord(d.essais, "{0} essai", "{0} essais") : d.etat ? t("en cours") : t("à faire");

async function encore(d) {
	const r = await api("autre-jour", { id: d.id });
	if (!r.bien) { depeche({ genre: "info", texte: r.message || t("Je n'ai pas pu en choisir un autre.") }); return; }
	await relire();
}

export function carteJour(d, i) {
	const neuf = !d.etat && !d.essais;
	const carte = h("a.jour-carte", { href: adresseJour(d), class: "jour-carte de-" + d.genre + (d.etat === 2 ? " reussi" : ""), "--i": i },
		h("header", null, h("i.medaillon", null, icone(d.etat === 2 ? "coche" : DESSINS_JOUR[d.genre])), h("small", null, d.nom), h("span.crans", { role: "img", "aria-label": t("Difficulté {0} sur 4", d.niveau) }, [1, 2, 3, 4].map((k) => h("i", { class: k <= d.niveau ? "plein" : null })))),
		h("h3", null, d.titre), h("p", null, d.raison),
		h("footer", null, h("span", null, etatDit(d)), icone("droite")));
	return h(".jour-case", null, relief(carte, 6), h("button.touche.fine.encore", { type: "button", onclick: () => encore(d) }, icone(neuf ? "hasard" : "plus"), neuf ? t("Un autre") : t("Un de plus")));
}

export function ouvrir(scene) {
	monde.poser(document.documentElement.dataset.nuit === "non" ? "petit" : "ombre");
	const cartes = h(".jour-cartes"), date = h("p.jour-date"), serie = h("p.repare"), frise = h("ol.frise", { "aria-label": t("Les quatorze derniers jours") }), doses = h(".dosage", { role: "group", "aria-label": t("Régler mes défis") });
	const restes = h("section"), codes = h("section");
	scene.append(h(".hub", null,
		h("header", null, h("h1", null, t("Les défis du jour")), serie),
		h("section", null, h("header", null, date, frise), doses, cartes), restes, codes));

	function peindre() {
		const l = joursDe(0), ici = document.activeElement?.dataset?.dose;
		date.textContent = dire(0);
		vider(serie, h("span", null, etat.serieJours), h("span", null, accord(etat.serieJours, "jour de suite", "jours de suite")));
		vider(frise, Array.from({ length: 14 }, (_, k) => { const j = joursDe(13 - k).slice(0, 6); return h("li", { "aria-label": `${dire(13 - k)} : ${j.filter((d) => d.etat === 2).length}/${j.length}`, "data-bulle": dire(13 - k) }, Array.from({ length: Math.max(3, j.length) }, (_x, i) => h("i", { class: j[i] ? j[i].etat === 2 ? "fait" : "prevu" : null }))); }));
		vider(doses, etat.reglages.jour ? null : [DOSAGE().map(([cle, nom, , valeurs, noms]) => { const i = etat.reglages[cle] || 0; return h("button", { type: "button", "data-dose": cle, "aria-label": `${nom} : ${noms[i]}`, onclick: () => agir("reglage", { cle, valeur: valeurs[(i + 1) % valeurs.length] }) }, h("small", null, nom), h("b", null, noms[i]), icone("hasard")); }), h("button.rond", { type: "button", "aria-label": t("Tous les réglages"), onclick: () => reglages("defis") }, icone("roue"))]);
		if (ici) doses.querySelector(`[data-dose="${ici}"]`)?.focus({ preventScroll: true });
		vider(cartes, l.length ? l.map(carteJour) : h(".plaque.eteint", null, h("p", null, t("Les défis du jour sont éteints.")), h("button.touche.or", { type: "button", onclick: () => agir("reglage", { cle: "jour", valeur: "oui" }) }, t("Allumer"))));
		const vieux = etat.jours.filter((d) => d.age > 0 && d.etat !== 2 && (d.essais || d.etat)).slice(0, 6);
		restes.hidden = !vieux.length;
		vider(restes, h("header", null, h("h2", null, t("Pas finis, les jours d'avant"))), h("ul.jour-rapide", null, vieux.map((d) => h("li", null, h("a", { href: adresseJour(d) }, icone(DESSINS_JOUR[d.genre]), h("span", null, h("b", null, d.titre), h("small", null, `${d.nom} · ${dire(d.age)}`)), h("small", null, etatDit(d)))))));
		const s = series().filter((x) => x.etat !== "bientot" && partSerie(x).part < 1).sort((a, b) => b.installe - a.installe || partSerie(b).part - partSerie(a).part || a.niveau - b.niveau).slice(0, 3);
		vider(codes, h("header", null, h("h2", null, t("Envie de plus long ?")), h("a.lien-suite", { href: "#/ctf" }, t("Tous les CTF"), icone("droite"))), h(".series", null, s.map(carteSerie)));
	}
	peindre();
	return { maj: peindre, touche: (e) => suivreFleches(e, [...scene.querySelectorAll(".jour-carte, .encore, .jour-rapide a, .serie-carte")]) };
}
