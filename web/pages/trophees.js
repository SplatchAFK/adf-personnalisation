import { h, t, icone, vider, accord, boucle, calme, borne, garde, langueDite, tirer } from "./outils.js";
import { api, module, installe } from "./donnees.js";
import { monde } from "./monde.js";
import { eclat } from "./effets.js";
import { creerIle, mailler, vueLarge, suivreRegard, ecartTour } from "./ile.js";
import { adresseSerie } from "./series.js";

let gardee = null;
async function charger() {
	const r = await api("trophees");
	if (r.bien) {
		if (gardee && gardee.grille.length === r.grille.length && gardee.grille.every((v, i) => v === r.grille[i])) r.maille = gardee.maille;
		gardee = r;
	}
	if (gardee) await mailler(gardee);
	return gardee;
}

const ETAGES = ["bronze", "argent", "or", "cristal"];
const TOUR = Math.PI * 2;

const adresse = (x) => {
	const m = module(x.id);
	if (x.genre === "epreuve" || x.genre === "atlas") return ["#/epreuves/" + x.id.slice(8), t("Voir l'épreuve")];
	if (x.genre === "palier") return ["#/stats", t("Voir mes stats")];
	if (!m || !installe(m)) return ["#/librairie/" + x.id, t("Voir dans la librairie")];
	if (x.genre === "ctf") return [adresseSerie(m), t("Ouvrir la série")];
	return x.genre === "projet" ? ["#/projet/" + (m.court || x.id), t("Voir le projet")] : ["#/ciel/" + x.id, t("Voir les étoiles")];
};
const jour = (date) => date ? new Date(date + "T12:00:00").toLocaleDateString(langueDite(), { day: "numeric", month: "long", year: "numeric" }) : "";

export function ouvrir(scene, [voulu]) {
	monde.poser("ile");
	const toile = h("canvas.ile", { "aria-hidden": "true" }), etages = h("ol.etages"), fiche = h("section.plaque.fiche-trophee", { "aria-live": "polite" }), menus = h("ul.menus-tresors"), proches = h("section.proches"), somme = h("p.repare"), repere = h(".repere-trophee", { "aria-hidden": "true" }), bulle = h(".bulle.bulle-trophee");
	const attente = h("p.attente-ile", null, t("L'île arrive..."));
	scene.append(toile, repere, bulle, h(".trophees", null,
		h("header", null, h("h1", null, t("Salle des trophées des fous")), somme),
		h(".trophees-gauche", null, etages, menus), h(".trophees-droite", null, fiche, proches), attente));
	let d = null, ile = null, regard = null, but = null, choisi = null, arreter = null, loupe = 0, libre = false, elan = 0, chutes = [], chute = null, tourne = false, fini = false;

	const parEtage = (e) => d.trophees.filter((x) => x.etage === e);

	function viser() {
		const [l, b] = ile.cadre(), large = vueLarge(d, l, b), part = [0, .6, 1][loupe];
		but.echelle = large.echelle * (choisi.genre === "atlas" ? [1, 2.1, 3.2] : [1, 2.4, 4.8])[loupe];
		but.x = large.x + (choisi.x + .5 - large.x) * part;
		but.y = large.y + (choisi.y + (choisi.genre === "atlas" ? 30 : 4) - large.y) * part;
		but.z = large.z + (choisi.z + .5 - large.z) * part;
		if (!libre) { but.tour = choisi.genre === "atlas" ? .34 : choisi.tour / 1000; but.penche = [.36, .34, .3][loupe]; }
	}

	function choisir(x, approche) {
		choisi = x; libre = false; tourne = false;
		if (approche && !loupe) loupe = 1;
		peindreFiche();
		peindreEtages();
	}

	function peindreFiche() {
		const x = choisi, [lien, mot] = adresse(x);
		fiche.style.setProperty("--c", x.couleur);
		fiche.classList.toggle("gagne", x.gagne);
		vider(fiche, h("small", null, x.sorte), h("h2", null, x.nom),
			h("p.metal", { "data-metal": x.etage < 4 ? ETAGES[x.etage] : "or" }, h("i"), x.metal, h("span", null, x.etage < 4 ? t("étage {0} sur 4", x.etage + 1) : t("tout en haut"))),
			x.gagne ? h("p.gagne-le", null, icone("coche"), x.date ? t("Gagné le {0}", jour(x.date)) : t("Gagné")) : [h("span.jauge", { "--c": x.couleur }, h("i", { pose: { transform: `scaleX(${x.total ? x.fait / x.total : 0})` } })), h("p.fraction", null, x.total ? t("{0} sur {1}", x.fait, x.total) : t("pas encore installé"))],
			h("p", null, x.comment), h("a.touche.or.fine", { href: lien }, mot, icone("droite")));
	}

	function peindreEtages() {
		const noms = [t("Facile"), t("Moyen"), t("Difficile"), t("Hardcore"), t("Le sommet")];
		vider(etages, [4, 3, 2, 1, 0].map((e) => {
			const l = parEtage(e), n = l.filter((x) => x.gagne).length;
			return h("li", null, h("button", { type: "button", "data-metal": ETAGES[e] || "or", "aria-current": choisi.etage === e ? "true" : null, onclick: () => choisir(l.find((x) => x.gagne) || l.slice().sort((a, b) => b.fait / (b.total || 1e9) - a.fait / (a.total || 1e9))[0], true) }, h("i"), h("span", null, noms[e]), e < 4 ? h("span.sceaux", { title: t("{0} épreuves sur {1}", Math.min(d.epreuves[e], d.parEtage), d.parEtage), "aria-label": t("{0} épreuves sur {1}", Math.min(d.epreuves[e], d.parEtage), d.parEtage) }, Array.from({ length: d.parEtage }, (_, i) => h("i", { class: i < d.epreuves[e] ? "faite" : null }))) : null, h("small", null, `${n}/${l.length}`), h("em", { "--v": n / l.length })));
		}));
	}

	function peindreProches() {
		const l = d.trophees.filter((x) => !x.gagne && x.total && x.fait).sort((a, b) => b.fait / b.total - a.fait / a.total).slice(0, 3);
		proches.hidden = !l.length;
		vider(proches, h("h2", null, t("Les plus proches")), h("ul", null, l.map((x) => h("li", null, h("button", { type: "button", "--c": x.couleur, onclick: () => choisir(x, true) }, h("span", null, x.nom), h("small", null, `${x.fait}/${x.total}`), h("span.jauge", { "--c": x.couleur }, h("i", { pose: { transform: `scaleX(${x.fait / x.total})` } })))))));
	}

	function peindreMenus() {
		const [p, r, s] = d.menus;
		vider(menus, [["piece", p, accord(p, "{0} pièce, une par étoile", "{0} pièces, une par étoile")], ["rubis", r, accord(r, "{0} rubis, un par drapeau", "{0} rubis, un par drapeau")], ["saphir", s, accord(s, "{0} saphir, un par défi du jour", "{0} saphirs, un par défi du jour")]].map(([c, , texte]) => h("li", { class: c }, h("i"), texte)));
	}

	const taille = (x) => x.genre === "atlas" ? 11 : 4.1;

	function lancer() {
		if (fini || chute || !chutes.length) return;
		const x = chutes.shift();
		choisir(x, true);
		chute = { x, depart: performance.now() + 900 };
	}

	function image(dt) {
		if (!toile.isConnected) return false;
		const maintenant = performance.now();
		viser();
		if (Math.abs(elan) > .01) { but.tour += elan * dt; elan *= Math.exp(-dt * 2.4); }
		if (tourne) { libre = true; but.tour += dt * .3; }
		calme() ? Object.assign(regard, but) : suivreRegard(regard, but, dt, libre ? 9 : 4.2);
		let tombe = null;
		if (chute) {
			const p = (maintenant - chute.depart) / 620, x = chute.x;
			if (p >= 1) { eclat(repere, x.couleur, 26); chute = null; setTimeout(lancer, 900); }
			else tombe = [x.x, x.y - 2.5, x.z, p < 0 ? 200 : Math.max(.01, 90 * (1 - p * p))];
		}
		ile.peindre(regard, maintenant / 1000, tombe, [choisi.x, choisi.y, choisi.z, taille(choisi)]);
		const q = ile.projeter(regard, choisi.x + .5, choisi.y + Math.max(1, choisi.haut) + 2, choisi.z + .5);
		repere.style.transform = `translate(${q.x}px, ${q.y}px)`;
	}

	function trouver(px, py) {
		const r = toile.getBoundingClientRect(), k = toile.offsetWidth / r.width;
		let mieux = null, note = 1e9;
		for (const x of d.trophees) {
			const q = ile.projeter(regard, x.x + .5, x.y + Math.max(2, x.haut) / 2, x.z + .5), ecart = Math.hypot(q.x - (px - r.left) * k, q.y - (py - r.top) * k);
			const devant = x.genre === "atlas" || Math.abs(ecartTour(x.tour / 1000, regard.tour)) < 1.75;
			if (devant && ecart < Math.max(16, regard.echelle * 5) && ecart + q.loin * .15 < note) { note = ecart + q.loin * .15; mieux = x; }
		}
		return mieux;
	}

	(async () => {
		d = await charger();
		if (!d || fini || !toile.isConnected) return;
		try { ile = creerIle(toile); } catch (e) { console.error(e); }
		attente.remove();
		vider(somme, h("span", null, d.gagnes), h("span", null, accord(d.trophees.length, "trophée sur {0}", "trophées sur {0}")));
		const vus = new Set(garde.lire("trophees").split(" ")), gagnes = d.trophees.filter((x) => x.gagne), neufs = garde.lire("trophees") ? gagnes.filter((x) => !vus.has(x.id)) : [];
		garde.ecrire("trophees", gagnes.map((x) => x.id).join(" ") || "aucun");
		choisi = d.trophees.find((x) => x.id === voulu) || gagnes.slice().sort((a, b) => b.date.localeCompare(a.date) || b.etage - a.etage)[0] || d.trophees.find((x) => x.fait && !x.gagne) || d.trophees[0];
		peindreFiche(); peindreEtages(); peindreProches(); peindreMenus();
		if (!ile) { toile.remove(); repere.remove(); return; }
		ile.poser(d);
		ile.tailler();
		but = vueLarge(d, ...ile.cadre());
		viser();
		regard = { ...but, tour: but.tour - (calme() ? 0 : 2.2), echelle: but.echelle * (calme() ? 1 : .2), penche: .9 };
		toile.classList.add("la");
		arreter = boucle(image);
		if (!calme()) { chutes = neufs.slice(-5); setTimeout(lancer, 1500); }
	})();

	tirer(toile, {
		debut() { elan = 0; tourne = false; toile.classList.add("tenue"); },
		bouge(_x, _y, { dx, dy }) { libre = true; but.tour -= dx * .0062; but.penche = borne(but.penche + dy * .005, .08, 1.15); },
		fin(_x, _y, { vx, loin, ev, annule }) {
			toile.classList.remove("tenue");
			if (annule || !regard) return;
			if (loin > 5) { elan = borne(-vx * 5, -5, 5); return; }
			const x = trouver(ev.clientX, ev.clientY);
			if (x) choisir(x, true);
		}
	});
	toile.addEventListener("pointermove", (e) => {
		const x = d && regard && !e.buttons && trouver(e.clientX, e.clientY);
		toile.style.cursor = x ? "pointer" : "";
		bulle.classList.toggle("vue", !!x);
		if (!x) return;
		vider(bulle, h("b", null, x.nom), h("span", null, x.gagne ? t("gagné") : x.total ? t("{0} sur {1}", x.fait, x.total) : t("pas encore installé")));
		bulle.style.left = borne(e.clientX, 110, innerWidth - 110) + "px";
		bulle.style.top = e.clientY - 14 + "px";
	});
	toile.addEventListener("pointerleave", () => bulle.classList.remove("vue"));
	scene.addEventListener("wheel", molette, { passive: false });
	function molette(e) { if (!d || e.ctrlKey || e.target !== toile) return; e.preventDefault(); loupe = borne(loupe + (e.deltaY < 0 ? 1 : -1) * (molette.pret === false ? 0 : 1), 0, 2); molette.pret = false; clearTimeout(molette.t); molette.t = setTimeout(() => { molette.pret = true; }, 160); }

	return {
		async maj() { if (!d) return; const avant = d.gagnes, id = choisi.id; d = await charger() || d; choisi = d.trophees.find((x) => x.id === id) || d.trophees[0]; if (ile && d.gagnes !== avant) ile.poser(d); peindreFiche(); peindreEtages(); peindreProches(); peindreMenus(); },
		fermer() { fini = true; arreter && arreter(); ile && ile.finir(); scene.removeEventListener("wheel", molette); },
		touche(e) {
			if (!d) return false;
			if (e.key === "+" || e.key === "=") loupe = Math.min(2, loupe + 1);
			else if (e.key === "-") loupe = Math.max(0, loupe - 1);
			else if (e.key === " " && document.activeElement.tagName !== "BUTTON") tourne = !tourne;
			else if (e.key === "Enter" && document.activeElement.id === "scene") fiche.querySelector("a").click();
			else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
				const s = e.key === "ArrowRight" ? 1 : -1, l = parEtage(choisi.etage).filter((x) => x !== choisi).map((x) => [x, ((x.tour - choisi.tour) / 1000 * s + TOUR * 2) % TOUR || TOUR]);
				if (l.length) choisir(l.sort((a, b) => a[1] - b[1])[0][0], true);
			} else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
				const l = parEtage(choisi.etage + (e.key === "ArrowUp" ? 1 : -1));
				if (l.length) choisir(l.sort((a, b) => Math.abs(ecartTour(a.tour / 1000, choisi.tour / 1000)) - Math.abs(ecartTour(b.tour / 1000, choisi.tour / 1000)))[0], true);
			} else return false;
			return true;
		}
	};
}
