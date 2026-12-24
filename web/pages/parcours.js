import { h, t, vider, icone, accord, graine } from "./outils.js";
import { etat, module, notion, notionsDe, installe, installes, progres, constellations, etoiles, adresseNotion, projets, ecarter, NIVEAUX } from "./donnees.js";
import { monde } from "./monde.js";
import { dechiffrer, relief, rouleaux } from "./effets.js";
import { boutonLot, installerLot, enTravail, prenable } from "./installation.js";
import { series, partSerie, adresseSerie } from "./series.js";
import { mo } from "./disque.js";
import { adresseProjet } from "./projets.js";

export function ouvrir(scene) {
	monde.poser("petit");
	const titre = h("h1"), somme = h("p.somme-parcours"), corps = h(".parcours-corps");
	scene.append(h(".parcours", null, h("header", null, titre, somme), corps));
	dechiffrer(titre, t("Mon parcours"));

	const prochaine = (id) => (etat.suite.id && etat.suite.id.startsWith(id + "/") && notion(etat.suite.id)) || notionsDe(id).find((n) => n.etat !== 2);

	function reprendre() {
		const n = notion(etat.suite.id), m = n && module(n.module);
		if (!n) return null;
		return relief(h("section.plaque.reprendre", { "--c": m.couleur || "var(--accent)" },
			h("div", null, h("small", null, n.etat === 1 ? t("Tu en étais là") : t("La prochaine étoile")), h("h2", null, n.titre), h("p", null, `${m.nom} · ${n.groupe}`)),
			h("a.touche.or.grande", { href: adresseNotion(n) }, n.etat === 1 ? t("Continuer") : t("Commencer"), icone("droite")), h("button.touche.fine", { type: "button", onclick: () => ecarter(n) }, icone("hasard"), t("Une autre notion"))), 4);
	}

	function rang(m) {
		const p = progres(m.id).part;
		return p > 0 && p < 1 ? 0 : p ? 2 : 1;
	}

	function carteModule(m, i) {
		const p = progres(m.id), n = prochaine(m.id);
		return h("a.voie", { href: "#/ciel/" + m.id, "--c": m.couleur || "var(--accent)", "--i": i, "aria-label": `${m.nom}, ${etoiles(p)}` },
			h("header", null, h("i.astre-voie", { "data-relief": graine(m.id) % 3 }), h("div", null, h("h3", null, m.nom), h("small", null, etoiles(p))), h("b", null, Math.round(p.part * 100) + " %")),
			h("span.jauge", null, h("i", { pose: { transform: `scaleX(${p.part})` } })),
			h("ul.constellations-voie", null, constellations(m.id).slice(0, 8).map((g) => h("li", null, h("span", null, g.nom), h("span.grains", { "aria-hidden": "true" }, g.notions.map((x) => h("i", { class: "e" + x.etat })))))),
			h("footer", null, h("span", null, n ? t("Ensuite : {0}", n.titre) : t("Tout est allumé. Bravo.")), icone("droite")));
	}

	function conseils() {
		const notes = etat.conseils.map(module).filter(Boolean), autres = etat.modules.filter((m) => m.genre === "cursus" && !notes.includes(m)).sort((a, b) => (a.niveau || 9) - (b.niveau || 9));
		return [...notes, ...autres].filter((m) => m.genre === "cursus" && !installe(m) && prenable(m)).slice(0, 3);
	}

	function carteConseil(m) {
		const b = h("button.voie.conseil", { type: "button", "--c": m.couleur || "var(--accent)", disabled: enTravail(), onclick: async () => {
			b.classList.add("travaille");
			if (await installerLot([m])) location.hash = "#/ciel/" + m.id;
		} }, h("header", null, h("i.astre-voie", { "data-relief": graine(m.id) % 3 }), h("div", null, h("h3", null, m.nom), h("small", null, [m.niveau ? t(NIVEAUX[m.niveau]) : "", mo(m.taille)].filter(Boolean).join(" · ")))), h("p", null, m.description), h("footer", null, h("span", null, t("Installer et commencer")), icone("plus")));
		return b;
	}

	function peindre() {
		const l = [...installes()].sort((a, b) => rang(a) - rang(b)), total = l.reduce((a, m) => a + progres(m.id).total, 0), faits = l.reduce((a, m) => a + progres(m.id).faits, 0), c = conseils();
		if (somme.dataset.vu !== `${faits}/${total}`) vider(somme, l.length ? [rouleaux(faits, { delai: 200 }), h("span", null, accord(total, "étoile allumée sur {0}", "étoiles allumées sur {0}"))] : null);
		somme.dataset.vu = `${faits}/${total}`;
		const suivis = projets().filter((m) => installe(m)), codes = series().filter((s) => s.installe);
		vider(corps,
			l.length ? reprendre() : h("section.plaque.vide-parcours", null, h("h2", null, t("Ton parcours commence ici")), h("p", null, t("Tu n'as encore aucun module à étudier. Choisis-en un juste en dessous : il s'installe tout de suite, et ses notions deviennent des étoiles à allumer.")), h("ol", null, [t("Tu installes un module, par exemple le shell."), t("Tu lis une notion, avec les meilleurs liens libres."), t("Tu allumes son étoile, et la suite s'éclaire.")].map((x) => h("li", null, x)))),
			l.length ? h("section", null, h("header", null, h("h2", null, t("Mes modules"))), h(".voies", null, l.map(carteModule))) : null,
			codes.length ? h("section", null, h("header", null, h("h2", null, t("Mes CTF")), h("a", { href: "#/ctf" }, t("Tous les CTF"), icone("droite"))), h("ul.lignes-parcours", null, codes.map((s) => { const p = partSerie(s); return h("li", null, h("a", { href: adresseSerie(s) }, icone("drapeau"), s.nom), h("span.jauge", { "--c": s.couleur || "var(--accent)" }, h("i", { pose: { transform: `scaleX(${p.part})` } })), h("small", null, etoiles(p))); }))) : null,
			suivis.length ? h("section", null, h("header", null, h("h2", null, t("Mes projets")), h("a", { href: "#/testeur" }, t("Le Testeur"), icone("droite"))), h("ul.lignes-parcours", null, suivis.map((m) => h("li", null, h("a", { href: adresseProjet(m) }, icone("marteau"), m.nom), h("span.jauge", { "--c": m.couleur || "var(--accent)" }, h("i", { pose: { transform: `scaleX(${m.suivi / 2})` } })), h("small", null, m.suivi === 2 ? t("validé") : m.suivi === 1 ? t("en cours") : t("pas commencé")))))) : null,
			c.length ? h("section", null, h("header", null, h("h2", null, l.length ? t("Pour continuer") : t("Trois modules pour commencer")), boutonLot(etat.modules.filter((m) => m.genre === "cursus"), t("Installer tous les modules prêts"))), h(".voies", null, c.map(carteConseil))) : null,
			h("a.touche.fine", { href: "#/librairie" }, icone("livres"), t("Voir toute la librairie")));
	}
	peindre();
	return {
		maj: peindre,
		touche(e) {
			const sens = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], l = [...corps.querySelectorAll("a, button:not([disabled])")], i = l.indexOf(document.activeElement);
			if (!sens || !l.length) return false;
			l[Math.min(l.length - 1, Math.max(0, i + sens))].focus();
			return true;
		}
	};
}
