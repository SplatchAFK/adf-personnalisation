import { h, t, vider, duree, borne, accord, garde, icone, langueDite } from "/outils.js";
import { etat, module, notion, installe, adresseNotion, projets } from "/donnees.js";
import { series, partSerie, adresseSerie, embleme, crans } from "/series.js";
import { rouleaux } from "/effets.js";

const JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const PERIODES = [["2 semaines", 14, 1], ["3 mois", 13, 7], ["1 an", 12, 30]];
const ONGLETS = [["resume", "planete", "Vue d'ensemble"], ["rythme", "courbe", "Rythme"], ["modules", "etoile", "Modules"], ["defis", "drapeau", "Défis et CTF"], ["liens", "livres", "Liens"], ["paliers", "trophee", "Paliers"], ["journal", "plume", "Journal"]];
const NIVEAUX = ["Facile", "Moyen", "Difficile", "Hardcore"];
const somme = (l) => l.reduce((a, b) => a + b, 0);
const fin = (l, n, avant = 0) => somme(l.slice(Math.max(0, l.length - n - avant), l.length - avant));
let periode = 1, mesure = 0, tableaux = false;

export function graphes(s, bulle, repeindre) {
	const onglet = ONGLETS.some(([o]) => o === garde.lire("stats-onglet")) ? garde.lire("stats-onglet") : "resume";
	const jour = (retour) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - retour); return d; };
	const dire = (d, long) => d.toLocaleDateString(langueDite(), long ? { weekday: "long", day: "numeric", month: "long" } : { day: "numeric", month: "short" });
	const date = (retour) => dire(jour(retour));
	const MESURES = [[t("Temps"), s.minutes, duree], [t("Étoiles"), s.vues, (n) => accord(n, "{0} étoile", "{0} étoiles")], [t("Défis"), s.defis, (n) => accord(n, "{0} défi", "{0} défis")], [t("Liens"), s.liens, (n) => accord(n, "{0} lien", "{0} liens")]];
	const valeurJour = (i) => s.vues[i] + s.liens[i] + s.defis[i] * 3 + s.minutes[i] / 15;

	const cacher = () => bulle.classList.remove("vue");
	function montrer(e, texte) {
		const r = e.getBoundingClientRect();
		vider(bulle, h("b", null, texte[0]), h("span", null, texte[1]));
		bulle.classList.add("vue");
		bulle.style.left = borne(r.left + r.width / 2, 110, innerWidth - 110) + "px";
		bulle.style.top = r.top - 8 + "px";
	}
	function pointer(e, texte) {
		e.addEventListener("pointerenter", () => montrer(e, texte));
		e.addEventListener("focus", () => montrer(e, texte));
		e.addEventListener("pointerleave", cacher);
		e.addEventListener("blur", cacher);
		return e;
	}

	const tableau = (titre, colonnes, lignes) => h("table", null, h("caption.pour-lecteur", null, titre), h("thead", null, h("tr", null, colonnes.map((c) => h("th", { scope: "col" }, c)))), h("tbody", null, lignes.map((l) => h("tr", null, l.map((c, i) => i ? h("td", null, c) : h("th", { scope: "row" }, c))))));
	const bloc = (titre, contenu, classe, outils) => h("section.plaque." + classe, null, h("header", null, h("h2", null, titre), outils || null), contenu);
	const choix = (nom, liste, ici, quand) => h(".choix", { role: "group", "aria-label": nom }, liste.map((x, i) => h("button", { type: "button", "aria-pressed": i === ici, onclick: () => { quand(i); repeindre(); } }, x)));
	const rangee = (nom, part, droite, bulleTexte, options = {}) => {
		const e = h("li", null, options.lien ? h("a", { href: options.lien }, nom) : h("span", null, nom), h("span.jauge", { "--c": options.couleur || "var(--accent)" }, h("i", { pose: { transform: `scaleX(${borne(part, 0, 1)})` } })), h("small", null, droite));
		return bulleTexte ? pointer(e, bulleTexte) : e;
	};
	const rien = (texte) => h("p.rien", null, texte);

	function barres(titre, valeurs, noms, lire, { chaque = 1, unite } = {}) {
		if (tableaux) return tableau(titre, ["", unite], valeurs.map((v, i) => [noms[i], lire(v)]));
		const max = Math.max(1, ...valeurs), fort = valeurs.indexOf(Math.max(...valeurs));
		return h(".barres", { role: "img", "aria-label": `${titre} : ${valeurs.map((v, i) => `${noms[i]} ${lire(v)}`).join(", ")}` },
			valeurs.map((v, i) => pointer(h(".colonne", { "--i": i }, h("span.valeur", null, v && i === fort ? lire(v) : ""), h("i", { "--v": v / max, class: v ? null : "zero" }), h("small", null, i % chaque ? "" : noms[i].slice(0, 12))), [noms[i], lire(v)])));
	}

	function etincelle(valeurs) {
		const max = Math.max(1, ...valeurs);
		return h("span.etincelle", { "aria-hidden": "true" }, valeurs.map((v) => h("i", { "--v": v / max, class: v ? null : "zero" })));
	}

	function tuiles() {
		const neuves = fin(s.vues, 7), drapeaux = etat.defis.filter((d) => d.etat === 2).length, faitsJour = somme(s.sortes.map((x) => x.faits)), finis = projets().filter((p) => p.suivi === 2).length;
		const cumul = s.paliers.map((p) => p.valeur), semaine = (n, un, des) => n ? accord(n, un, des) : t("rien cette semaine");
		const l = [
			[s.total, s.total > 1 ? t("étoiles allumées") : t("étoile allumée"), semaine(neuves, "+{0} cette semaine", "+{0} cette semaine"), s.vues],
			[Math.round(somme(s.minutes) / 60), t("heures passées"), t("{0} cette semaine", duree(fin(s.minutes, 7))), s.minutes],
			[s.serie, s.serie > 1 ? t("jours de suite") : t("jour de suite"), accord(s.record, "record : {0} jour", "record : {0} jours"), Array.from(s.vues, (_, i) => valeurJour(i) ? 1 : 0)],
			[drapeaux, drapeaux > 1 ? t("drapeaux trouvés") : t("drapeau trouvé"), t("sur {0}", etat.defis.length), null],
			[faitsJour, faitsJour > 1 ? t("défis du jour réussis") : t("défi du jour réussi"), t("sur {0} proposés", somme(s.sortes.map((x) => x.vus))), null],
			[Math.max(cumul[5] || 0, finis), (cumul[5] || 0) > 1 ? t("projets réussis") : t("projet réussi"), t("sur {0}", projets().length), null],
			[s.ouverts, s.ouverts > 1 ? t("liens ouverts") : t("lien ouvert"), semaine(fin(s.liens, 7), "+{0} cette semaine", "+{0} cette semaine"), s.liens],
			[s.actifs, s.actifs > 1 ? t("jours actifs") : t("jour actif"), t("depuis un an"), null]
		];
		return h("ul.tuiles", null, l.map(([n, nom, sous, suite], i) => h("li.plaque", null, rouleaux(n, { delai: 120 + i * 90 }), h("span", null, nom), h("small", null, sous), suite ? etincelle(suite.slice(-14)) : null)));
	}

	function objectif() {
		const fait = fin(s.minutes, s.semaineDuJour + 1), part = s.objectif ? borne(fait / s.objectif, 0, 1) : 0, jours = JOURS.map((_, i) => i > s.semaineDuJour ? null : s.minutes[s.jours - 1 - s.semaineDuJour + i]), max = Math.max(15, ...jours.map((v) => v || 0));
		return h(".objectif", null,
			h(".anneau", { role: "img", "aria-label": t("{0} sur {1}", duree(fait), duree(s.objectif)) }, Array.from({ length: 24 }, (_, i) => h("i", { "--a": i * 15 + "deg", class: i < Math.round(part * 24) || (fait && !i) ? "plein" : null })), h("b", null, Math.round(part * 100) + " %"), h("small", null, t("de ton but"))),
			h("div", null, h("p.grand", null, duree(fait)), h("p", null, part >= 1 ? t("But atteint : tu visais {0} par semaine.", duree(s.objectif)) : t("Encore {0} pour ton but de la semaine.", duree(s.objectif - fait))),
				h(".semaine", null, jours.map((v, i) => pointer(h("span", { class: v === null ? "futur" : i === s.semaineDuJour ? "auj" : null }, h("i", { "--v": (v || 0) / max }), h("small", null, t(JOURS[i]).slice(0, 1).toUpperCase())), [t(JOURS[i]), v === null ? t("à venir") : duree(v)])))));
	}

	function comparer() {
		return h("ul.compare", null, MESURES.map(([nom, l, lire]) => {
			const ici = fin(l, 7), avant = fin(l, 7, 7), max = Math.max(1, ici, avant), d = ici - avant;
			return h("li", null, h("span", null, nom), h(".paire", null, h("i", { "--v": ici / max }), h("i.avant", { "--v": avant / max })), h("b", null, lire(ici)), h("small", { class: d > 0 ? "monte" : null }, d > 0 ? t("{0} de plus", lire(d)) : d ? t("{0} de moins", lire(-d)) : t("pareil")));
		}), h("li.legende-paire", { "aria-hidden": "true" }, h("i"), t("7 derniers jours"), h("i.avant"), t("les 7 d'avant")));
	}

	function calendrier() {
		const semaines = innerWidth > 820 ? 53 : 27, premier = s.jours - (semaines - 1) * 7 - s.semaineDuJour - 1;
		const haut = Math.max(1, ...Array.from({ length: s.jours }, (_, k) => valeurJour(k))), cases = [], mois = [];
		let vu = -1;
		for (let k = 0; k < semaines * 7; k++) {
			const i = premier + k, d = jour(s.jours - 1 - i);
			if (!(k % 7) && d.getMonth() !== vu) { if (vu >= 0 || d.getDate() < 15) mois.push([k / 7, d.toLocaleDateString(langueDite(), { month: "short" })]); vu = d.getMonth(); }
			if (i >= s.jours) { cases.push(h("i.futur")); continue; }
			const v = valeurJour(i), n = v ? borne(Math.ceil(v / haut * 4), 1, 4) : 0;
			cases.push(pointer(h("i", { class: "n" + n + (i === s.jours - 1 ? " auj" : ""), "--i": Math.floor(k / 7) }), [dire(d, true), v ? [accord(s.vues[i], "{0} étoile", "{0} étoiles"), accord(s.defis[i], "{0} défi", "{0} défis"), accord(s.liens[i], "{0} lien", "{0} liens"), duree(s.minutes[i])].join(" · ") : t("rien ce jour-là")]));
		}
		return h(".calendrier", null, h(".mois", { "aria-hidden": "true" }, mois.map(([k, nom]) => h("span", { pose: { left: k / semaines * 100 + "%" } }, nom))), h(".cases-calendrier", { role: "img", "aria-label": accord(s.actifs, "{0} jour actif", "{0} jours actifs") }, cases), h("p.legende", null, t("moins"), [0, 1, 2, 3, 4].map((n) => h("i", { class: "n" + n })), t("plus")));
	}

	function records() {
		const meilleur = (l) => { const v = Math.max(...l), i = l.lastIndexOf(v); return [v, i]; };
		const [e, je] = meilleur(s.vues), [m, jm] = meilleur(s.minutes), glisse = s.minutes.map((_, i) => i < 6 ? 0 : somme(s.minutes.slice(i - 6, i + 1))), [sem, js] = meilleur(glisse), moyenne = s.actifs ? somme(s.minutes) / s.actifs : 0;
		const l = [[t("Le plus d'étoiles en un jour"), e ? accord(e, "{0} étoile", "{0} étoiles") : t("pas encore"), e ? date(s.jours - 1 - je) : ""], [t("Ta plus longue journée"), m ? duree(m) : t("pas encore"), m ? date(s.jours - 1 - jm) : ""], [t("Ta meilleure semaine"), sem ? duree(sem) : t("pas encore"), sem ? t("jusqu'au {0}", date(s.jours - 1 - js)) : ""], [t("Ta plus longue série"), accord(s.record, "{0} jour", "{0} jours"), ""], [t("Un jour où tu viens"), duree(moyenne), t("en moyenne")]];
		return h("dl.records-faits", null, l.map(([nom, v, quand]) => h("div", null, h("dt", null, nom), h("dd", null, h("b", null, v), quand ? h("small", null, quand) : null))));
	}

	function apprendre() {
		const total = somme(s.heures), phrases = [];
		const creneaux = [[t("la nuit"), 0, 6], [t("le matin"), 6, 12], [t("l'après-midi"), 12, 18], [t("le soir"), 18, 24]].map(([nom, a, b]) => [nom, somme(s.heures.slice(a, b))]).sort((a, b) => b[1] - a[1]);
		if (total) phrases.push([icone("planete"), t("Tu avances surtout {0} : {1} % de ton temps.", creneaux[0][0], Math.round(creneaux[0][1] / total * 100))]);
		const jf = s.semaine.indexOf(Math.max(...s.semaine));
		if (somme(s.semaine)) phrases.push([icone("courbe"), t("Ton jour le plus fort est le {0}.", t(JOURS[jf]))]);
		const vif = s.modules.slice().sort((a, b) => b.recentes - a.recentes)[0];
		if (vif && vif.recentes) phrases.push([icone("etoile"), t("En ce moment, tu avances le plus vite dans {0}.", module(vif.id)?.nom || vif.id)]);
		const pres = s.modules.filter((m) => m.vues && m.vues < m.total).sort((a, b) => (a.total - a.vues) - (b.total - b.vues))[0];
		if (pres) phrases.push([icone("trophee"), t("Le module le plus proche de la fin : {0}, à {1} sur {2}.", module(pres.id)?.nom || pres.id, pres.vues, pres.total)]);
		return phrases.length ? h("ul.phrases", null, phrases.map(([i, p]) => h("li", null, i, h("span", null, p)))) : rien(t("Allume ta première étoile, et cette page se remplira."));
	}

	function courbe() {
		const n = 90, avant = s.total - somme(s.vues.slice(-n));
		let c = Math.max(0, avant);
		const pts = s.vues.slice(-n).map((v) => c += v);
		if (tableaux) return tableau(t("Étoiles allumées en tout"), ["", t("étoiles")], pts.filter((_, i) => i % 7 === 5 || i === n - 1).map((v, i, l) => [i === l.length - 1 ? t("aujourd'hui") : date(n - 1 - (i * 7 + 5)), v]));
		const L = 600, H = 150, max = Math.max(4, ...pts), x = (i) => i / (n - 1) * L, y = (v) => H - v / max * (H - 14);
		const trace = pts.map((v, i) => `${i ? "H" + x(i).toFixed(1) + "V" : "M0 "}${y(v).toFixed(1)}`).join("");
		const viseur = h("line.viseur", { y1: 0, y2: H }), rond = h("rect.rond-courbe", { width: 10, height: 10 });
		const zone = h("svg.courbe", { viewBox: `0 0 ${L} ${H}`, preserveAspectRatio: "none", role: "img", "aria-label": t("De {0} à {1} étoiles en trois mois", pts[0], pts[n - 1]) },
			[.5, 1].map((k) => h("line.grille", { x1: 0, x2: L, y1: y(max * k), y2: y(max * k) })), h("path.aire", { d: `${trace}V${H}H0Z` }), h("path.trait", { d: trace, pathLength: 1 }), viseur, rond);
		const boite = h(".boite-courbe", null, zone, h("small.haut", null, max), h("small.gauche", null, date(n - 1)), h("small.droite", null, t("aujourd'hui")));
		boite.addEventListener("pointermove", (e) => {
			const r = zone.getBoundingClientRect(), i = borne(Math.round((e.clientX - r.left) / r.width * (n - 1)), 0, n - 1);
			viseur.setAttribute("x1", x(i)); viseur.setAttribute("x2", x(i));
			rond.setAttribute("x", x(i) - 5); rond.setAttribute("y", y(pts[i]) - 5);
			zone.classList.add("visee");
			vider(bulle, h("b", null, date(n - 1 - i)), h("span", null, accord(pts[i], "{0} étoile", "{0} étoiles")));
			bulle.classList.add("vue");
			bulle.style.left = borne(r.left + x(i) / L * r.width, 90, innerWidth - 90) + "px";
			bulle.style.top = r.top + y(pts[i]) / H * r.height - 12 + "px";
		});
		boite.addEventListener("pointerleave", () => { zone.classList.remove("visee"); cacher(); });
		return boite;
	}

	function evolution() {
		const [, n, pas] = PERIODES[periode], [nom, suite, lire] = MESURES[mesure], lots = [], noms = [];
		for (let k = n - 1; k >= 0; k--) {
			const bout = s.jours - k * pas;
			lots.push(somme(suite.slice(Math.max(0, bout - pas), bout)));
			noms.push(pas === 1 ? date(k) : date(k * pas + pas - 1));
		}
		return barres(nom, lots, noms, lire, { chaque: n > 12 ? 3 : 2, unite: nom });
	}

	function heures() {
		const max = Math.max(1, ...s.grille.flat());
		if (tableaux) return tableau(t("Jours et heures"), ["", ...JOURS.map((j) => t(j).slice(0, 3))], Array.from({ length: 24 }, (_, x) => [t("{0} h", x), ...s.grille.map((l) => l[x] ? duree(l[x]) : "")]));
		return h(".heures-jours", { role: "img", "aria-label": t("Jours et heures") }, s.grille.map((l, j) => [h("small", null, t(JOURS[j]).slice(0, 3)), l.map((v, x) => pointer(h("i", { class: "n" + (v ? borne(Math.ceil(v / max * 4), 1, 4) : 0) }), [`${t(JOURS[j])}, ${t("{0} h", x)}`, v ? duree(v) : t("rien")]))]), h("small"), Array.from({ length: 24 }, (_, x) => h("small", null, x % 3 ? "" : x)));
	}

	function parModule() {
		const l = s.modules.map((x) => ({ ...x, m: module(x.id) })).filter((x) => x.m && x.total).sort((a, b) => b.recentes - a.recentes || b.vues / b.total - a.vues / a.total);
		if (!l.length) return rien(t("Aucun module installé."));
		return h("ul.fiches-modules", null, l.map((x) => {
			const reste = x.total - x.vues, rythme = x.recentes / 14, jours = rythme ? Math.ceil(reste / rythme) : 0;
			const suite = !reste ? t("Terminé.") : !x.vues ? t("Pas commencé.") : jours && jours < 400 ? t("À ce rythme, fini vers le {0}", dire(jour(-jours))) : t("En pause depuis deux semaines.");
			return h("li", { "--c": x.m.couleur || "var(--accent)" }, h("a", { href: "#/ciel/" + x.id }, x.m.nom), h("b", null, Math.round(x.vues / x.total * 100) + " %"), h("span.jauge", null, h("i", { pose: { transform: `scaleX(${x.vues / x.total})` } })), h("small", null, t("{0} sur {1}", x.vues, x.total)), h("small", null, x.recentes ? accord(x.recentes, "+{0} en 14 jours", "+{0} en 14 jours") : ""), h("p", null, suite));
		}));
	}

	function parNiveau() {
		const l = NIVEAUX.map((nom, k) => { const ids = new Set(etat.modules.filter((m) => m.niveau === k + 1 && m.genre === "cursus").map((m) => m.id)), n = etat.notions.filter((x) => ids.has(x.module)); return [nom, n.filter((x) => x.etat === 2).length, n.length]; });
		return h("ul.zones", null, l.map(([nom, a, b]) => rangee(t(nom), b ? a / b : 0, b ? t("{0} sur {1}", a, b) : t("rien d'installé"))));
	}

	function parSerie() {
		const l = series().filter((x) => x.etat !== "bientot").map((x) => ({ x, p: partSerie(x) }));
		return h("ul.series-stats", null, l.map(({ x, p }) => h("li", { "--c": x.couleur || "var(--accent)" }, h("a", { href: adresseSerie(x) }, embleme(x), h("span", null, x.nom)), crans(x.niveau || 1), h("span.jauge", null, h("i", { pose: { transform: `scaleX(${p.part})` } })), h("small", null, x.installe ? t("{0} sur {1}", p.faits, p.total) : t("à installer")))));
	}

	function parSorte() {
		if (!somme(s.sortes.map((x) => x.vus))) return rien(t("Ouvre un défi du jour, et tes résultats viendront ici."));
		return h("ul.zones", null, s.sortes.map((x) => rangee(x.nom, x.vus ? x.faits / x.vus : 0, t("{0} sur {1}", x.faits, x.vus), [x.nom, x.faits ? t("{0} essais par réussite", (x.essais / x.faits).toLocaleString(langueDite(), { maximumFractionDigits: 1 })) : accord(x.essais, "{0} essai", "{0} essais")])));
	}

	const parDifficulte = () => h("ul.zones", null, s.niveaux.map((x, i) => rangee(t(NIVEAUX[i]), x.vus ? x.faits / x.vus : 0, x.vus ? t("{0} sur {1}", x.faits, x.vus) : t("pas encore"))));
	const parProjet = () => {
		const l = projets().filter((p) => p.etat !== "bientot");
		return l.length ? h("ul.phrases", null, l.slice(0, 8).map((p) => { const fini = p.suivi === 2; return h("li", null, icone(fini ? "coche" : "marteau"), h("a", { href: installe(p) ? "#/testeur" : "#/librairie/" + p.id }, p.nom), h("small", null, fini ? t("réussi") : installe(p) ? t("en cours") : t("à installer"))); })) : rien(t("Aucun projet pour l'instant."));
	};

	const GENRES = [t("Cours"), t("Exercices"), t("Exemples"), t("Questions"), t("Articles"), t("Références"), t("Outils"), t("Autres")];
	function parGenre() {
		const max = Math.max(1, ...s.genres);
		return somme(s.genres) ? h("ul.zones", null, s.genres.map((n, i) => [n, GENRES[i]]).filter(([n]) => n).sort((a, b) => b[0] - a[0]).map(([n, nom]) => rangee(nom, n / max, n))) : rien(t("Aucun lien ouvert."));
	}
	const parSite = () => s.sites.length ? h("ol.sites", null, s.sites.map((x) => h("li", null, h("span", null, x.nom), h("i", { "--v": x.nombre / s.sites[0].nombre }), h("b", null, x.nombre)))) : rien(t("Aucun lien ouvert."));
	function parLangue() {
		const total = s.francais + s.anglais;
		return total ? h("ul.zones", null, rangee(t("Français"), s.francais / total, Math.round(s.francais / total * 100) + " %"), rangee(t("Anglais"), s.anglais / total, Math.round(s.anglais / total * 100) + " %")) : rien(t("Aucun lien ouvert."));
	}

	function paliers() {
		return h("ul.paliers", null, s.paliers.map((p) => {
			const passes = p.seuils.filter((x) => p.valeur >= x).length, suivant = p.seuils[passes], dernier = passes ? p.seuils[passes - 1] : 0, lire = (n) => (n > 1 ? p.unite : p.seule).replace("%d", n);
			return h("li.plaque", null, h("header", null, h("h3", null, p.nom), h("b", null, lire(p.valeur))),
				h("ol", null, p.seuils.map((x, i) => pointer(h("li", { class: i < passes ? "passe" : i === passes ? "vise" : null }, h("i"), h("small", null, x)), [lire(x), i < passes ? t("passé") : t("encore {0}", x - p.valeur)]))),
				h("span.jauge", null, h("i", { pose: { transform: `scaleX(${suivant ? (p.valeur - dernier) / (suivant - dernier) : 1})` } })),
				h("p", null, suivant ? t("Encore {0} pour le palier suivant.", lire(suivant - p.valeur)) : t("Tous les paliers sont passés.")));
		}));
	}

	function journal() {
		if (!s.recentes.length) return rien(t("Rien pour l'instant. Tout ce que tu fais s'écrira ici."));
		const DESSINS = { etoile: "etoile", lien: "sortie", drapeau: "drapeau", projet: "marteau", jour: "plume" }, MOTS = { etoile: t("étoile allumée"), lien: t("lien ouvert"), drapeau: t("drapeau trouvé"), projet: t("projet réussi"), jour: t("défi du jour réussi") }, groupes = [];
		for (const x of s.recentes) { const g = groupes[groupes.length - 1]; g && g.age === x.age ? g.l.push(x) : groupes.push({ age: x.age, l: [x] }); }
		const lien = (x) => { const n = notion(x.id); return x.genre === "drapeau" ? `#/defi/${x.id.split("/").slice(0, 2).join("/")}` : x.genre === "projet" ? "#/testeur" : x.genre === "jour" ? "#/defis" : n ? adresseNotion(n) : null; };
		return h(".journal", null, groupes.map((g) => h("section", null, h("h3", null, g.age ? g.age === 1 ? t("Hier") : dire(jour(g.age), true) : t("Aujourd'hui"), h("small", null, accord(g.l.length, "{0} chose", "{0} choses"))), h("ol", null, g.l.map((x) => { const l = lien(x); return h("li", null, icone(DESSINS[x.genre] || "info"), l ? h("a", { href: l }, x.titre) : h("span", null, x.titre), h("small", null, MOTS[x.genre] || ""), h("small", null, t("{0} h", x.heure))); })))));
	}

	const ECRANS = {
		resume: () => [tuiles(), bloc(t("Cette semaine"), objectif(), "moitie"), bloc(t("Comparé à la semaine d'avant"), comparer(), "moitie"), bloc(innerWidth > 820 ? t("Un an d'un coup d'œil") : t("Six mois d'un coup d'œil"), calendrier(), "large"), bloc(t("Ce que ça dit de toi"), apprendre(), "moitie"), bloc(t("Tes records"), records(), "moitie")],
		rythme: () => [bloc(t("Au fil du temps"), evolution(), "large", h(".outils-graphe", null, choix(t("Mesure"), MESURES.map(([nom]) => nom), mesure, (i) => { mesure = i; }), choix(t("Période"), PERIODES.map(([nom]) => t(nom)), periode, (i) => { periode = i; }))), bloc(t("Jours et heures"), heures(), "large"), bloc(t("Étoiles allumées en tout"), courbe(), "large"), bloc(t("Tes jours"), barres(t("Tes jours"), s.semaine, JOURS.map((j) => t(j)), duree, { unite: t("temps") }), "moitie"), bloc(t("Tes heures"), barres(t("Tes heures"), s.heures, s.heures.map((_, i) => t("{0} h", i)), duree, { chaque: 3, unite: t("temps") }), "moitie")],
		modules: () => [bloc(t("Module par module"), parModule(), "large"), bloc(t("Par difficulté"), parNiveau(), "large")],
		defis: () => [bloc(t("Tes séries de CTF"), parSerie(), "large"), bloc(t("Défis du jour, par sorte"), parSorte(), "tiers"), bloc(t("Défis du jour, par difficulté"), parDifficulte(), "tiers"), bloc(t("Tes projets"), parProjet(), "tiers")],
		liens: () => [bloc(t("Ce que tu ouvres"), parGenre(), "moitie"), bloc(t("Tes sources"), parSite(), "moitie"), bloc(t("Langue des liens"), parLangue(), "large")],
		paliers: () => [paliers(), h("a.touche.or", { href: "#/trophees" }, icone("trophee"), t("Voir la salle des trophées"))],
		journal: () => [bloc(t("Ce que tu as fait"), journal(), "large")]
	};
	const aller = (nom) => { garde.ecrire("stats-onglet", nom); cacher(); repeindre(true); document.querySelector(".onglets-stats [aria-selected=true]")?.focus({ preventScroll: true }); };
	const barre = h(".onglets-stats", { role: "tablist", "aria-label": t("Mes stats") }, ONGLETS.map(([nom, dessin, texte]) => h("button", { type: "button", role: "tab", "aria-selected": nom === onglet ? "true" : "false", tabindex: nom === onglet ? null : -1, onclick: () => aller(nom) }, icone(dessin), t(texte))));
	barre.addEventListener("keydown", (e) => {
		const pas = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
		if (!pas) return;
		e.preventDefault();
		e.stopPropagation();
		aller(ONGLETS[(ONGLETS.findIndex(([o]) => o === onglet) + pas + ONGLETS.length) % ONGLETS.length][0]);
	});
	return [barre, ECRANS[onglet](), onglet === "rythme" ? h("button.touche.fine", { type: "button", "aria-pressed": tableaux, onclick: () => { tableaux = !tableaux; repeindre(); } }, tableaux ? t("Voir en graphes") : t("Voir en tableaux")) : null];
}
