import { h, t, icone, vider, accord, langueDite, garde, graine } from "./outils.js";
import { etat, agir, api, relire, adresseNotion } from "./donnees.js";
import { monde } from "./monde.js";
import { relief, eclat } from "./effets.js";
import { depeche } from "./panneaux.js";
import { DOSAGE } from "./dosage.js";
import { reglages } from "./reglages.js";
import { series, partSerie, adresseSerie } from "./series.js";
import { chrono } from "./epreuves.js";
import { carteSerie, suivreFleches } from "./ctf.js";
import { ligneQuestion } from "./question.js";

export const DESSINS_JOUR = { programme: "plume", bug: "insecte", drapeau: "drapeau" };
export const adresseJour = (d) => "#/jour/" + d.id;
const SORTES = ["programme", "bug", "drapeau"];
export const joursDe = (age) => etat.jours.filter((d) => d.age === age).sort((a, b) => SORTES.indexOf(a.genre) - SORTES.indexOf(b.genre) || a.id.localeCompare(b.id));
const dire = (age) => { const d = new Date(); d.setDate(d.getDate() - age); return d.toLocaleDateString(langueDite(), { weekday: "long", day: "numeric", month: "long" }); };
const etatDit = (d) => d.etat === 2 ? d.temps ? t("réussi en {0}", chrono(d.temps)) : t("réussi") : d.reste ? t("contre la montre") : d.essais ? accord(d.essais, "{0} essai", "{0} essais") : d.etat ? t("en cours") : t("à faire");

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
	const cartes = h(".jour-cartes"), date = h("p.jour-date"), serie = h("p.repare"), frise = h("ol.frise", { "aria-label": t("Les quatorze derniers jours") }), doses = h(".dosage", { role: "group", "aria-label": t("Régler mes défis") }), coffre = h("section.plaque.coffre", { "aria-live": "polite" });
	const restes = h("section"), codes = h("section"), jour = new Date().toDateString();
	const reglage = h("section.plaque.regler", null, h("h2", null, icone("roue"), t("Régler mes défis")), doses, h("button.touche.fine", { type: "button", onclick: () => reglages("defis") }, t("Tous les réglages")));
	const bande = h("section.plaque.question-bande");
	let trophees = [];
	scene.append(h(".hub", null,
		h("header", null, h("h1", null, t("Les défis du jour")), serie),
		h("section", null, h("header", null, date, frise), reglage, cartes), bande, coffre, restes, codes));

	function surprise() {
		const n = graine(jour), proche = trophees.filter((x) => !x.gagne && x.total && x.fait).sort((a, b) => b.fait / b.total - a.fait / a.total)[0];
		const neuves = etat.notions.filter((x) => x.etat === 0), codes = series().filter((s) => s.etat !== "bientot" && partSerie(s).part < 1), choses = [];
		if (proche) choses.push([t("Un trophée tout proche"), t("« {0} » : tu en es à {1} sur {2}.", proche.nom, proche.fait, proche.total), "#/trophees", t("Le voir")]);
		if (neuves.length) { const x = neuves[n % neuves.length]; choses.push([t("Une notion que tu n'as jamais ouverte"), x.titre, adresseNotion(x), t("L'ouvrir")]); }
		if (codes.length) { const s = codes[n % codes.length]; choses.push([t("Une piste de CTF"), s.nom + ". " + s.description, adresseSerie(s), t("Y aller")]); }
		return choses.length ? choses[n % choses.length] : [t("Rien que du calme"), t("Tu as tout vu. Profite de ta journée."), "#/", t("Retour à la planète")];
	}

	function peindreCoffre(l) {
		const faits = l.filter((d) => d.etat === 2).length, plein = l.length > 0 && faits === l.length, ouvert = plein && garde.lire("coffre") === jour;
		coffre.hidden = !l.length;
		coffre.className = "plaque coffre" + (plein ? " plein" : "") + (ouvert ? " ouvert" : "");
		const dessin = h("svg", { viewBox: "0 0 16 12", "shape-rendering": "crispEdges", "aria-hidden": "true" },
			h("path", { class: "lueur", fill: "#ffe278", d: "M3 3h10v2h-10zM5 1h1v2h-1zM8 0h1v3h-1zM11 1h1v2h-1z" }),
			h("path", { fill: "currentColor", d: "M1 5h14v6h-14z" }), h("path", { fill: "var(--or)", d: "M1 5h14v1h-14zM1 5h1v6h-1zM14 5h1v6h-1zM7 5h2v3h-2z" }),
			h("g", { class: "couvercle" }, h("path", { fill: "currentColor", d: "M1 2h14v3h-14z" }), h("path", { fill: "var(--or)", d: "M1 1h14v1h-14zM1 1h1v4h-1zM14 1h1v4h-1z" })));
		if (ouvert) {
			const [titre, texte, adresse, mot] = surprise();
			vider(coffre, dessin, h("h2", null, titre), h("p", null, texte, h("small", null, t("Demain, d'autres défis t'attendent."))), h("a.touche.or", { href: adresse }, mot, icone("droite")));
			return;
		}
		vider(coffre, dessin, h("h2", null, plein ? t("Tout est fait pour aujourd'hui.") : t("Le coffre du jour")),
			h("p", null, plein ? t("Le coffre du jour est à toi.") : accord(l.length - faits, "Encore {0} défi, et il s'ouvre.", "Encore {0} défis, et il s'ouvre.")),
			plein ? h("button.touche.or", { type: "button", onclick: () => { garde.ecrire("coffre", jour); eclat(coffre, "#f5b84b", 40); peindreCoffre(l); coffre.querySelector(".touche")?.focus({ preventScroll: true }); } }, t("Ouvrir le coffre")) : null);
	}

	function peindre() {
		const l = joursDe(0), ici = document.activeElement?.dataset?.dose;
		date.textContent = dire(0);
		vider(serie, h("span", null, etat.serieJours), h("span", null, accord(etat.serieJours, "jour de suite", "jours de suite")), etat.serieJours > 1 ? h("small.serie-aide", null, t("Un jour de repos par semaine ne casse pas ta série.")) : null);
		vider(frise, Array.from({ length: 14 }, (_, k) => { const j = joursDe(13 - k).slice(0, 6); return h("li", { "aria-label": `${dire(13 - k)} : ${j.filter((d) => d.etat === 2).length}/${j.length}`, "data-bulle": dire(13 - k) }, Array.from({ length: Math.max(3, j.length) }, (_x, i) => h("i", { class: j[i] ? j[i].etat === 2 ? "fait" : "prevu" : null }))); }));
		vider(doses, etat.reglages.jour ? null : [DOSAGE().map(([cle, nom, , valeurs, noms]) => { const i = etat.reglages[cle] || 0; return h("button", { type: "button", "data-dose": cle, "aria-label": `${nom} : ${noms[i]}`, onclick: () => agir("reglage", { cle, valeur: valeurs[(i + 1) % valeurs.length] }) }, h("small", null, nom), h("b", null, noms[i]), icone("hasard")); })]);
		reglage.hidden = !!etat.reglages.jour;
		vider(bande, ligneQuestion());
		peindreCoffre(l);
		if (ici) doses.querySelector(`[data-dose="${ici}"]`)?.focus({ preventScroll: true });
		vider(cartes, l.length ? l.map(carteJour) : h(".plaque.eteint", null, h("p", null, t("Les défis du jour sont éteints.")), h("button.touche.or", { type: "button", onclick: () => agir("reglage", { cle: "jour", valeur: "oui" }) }, t("Allumer"))));
		const vieux = etat.jours.filter((d) => d.age > 0 && d.etat !== 2 && (d.essais || d.etat)).slice(0, 6);
		restes.hidden = !vieux.length;
		vider(restes, h("header", null, h("h2", null, t("Pas finis, les jours d'avant"))), h("ul.jour-rapide", null, vieux.map((d) => h("li", null, h("a", { href: adresseJour(d) }, icone(DESSINS_JOUR[d.genre]), h("span", null, h("b", null, d.titre), h("small", null, `${d.nom} · ${dire(d.age)}`)), h("small", null, etatDit(d)))))));
		const s = series().filter((x) => x.etat !== "bientot" && partSerie(x).part < 1).sort((a, b) => b.installe - a.installe || partSerie(b).part - partSerie(a).part || a.niveau - b.niveau).slice(0, 3);
		vider(codes, h("header", null, h("h2", null, t("Envie de plus long ?")), h("a.lien-suite", { href: "#/ctf" }, t("Tous les CTF"), icone("droite"))), h(".series", null, s.map(carteSerie)));
	}
	peindre();
	api("trophees").then((r) => { if (r.trophees) trophees = r.trophees; });
	return { maj: peindre, touche: (e) => suivreFleches(e, [...scene.querySelectorAll(".jour-carte, .encore, .jour-rapide a, .serie-carte")]) };
}
