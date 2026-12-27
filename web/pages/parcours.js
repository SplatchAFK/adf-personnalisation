import { h, t, vider, icone, accord, calme } from "./outils.js";
import { etat, module, notion, notionsDe, installe, installes, progres, constellations, etoiles, adresseNotion, projets, ecarter, NIVEAUX } from "./donnees.js";
import { monde } from "./monde.js";
import { dechiffrer, rouleaux } from "./effets.js";
import { boutonLot, installerLot, enTravail, prenable } from "./installation.js";
import { series, partSerie, adresseSerie } from "./series.js";
import { mo } from "./disque.js";
import { adresseProjet } from "./projets.js";
import { croquis } from "./croquis.js";
import { but, dateDite, garderLaMain, mesButs, poserBut, retirerBut } from "./buts.js";
import { epreuves, adresseEpreuve, nomEpreuve, croquisEpreuve } from "./epreuves.js";

const VISIBLES = 5;

export function ouvrir(scene) {
	monde.poser("petit");
	let tout = false;
	const titre = h("h1"), somme = h("p.somme-parcours"), corps = h(".parcours-corps");
	scene.append(h(".parcours", null, h("header", null, titre, somme), corps));
	dechiffrer(titre, t("Mon parcours"));

	const prochaine = (id) => (etat.suite.id && etat.suite.id.startsWith(id + "/") && notion(etat.suite.id)) || notionsDe(id).find((n) => n.etat !== 2);

	function reprendre() {
		const n = notion(etat.suite.id), m = n && module(n.module);
		if (!n) return null;
		return h("section.plaque.reprendre", { "--c": m.couleur || "var(--accent)" }, croquis(m),
			h("div", null, h("small", null, n.etat === 1 ? t("Tu en étais là") : t("La prochaine étoile")), h("h2", null, n.titre), h("p", null, `${m.nom} · ${n.groupe}`),
				h(".gestes", null, h("a.touche.or.grande", { href: adresseNotion(n) }, n.etat === 1 ? t("Continuer") : t("Commencer"), icone("droite")), h("button.touche.fine", { type: "button", onclick: () => ecarter(n) }, icone("hasard"), t("Une autre notion")))));
	}

	function rang(m) {
		const p = progres(m.id).part, vise = etat.buts.findIndex((b) => b.id === m.id);
		if (vise >= 0) return vise - 100;
		return m.id === notion(etat.suite.id)?.module ? -1 : p > 0 && p < 1 ? 0 : p ? 2 : 1;
	}

	function sentier(m, i) {
		const vise = but(m.id), p = progres(m.id), n = prochaine(m.id), camps = constellations(m.id), porte = epreuves().find((e) => e.domaine === m.domaine && e.niveau === (m.niveau || 1)), total = camps.length + (porte ? 1 : 0);
		const haut = (k) => k % 2 ? 64 : 34, ici = n ? camps.findIndex((g) => g.notions.includes(n)) : -1;
		const trace = (fin) => { let d = `M0 ${haut(1)}`; for (let k = 0; k <= fin; k++) { const x = k * 100 + 50, avant = k ? x - 100 : 0, y = haut(k), y0 = haut(k ? k - 1 : 1); d += ` C${(avant + x) / 2} ${y0} ${(avant + x) / 2} ${y} ${x} ${y}`; } return d; };
		const boite = `0 0 ${total * 100} 100`, dessin = h("svg", { viewBox: boite, preserveAspectRatio: "none", "aria-hidden": "true" }, h("path", { d: trace(total - 1) }), p.faits ? h("path.parcouru", { d: trace(ici < 0 ? total - 1 : ici) }) : null);
		dessin.setAttribute("class", "trace");
		return h("article.sentier", { class: "sentier" + (p.part > 0 && p.part < 1 ? " en-route" : ""), "--c": m.couleur || "var(--accent)", "--i": i },
			h("a.tete-sentier", { href: "#/ciel/" + m.id, "aria-label": `${m.nom}, ${etoiles(p)}` }, croquis(m), h("div", null, h("b", null, m.nom), h("small", null, `${m.niveau ? t(NIVEAUX[m.niveau]) + " · " : ""}${etoiles(p)}`), vise ? h("span.ton-but", null, icone("drapeau"), vise.date ? t("Ton but, pour le {0}", dateDite(vise.date)) : t("Ton but")) : null)),
			h("button.rond.viser", { type: "button", "aria-pressed": !!vise, "aria-label": vise ? t("Ne plus viser {0}", m.nom) : t("Viser {0}", m.nom), "data-bulle": vise ? t("Retirer ce but") : t("En faire un but"), onclick: () => vise ? retirerBut(m.id) : poserBut(m.id) }, icone("drapeau")),
			h(".route", null, h("ol", { "--n": total }, dessin,
				camps.map((g, k) => { const faits = g.notions.filter((x) => x.etat === 2).length, fini = faits === g.notions.length; return h("li", null, h("a", { class: "camp" + (fini ? " fini" : "") + (k === ici ? " ici" : ""), href: k === ici ? adresseNotion(n) : `#/ciel/${m.id}/${k + 1}`, "--p": faits / g.notions.length, "--y": haut(k) + "%", title: g.nom, "aria-label": `${g.nom}, ${faits}/${g.notions.length}${k === ici ? ", " + t("tu es ici : {0}", n.titre) : ""}` }, h("i", null, fini ? icone("coche") : faits || ""), h("span", null, k === ici ? t("Tu es ici") : g.nom))); }),
				porte ? h("li", null, h("a", { class: `camp porte-epreuve n${porte.niveau}${porte.reussie ? " fini" : ""}`, href: adresseEpreuve(porte), "--y": haut(total - 1) + "%", "aria-label": t("Épreuve : {0}", nomEpreuve(porte)) }, h("i", null, icone(porte.reussie ? "coche" : "sablier")), h("span", null, t("Épreuve")))) : null)));
	}

	function montagne() {
		const l = epreuves(), haut = l.find((e) => e.id === "epreuve-sommet"), bons = l.filter((e) => e.reussie).length;
		if (!haut) return null;
		return h("section", null, h("header", null, h("h2", null, t("Prouver ce que je sais")), h("a", { href: "#/epreuves" }, t("Toutes les épreuves"), icone("droite"))),
			h(".relief-parcours", null,
				h(".etages-parcours", null, h("a", { class: "pic" + (haut.reussie ? " reussie" : ""), href: adresseEpreuve(haut), "aria-label": t("L'épreuve du sommet") }, croquis("sommet")),
					[4, 3, 2, 1].map((n, i) => h("div", { class: "n" + n, pose: { width: 46 + i * 18 + "%" } }, l.filter((e) => e.niveau === n).map((e) => h("a", { class: e.reussie ? "reussie" : null, href: adresseEpreuve(e), title: nomEpreuve(e), "aria-label": nomEpreuve(e) + (e.reussie ? ", " + t("réussie") : "") }, croquisEpreuve(e)))))),
				h(".legende-etages", null, h("p", null, bons ? accord(bons, "{0} épreuve réussie. Trois par niveau valident un étage.", "{0} épreuves réussies. Trois par niveau valident un étage.") : t("Chaque croquis est une épreuve. Trois épreuves réussies à un niveau valident un étage de la montagne.")),
					h("ul", null, [4, 3, 2, 1].map((n) => h("li", { class: "n" + n }, h("i"), t(NIVEAUX[n]), h("small", null, etat.etages[n - 1] >= etat.parEtage ? t("étage validé") : t("{0} sur {1}", etat.etages[n - 1], etat.parEtage))))),
					h("a.touche.or", { href: "#/epreuves" }, icone("sablier"), bons ? t("Passer la suivante") : t("Passer ma première épreuve")))));
	}

	const vignette = (m, adresse, dit, plus) => h("a", { href: adresse, "--c": m.couleur || "var(--accent)" }, croquis(m), h("div", null, h("b", null, m.nom), h("small", null, dit), plus));
	const fanions = (p) => p.total && p.total <= 24 ? h("span.fanions", { "aria-hidden": "true" }, Array.from({ length: p.total }, (_, i) => { const x = icone("drapeau"); if (i < p.faits) x.classList.add("pris"); return x; })) : null;

	function conseils() {
		const notes = etat.conseils.map(module).filter(Boolean), autres = etat.modules.filter((m) => m.genre === "cursus" && !notes.includes(m)).sort((a, b) => (a.niveau || 9) - (b.niveau || 9));
		return [...notes, ...autres].filter((m) => m.genre === "cursus" && !installe(m) && prenable(m)).slice(0, 3);
	}

	function carteConseil(m) {
		const b = h("button.voie.conseil", { type: "button", "--c": m.couleur || "var(--accent)", disabled: enTravail(), onclick: async () => {
			b.classList.add("travaille");
			if (await installerLot([m])) location.hash = "#/ciel/" + m.id;
		} }, h("header", null, croquis(m), h("div", null, h("h3", null, m.nom), h("small", null, [m.niveau ? t(NIVEAUX[m.niveau]) : "", mo(m.taille)].filter(Boolean).join(" · ")))), h("p", null, m.description), h("footer", null, h("span", null, t("Installer et commencer")), icone("plus")));
		return b;
	}

	function peindre() {
		const l = [...installes()].sort((a, b) => rang(a) - rang(b)), total = l.reduce((a, m) => a + progres(m.id).total, 0), faits = l.reduce((a, m) => a + progres(m.id).faits, 0), c = conseils();
		if (somme.dataset.vu !== `${faits}/${total}`) vider(somme, l.length ? [rouleaux(faits, { delai: 200 }), h("span", null, accord(total, "étoile allumée sur {0}", "étoiles allumées sur {0}"))] : null);
		somme.dataset.vu = `${faits}/${total}`;
		const suivis = projets().filter((m) => installe(m)), codes = series().filter((s) => s.installe);
		vider(corps,
			l.length ? reprendre() : h("section.plaque.vide-parcours", null, h("h2", null, t("Ton parcours commence ici")), h("p", null, t("Tu n'as encore aucun module à étudier. Choisis-en un juste en dessous : il s'installe tout de suite, et ses notions deviennent des étoiles à allumer.")), h("ol", null, [t("Tu installes un module, par exemple le shell."), t("Tu lis une notion, avec les meilleurs liens libres."), t("Tu allumes son étoile, et la suite s'éclaire.")].map((x) => h("li", null, x)))),
			l.length ? h("section", null, h("header", null, h("h2", null, t("Ma carte")), h("button.lien-suite", { type: "button", onclick: () => corps.querySelector(".mes-buts").scrollIntoView({ block: "center", behavior: calme() ? "auto" : "smooth" }) }, etat.buts.length ? t("Régler mes buts, mes dates et mon ordre") : t("Choisir mes buts et mes dates"), icone("bas"))), h(".sentiers", null, l.slice(0, tout ? l.length : VISIBLES).map(sentier)), l.length > VISIBLES ? h("button.touche.fine", { type: "button", onclick: () => { tout = !tout; peindre(); } }, icone(tout ? "haut" : "plus"), tout ? t("Montrer moins de chemins") : accord(l.length - VISIBLES, "Voir {0} autre chemin", "Voir {0} autres chemins")) : null) : null,
			l.length ? mesButs() : null,
			montagne(),
			codes.length ? h("section", null, h("header", null, h("h2", null, t("Mes CTF")), h("a", { href: "#/ctf" }, t("Tous les CTF"), icone("droite"))), h(".vignettes", null, codes.map((s) => { const p = partSerie(s); return vignette(s, adresseSerie(s), etoiles(p), fanions(p)); }))) : null,
			suivis.length ? h("section", null, h("header", null, h("h2", null, t("Mes projets")), h("a", { href: "#/testeur" }, t("Le Testeur"), icone("droite"))), h(".vignettes", null, suivis.map((m) => vignette(m, adresseProjet(m), m.suivi === 2 ? t("validé") : m.suivi === 1 ? t("en cours") : t("pas commencé"))))) : null,
			c.length ? h("section", null, h("header", null, h("h2", null, l.length ? t("Pour continuer") : t("Trois modules pour commencer")), boutonLot(etat.modules.filter((m) => m.genre === "cursus"), t("Installer tous les modules prêts"))), h(".voies", null, c.map(carteConseil))) : null,
			h("a.touche.fine", { href: "#/librairie" }, icone("livres"), t("Voir toute la librairie")));
	}
	peindre();
	corps.querySelectorAll(".camp.ici").forEach((c) => { const r = c.closest(".route"), x = c.parentElement.offsetLeft; if (x > r.clientWidth * .7) r.scrollLeft = x - r.clientWidth / 2; });
	return {
		maj: () => garderLaMain(corps, peindre),
		touche(e) {
			const sens = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], l = [...corps.querySelectorAll("a, button:not([disabled])")], i = l.indexOf(document.activeElement);
			if (!sens || !l.length) return false;
			l[Math.min(l.length - 1, Math.max(0, i + sens))].focus();
			return true;
		}
	};
}
