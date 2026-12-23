import { h, t, icone, vider, accord, langueDite } from "./outils.js";
import { etat, agir } from "./donnees.js";
import { monde } from "./monde.js";
import { relief } from "./effets.js";
import { machine } from "./machine.js";

export const DESSINS_JOUR = { programme: "plume", bug: "insecte", drapeau: "drapeau" };
export const adresseJour = (d) => "#/jour/" + d.id;
export const joursDe = (age) => etat.jours.filter((d) => d.age === age).sort((a, b) => ["programme", "bug", "drapeau"].indexOf(a.genre) - ["programme", "bug", "drapeau"].indexOf(b.genre));
const dire = (age) => { const d = new Date(); d.setDate(d.getDate() - age); return d.toLocaleDateString(langueDite(), { weekday: "long", day: "numeric", month: "long" }); };

export function carteJour(d, i) {
	const carte = h("a.jour-carte", { href: adresseJour(d), class: "jour-carte de-" + d.genre + (d.etat === 2 ? " reussi" : ""), "--i": i },
		h("header", null, h("i.medaillon", null, icone(d.etat === 2 ? "coche" : DESSINS_JOUR[d.genre])), h("small", null, d.nom), h("span.crans", { role: "img", "aria-label": t("Difficulté {0} sur 4", d.niveau) }, [1, 2, 3, 4].map((k) => h("i", { class: k <= d.niveau ? "plein" : null })))),
		h("h3", null, d.titre), h("p", null, d.raison),
		h("footer", null, h("span", null, d.etat === 2 ? t("réussi") : d.essais ? accord(d.essais, "{0} essai", "{0} essais") : d.etat ? t("en cours") : t("à faire")), icone("droite")));
	return relief(carte, 6);
}

export function ouvrir(scene) {
	monde.poser(document.documentElement.dataset.nuit === "non" ? "petit" : "ombre");
	const cartes = h(".jour-cartes"), date = h("p.jour-date"), serie = h("p.repare"), frise = h("ol.frise", { "aria-label": t("Les quatorze derniers jours") });
	const toile = h("canvas.machine", { "aria-hidden": "true" }), compte = h("p.repare"), pieces = h("ul.pieces-courtes");
	const ctf = h("a.plaque.ctf", { href: "#/ctf" }, toile, h("div", null, h("small", null, "CTF"), h("h3", null, t("La machine en panne")), h("p", null, t("Trouve des drapeaux cachés. Chaque drapeau répare un bout de la machine.")), pieces, h("footer", null, compte, h("span.touche.or", null, t("Entrer"), icone("droite")))));
	scene.append(h(".hub", null,
		h("header", null, h("h1", null, t("Défis")), serie),
		h("section", null, h("header", null, h("h2", null, t("Les défis du jour")), date, frise), cartes),
		h("section", null, h("header", null, h("h2", null, t("Les drapeaux"))), ctf)));
	const partDe = (p) => { const l = etat.defis.filter((d) => d.piece === p); return { faits: l.filter((d) => d.etat === 2).length, total: l.length }; };
	const dessin = machine(toile, () => ({ parts: [1, 2, 3, 4, 5].map((p) => { const q = partDe(p); return q.total ? q.faits / q.total : 0; }), choisie: -1, p: etat.palette[0] }));

	function peindre() {
		const l = joursDe(0);
		date.textContent = dire(0);
		vider(serie, h("span", null, etat.serieJours), h("span", null, accord(etat.serieJours, "jour de suite", "jours de suite")));
		vider(frise, Array.from({ length: 14 }, (_, k) => { const j = joursDe(13 - k); return h("li", { "aria-label": `${dire(13 - k)} : ${j.filter((d) => d.etat === 2).length}/3` }, [0, 1, 2].map((i) => h("i", { class: j[i] ? j[i].etat === 2 ? "fait" : "prevu" : null }))); }));
		vider(cartes, l.length ? l.map(carteJour) : h(".plaque.eteint", null, h("p", null, t("Les défis du jour sont éteints.")), h("button.touche.or", { type: "button", onclick: () => agir("reglage", { cle: "jour", valeur: "oui" }) }, t("Allumer"))));
		const faits = etat.defis.filter((d) => d.etat === 2).length;
		vider(compte, h("span", null, faits), h("span", null, t("sur {0} réparés", etat.defis.length)));
		vider(pieces, etat.pieces.map((nom, i) => { const p = partDe(i + 1); return h("li", { class: p.total && p.faits === p.total ? "reparee" : null }, h("span", null, nom), h("span.jauge", null, h("i", { pose: { transform: `scaleX(${p.total ? p.faits / p.total : 0})` } })), h("small", null, `${p.faits}/${p.total}`)); }));
	}
	peindre();
	return {
		maj() { peindre(); dessin.redessiner(); },
		fermer() { dessin.arreter(); },
		touche(e) {
			const l = [...cartes.querySelectorAll("a"), ctf], i = l.indexOf(document.activeElement), sens = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
			if (!sens) return false;
			l[Math.min(l.length - 1, Math.max(0, i + sens))]?.focus();
			return true;
		}
	};
}

