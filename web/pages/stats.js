import { h, t, vider, duree, borne, calme, accord } from "./outils.js";
import { etat, api, installes, progres, etoiles } from "./donnees.js";
import { monde } from "./monde.js";
import { rouleaux } from "./effets.js";

const JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const somme = (l) => l.reduce((a, b) => a + b, 0);
let periode = 1, tableaux = false;
const PERIODES = [["2 semaines", 14, 1], ["3 mois", 13, 7], ["1 an", 12, 30]];

export function ouvrir(scene) {
	monde.poser("horizon");
	const corps = h(".chiffres"), bulle = h(".bulle", { role: "status" }), racine = h(".stats", null, h("header", null, h("h1", null, t("Mes stats")), h("p", null, t("Ces chiffres restent sur ton ordinateur."))), corps, bulle);
	scene.append(racine);
	let s = null;

	const date = (retour) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - retour); return d.toLocaleDateString(etat.reglages.langue === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "short" }); };

	function pointer(e, texte) {
		e.addEventListener("pointerenter", () => montrer(e, texte));
		e.addEventListener("focus", () => montrer(e, texte));
		e.addEventListener("pointerleave", cacher);
		e.addEventListener("blur", cacher);
		return e;
	}
	function montrer(e, texte) {
		const r = e.getBoundingClientRect();
		vider(bulle, h("b", null, texte[0]), h("span", null, texte[1]));
		bulle.classList.add("vue");
		bulle.style.left = borne(r.left + r.width / 2, 90, innerWidth - 90) + "px";
		bulle.style.top = r.top - 8 + "px";
	}
	const cacher = () => bulle.classList.remove("vue");

	const tableau = (titre, colonnes, lignes) => h("table", null, h("caption.pour-lecteur", null, titre), h("thead", null, h("tr", null, colonnes.map((c) => h("th", { scope: "col" }, c)))), h("tbody", null, lignes.map((l) => h("tr", null, l.map((c, i) => i ? h("td", null, c) : h("th", { scope: "row" }, c))))));

	function barres(titre, valeurs, noms, dire, { chaque = 1, unite } = {}) {
		if (tableaux) return tableau(titre, ["", unite], valeurs.map((v, i) => [noms[i], dire(v)]));
		const max = Math.max(1, ...valeurs), fort = valeurs.indexOf(Math.max(...valeurs));
		return h(".barres", { role: "img", "aria-label": `${titre} : ${valeurs.map((v, i) => `${noms[i]} ${dire(v)}`).join(", ")}` },
			valeurs.map((v, i) => pointer(h(".colonne", { "--i": i }, h("span.valeur", null, v && i === fort ? dire(v) : ""), h("i", { "--v": v / max, class: v ? null : "zero" }), h("small", null, i % chaque ? "" : noms[i].slice(0, 12))), [noms[i], dire(v)])));
	}

	function calendrier() {
		const semaines = innerWidth > 820 ? 53 : 27, premier = s.jours - (semaines - 1) * 7 - s.semaineDuJour - 1;
		const valeur = (i) => s.vues[i] + s.liens[i] + s.defis[i] * 3 + s.minutes[i] / 15;
		const haut = Math.max(1, ...Array.from({ length: s.jours }, (_, k) => valeur(k)));
		const cases = [];
		for (let k = 0; k < semaines * 7; k++) {
			const i = premier + k;
			if (i >= s.jours) { cases.push(h("i.futur")); continue; }
			const v = valeur(i), n = v ? borne(Math.ceil(v / haut * 4), 1, 4) : 0;
			cases.push(pointer(h("i", { class: "n" + n + (i === s.jours - 1 ? " auj" : ""), "--i": Math.floor(k / 7) }), [date(s.jours - 1 - i), v ? [accord(s.vues[i], "{0} étoile", "{0} étoiles"), accord(s.liens[i], "{0} lien", "{0} liens"), duree(s.minutes[i])].join(" · ") : t("rien ce jour-là")]));
		}
		return h(".calendrier", null, h(".cases-calendrier", { role: "img", "aria-label": accord(s.actifs, "{0} jour actif", "{0} jours actifs") }, cases), h("p.legende", null, t("moins"), [0, 1, 2, 3, 4].map((n) => h("i", { class: "n" + n })), t("plus")));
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

	function rythme() {
		const [, n, pas] = PERIODES[periode], lots = [], noms = [];
		for (let k = n - 1; k >= 0; k--) {
			const fin = s.jours - k * pas;
			lots.push(somme(s.minutes.slice(Math.max(0, fin - pas), fin)));
			noms.push(pas === 1 ? date(k) : date(k * pas + pas - 1));
		}
		return barres(t("Temps passé"), lots, noms, duree, { chaque: n > 12 ? 3 : 2, unite: t("temps") });
	}

	function peindre(neuf) {
		const chiffre = (n, nom, i) => h("li", null, typeof n === "number" ? rouleaux(n, { delai: neuf ? 150 + i * 160 : 0 }) : h("strong", null, n), h("span", null, nom));
		const bloc = (titre, contenu, classe, outils) => h("section.plaque." + classe, null, h("header", null, h("h2", null, titre), outils || null), contenu);
		const defisFaits = etat.defis.filter((d) => d.etat === 2).length;
		vider(corps,
			s.exemple ? h("p.exemple", null, t("Ce sont des chiffres d'exemple. Les tiens arrivent dès ton premier lien ouvert.")) : null,
			h("ul.records", null, chiffre(s.total, s.total > 1 ? t("étoiles allumées") : t("étoile allumée"), 0), chiffre(s.serie, s.serie > 1 ? t("jours de suite") : t("jour de suite"), 1), chiffre(s.ouverts, s.ouverts > 1 ? t("liens ouverts") : t("lien ouvert"), 2), chiffre(defisFaits, defisFaits > 1 ? t("défis réparés") : t("défi réparé"), 3)),
			bloc(innerWidth > 820 ? t("Un an d'un coup d'œil") : t("Six mois d'un coup d'œil"), calendrier(), "large"),
			bloc(t("Étoiles allumées en tout"), courbe(), "moitie"),
			bloc(t("Temps passé"), rythme(), "moitie", h(".choix", { role: "group", "aria-label": t("Période") }, PERIODES.map(([nom], i) => h("button", { type: "button", "aria-pressed": i === periode, onclick: () => { periode = i; peindre(); } }, t(nom))))),
			bloc(t("Tes jours"), barres(t("Tes jours"), s.semaine, JOURS.map((j) => t(j)), duree, { unite: t("temps") }), "tiers"),
			bloc(t("Tes heures"), barres(t("Tes heures"), s.heures, s.heures.map((_, i) => t("{0} h", i)), duree, { chaque: 6, unite: t("temps") }), "tiers"),
			bloc(t("Tes sources"), s.sites.length ? h("ol.sites", null, s.sites.slice(0, 6).map((x) => h("li", null, h("span", null, x.nom), h("i", { "--v": x.nombre / s.sites[0].nombre }), h("b", null, x.nombre)))) : h("p.rien", null, t("Ouvre un premier lien, et tes sites préférés arrivent ici.")), "tiers"),
			installes().length ? bloc(t("Tes zones"), h("ul.zones", null, installes().map((m) => { const p = progres(m.id); return h("li", null, h("a", { href: "#/ciel/" + m.id }, m.nom), h("span.jauge", { "--c": m.couleur || "var(--accent)" }, h("i", { pose: { transform: `scaleX(${p.part})` } })), h("small", null, etoiles(p))); })), "large") : null,
			h("button.touche.fine", { type: "button", "aria-pressed": tableaux, onclick: () => { tableaux = !tableaux; peindre(); } }, tableaux ? t("Voir en graphes") : t("Voir en tableaux")));
		corps.classList.toggle("neuf", !!neuf && !calme());
	}

	const charger = async (neuf) => { const r = await api("stats"); if (r.bien && racine.isConnected) { s = r; peindre(neuf); } };
	charger(true);
	return { maj: () => charger(false) };
}
