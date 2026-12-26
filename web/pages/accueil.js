import { h, t, tirer, icone, vider, borne, roulis } from "./outils.js";
import { etat, installes, progres, module, notion, adresseNotion, etoiles, ecarter } from "./donnees.js";
import { monde } from "./monde.js";
import { dechiffrer, relief } from "./effets.js";
import { grandTitre } from "./titre.js";
import { seance } from "./seance.js";
import { choisirZones, enlever } from "./zones.js";
import { titrePerso } from "./style.js";

const ETIQUETTES = 9;

const reperes = document.getElementById("reperes");
const toile = document.getElementById("monde");
let vise = null, actif = false, tireur = false;

const plonger = (id) => { location.hash = "#/ciel/" + id; };

function viser(id) {
	if (id === vise) return;
	vise = id;
	monde.viser(id);
	reperes.querySelectorAll(".repere").forEach((r) => r.classList.toggle("vise", r.dataset.id === id));
	toile.classList.toggle("sur-zone", !!id);
}

function brancher() {
	if (tireur) return;
	tireur = true;
	tirer(toile, {
		debut: () => { if (!actif) return false; monde.tenir(); toile.classList.add("tenue"); },
		bouge: (_x, _y, d) => { if (d.loin > 5) monde.tirer(d.dx, d.dy, d.dt); },
		fin: (_x, _y, d) => {
			monde.lacher();
			toile.classList.remove("tenue");
			if (d.annule || d.loin > 5) return;
			const p = monde.toucher(d.ev.clientX, d.ev.clientY);
			if (p && p.zone) plonger(p.zone);
			else if (p && !reperes.children.length) location.hash = "#/librairie";
		}
	});
	toile.addEventListener("pointermove", (e) => {
		if (!actif || e.buttons) return;
		const p = monde.toucher(e.clientX, e.clientY);
		viser(p ? p.zone : null);
		toile.classList.toggle("sur-planete", !!p && !reperes.children.length);
	});
	toile.addEventListener("pointerleave", () => { if (actif) viser(null); });
	let elan = 0, quand = 0;
	toile.addEventListener("wheel", (e) => {
		if (!actif || e.ctrlKey) return;
		const d = roulis(e);
		elan = e.timeStamp - quand > 250 || d * elan < 0 ? d : elan + d;
		quand = e.timeStamp;
		if (d < 0 && vise) { if (elan <= -60) plonger(vise); }
		else monde.pousser(-borne(d / 100, -1, 1) * .5);
	}, { passive: true });
}

const tailles = new WeakMap();
let tour = 0, bord = 0, fin = 0, plafond = 0;

function placer() {
	const large = innerWidth > 820, bas = large ? innerHeight : innerHeight * .2, poses = [];
	if (!(tour++ % 30)) bord = large ? Math.max(0, ...[...document.querySelectorAll("#scene .titre, #scene .suite")].map((x) => x.getBoundingClientRect().right)) + 8 : 4;
	if (tour % 30 === 2) plafond = large ? document.getElementById("barre").offsetHeight : 0;
	if (tour % 30 === 1) { const l = document.querySelector("#scene .zones-liste")?.getBoundingClientRect(); fin = l && l.width ? l.left - 8 : innerWidth; }
	const points = [...reperes.children].map((r) => ({ r, p: monde.projeter(r.dataset.id), devant: 0 })).filter((x) => x.p);
	points.forEach((x) => { x.devant = x.p.devant + (x.r.dataset.id === vise ? 9 : x.r.style.opacity > .5 ? .15 : 0) + (x.r.dataset.vu ? .3 : 0); });
	for (const { r, p } of points.sort((a, b) => b.devant - a.devant)) {
		const choisi = r.dataset.id === vise, cadre = tailles.get(r) || { demi: r.lastChild.offsetWidth / 2 + 6, haut: r.lastChild.offsetHeight + 56 }, { demi, haut } = cadre;
		tailles.set(r, cadre);
		const couche = r.style.opacity === "0", dessous = couche ? p.y - haut < plafond : r.classList.contains("dessous"), y = p.y + (dessous ? 78 : -78);
		const cache = p.x - demi < bord || p.x + demi > fin || !dessous && p.y - haut < plafond || poses.length >= ETIQUETTES || poses.some((q) => Math.abs(q.x - p.x) < q.demi + demi && Math.abs(q.y - y) < 62);
		const visible = p.y > bas || cache && !choisi ? 0 : Math.min(1, Math.max(0, p.devant * 5));
		if (!visible && couche) continue;
		if (couche) r.classList.toggle("dessous", dessous);
		if (visible > .3) poses.push({ x: p.x, y, demi });
		r.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`;
		r.style.opacity = visible;
		r.style.pointerEvents = visible > .3 ? "auto" : "none";
	}
}

function peindreReperes() {
	const ici = document.activeElement?.closest?.(".repere")?.dataset.id;
	vider(reperes, installes().filter((m) => !m.cache).map((m) => {
		const p = progres(m.id);
		return h(".repere", { "data-id": m.id, "data-vu": p.faits || null, "--c": m.couleur || "var(--accent)", pose: { opacity: 0 }, onpointerenter: () => viser(m.id), onpointerleave: () => viser(null) },
			h("i.tige"),
			h(".etiquette", null,
				h("a", { href: "#/ciel/" + m.id, "aria-label": t("Plonger dans {0}, {1}", m.nom, etoiles(p)), onfocus: () => { viser(m.id); monde.montrer(m.id); }, onblur: () => { viser(null); monde.relacher(); } }, h("b", null, m.nom), h("small", null, etoiles(p))),
				h("button.oter", { type: "button", "aria-label": t("Enlever {0} de la carte", m.nom), "data-bulle": t("Enlever de la carte"), onclick: () => enlever(m.id) }, icone("croix"))));
	}));
	if (ici) reperes.querySelector(`[data-id="${ici}"] a`)?.focus({ preventScroll: true });
}

export function ouvrir(scene) {
	const titre = h("canvas.titre", { "aria-hidden": "true" });
	const suite = h(".suite");
	const boite = h("section.seance.plaque"), liste = h("nav.zones-liste", { "aria-label": t("Mes modules") });
	brancher();
	actif = true;
	document.body.classList.add("planete-active");
	monde.dormir(false);
	if (monde.auSol()) monde.poser("accueil");
	else if (etat.suite.id) monde.cadrer(etat.suite.id.split("/")[0]);
	else monde.poser("accueil");
	scene.append(h(".accueil", null,
		h(".accueil-texte", null, h("h1.pour-lecteur", null, "Atlas des fous"), titre, h("span.beta", null, "BÊTA"), suite, boite, h("nav.portes", { "aria-label": t("Aller vers") },
			h("a.touche.fine", { href: "#/tuteur", "data-bulle": t("Une séance préparée pour ton temps et tes buts") }, icone("aide"), t("Le tuteur")), h("button.touche.fine", { type: "button", "data-bulle": t("Choisir les zones"), onclick: choisirZones }, icone("planete"), t("Zones")), h("a.touche.fine", { href: "#/styles", "data-bulle": t("Changer la planète, les couleurs, l'écriture") }, icone("plume"), t("Styles")))), liste));
	const arreter = grandTitre(titre, [{ texte: "ATLAS" }, { texte: "DES FOUS", part: .62, filets: true }]);
	const relief_ = relief(suite, 7);
	const nommer = async () => {
		const mien = await titrePerso();
		if (!titre.isConnected) return;
		titre.parentNode.querySelector(".titre-mien")?.remove();
		titre.hidden = !!mien;
		if (mien) titre.after(mien);
	};
	nommer();
	document.addEventListener("style", nommer);

	const peindreSuite = () => {
		const n = notion(etat.suite.id), m = n && module(n.module);
		const nom = h("strong", null, n ? n.titre : t("Choisir mon premier module"));
		vider(relief_,
			h("p", null, n ? `${m.nom} · ${n.groupe}` : t("Aucun module installé")),
			nom,
			h(".rangee", null, h("a.touche.or", { href: n ? adresseNotion(n) : "#/librairie" }, n ? (n.etat === 1 ? t("Continuer") : t("Commencer")) : t("Ouvrir la librairie"), icone("droite")), n ? h("button.touche.fine", { type: "button", onclick: () => ecarter(n) }, icone("hasard"), t("Une autre")) : null));
		dechiffrer(nom, n ? n.titre : t("Choisir mon premier module"), 420);
	};
	const peindreListe = () => {
		const l = installes(), ici = document.activeElement?.dataset?.zone, haut = liste.querySelector("div")?.scrollTop || 0;
		liste.hidden = l.length < 2;
		vider(liste, h("h2", null, t("Mes modules"), h("small", null, l.length)), h("div", null, [...new Set(l.map((m) => m.domaine))].map((d) => h("section", null, h("h3", null, d), l.filter((m) => m.domaine === d).map((m) => { const p = progres(m.id); return h("a", { href: "#/ciel/" + m.id, "data-zone": m.id, "--c": m.couleur || "var(--accent)", "aria-label": `${m.nom}, ${etoiles(p)}`, onpointerenter: () => { monde.montrer(m.id); viser(m.id); }, onpointerleave: () => { monde.relacher(); viser(null); }, onfocus: () => { monde.montrer(m.id); viser(m.id); }, onblur: () => { monde.relacher(); viser(null); } }, h("i", { "--p": p.part }), h("span", null, m.nom), h("small", null, `${p.faits}/${p.total}`)); })))));
		liste.querySelector("div").scrollTop = haut;
		if (ici) liste.querySelector(`[data-zone="${ici}"]`)?.focus({ preventScroll: true });
	};
	peindreSuite();
	const taches = seance(boite);
	peindreReperes();
	peindreListe();
	const oublier = monde.ecouter(placer);
	let avant = etat.suite.id;

	return {
		maj() {
			peindreReperes();
			if (avant !== etat.suite.id) { avant = etat.suite.id; peindreSuite(); }
			peindreListe();
			taches.peindre();
		},
		fermer() {
			actif = false;
			taches.fermer();
			document.removeEventListener("style", nommer);
			document.body.classList.remove("planete-active");
			viser(null);
			oublier();
			arreter();
			vider(reperes);
		},
		touche(e) {
			if (e.key === "Delete" && vise) { enlever(vise); return true; }
			if (e.key === "ArrowLeft" || e.key === "ArrowRight") { monde.pousser(e.key === "ArrowLeft" ? -1 : 1); return true; }
			return false;
		}
	};
}
