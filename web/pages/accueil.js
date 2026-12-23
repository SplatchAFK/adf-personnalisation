import { h, t, tirer, icone, vider, garde } from "./outils.js";
import { etat, installes, progres, module, notion, adresseNotion, etoiles, api } from "./donnees.js";
import { monde } from "./monde.js";
import { dechiffrer, relief, eclat } from "./effets.js";
import { grandTitre } from "./titre.js";
import { adresseDefi } from "./series.js";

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
			else if (p) location.hash = "#/librairie";
		}
	});
	toile.addEventListener("pointermove", (e) => {
		if (!actif || e.buttons) return;
		const p = monde.toucher(e.clientX, e.clientY);
		viser(p ? p.zone : null);
		toile.classList.toggle("sur-planete", !!p);
	});
	toile.addEventListener("pointerleave", () => { if (actif) viser(null); });
	toile.addEventListener("wheel", (e) => {
		if (!actif) return;
		if (e.deltaY < 0 && vise) plonger(vise);
		else monde.pousser(-Math.sign(e.deltaY || e.deltaX) * .5);
	}, { passive: true });
}

const tailles = new WeakMap();
let tour = 0, bord = 0;

function placer() {
	const large = innerWidth > 820, bas = large ? innerHeight : innerHeight * .2, poses = [];
	if (!(tour++ % 30)) bord = large ? Math.max(0, ...[...document.querySelectorAll("#scene .titre, #scene .suite")].map((x) => x.getBoundingClientRect().right)) + 8 : 4;
	const points = [...reperes.children].map((r) => ({ r, p: monde.projeter(r.dataset.id), devant: 0 })).filter((x) => x.p);
	points.forEach((x) => { x.devant = x.p.devant + (x.r.dataset.id === vise ? 9 : x.r.style.opacity > .5 ? .15 : 0) + (x.r.dataset.vu ? .3 : 0); });
	for (const { r, p } of points.sort((a, b) => b.devant - a.devant)) {
		if (!tailles.get(r)) tailles.set(r, r.lastChild.offsetWidth / 2 + 6);
		const demi = tailles.get(r), cache = p.x - demi < bord || p.x + demi > innerWidth || poses.some((q) => Math.abs(q.x - p.x) < q.demi + demi && Math.abs(q.y - p.y) < 62);
		const visible = p.y > bas || cache && r.dataset.id !== vise ? 0 : Math.min(1, Math.max(0, p.devant * 5));
		if (visible > .3) poses.push({ x: p.x, y: p.y, demi });
		r.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`;
		r.style.opacity = visible;
		r.style.pointerEvents = visible > .3 ? "auto" : "none";
	}
}

function peindreReperes() {
	vider(reperes, installes().map((m) => {
		const p = progres(m.id);
		return h("a.repere", {
			href: "#/ciel/" + m.id, "data-id": m.id, "data-vu": p.faits || null, "--c": m.couleur || "var(--accent)",
			"aria-label": t("Plonger dans {0}, {1}", m.nom, etoiles(p)),
			onpointerenter: () => viser(m.id), onpointerleave: () => viser(null),
			onfocus: () => { viser(m.id); monde.montrer(m.id); }, onblur: () => { viser(null); monde.relacher(); }
		}, h("i.tige"), h("span.etiquette", null, h("b", null, m.nom), h("small", null, etoiles(p))));
	}));
}

const jour = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-"); };

function seance(boite, stats) {
	const n = stats.exemple ? {} : { liens: stats.liens.at(-1), vues: stats.vues.at(-1), defis: stats.defis.at(-1), minutes: stats.minutes.at(-1) };
	const reste = etat.defis.find((d) => d.etat === 1) || etat.defis.find((d) => d.etat !== 2);
	const aSuivre = notion(etat.suite.id);
	const taches = [
		[t("Ouvrir un lien"), n.liens > 0 || n.vues > 0, aSuivre ? adresseNotion(aSuivre) : "#/librairie"],
		[t("Allumer une étoile"), n.vues > 0, aSuivre ? adresseNotion(aSuivre) : "#/librairie"],
		reste || n.defis > 0 ? [t("Trouver un drapeau"), n.defis > 0, reste ? adresseDefi(reste) : "#/ctf"] : [t("Rester dix minutes"), n.minutes >= 10, "#/stats"]
	];
	const faites = taches.filter((x) => x[1]).length, scellee = faites === 3, neuve = scellee && garde.lire("sceau") !== jour();
	vider(boite,
		h(".seance-tete", null, h("h2", null, t("Ta séance du jour")), h("small", null, `${faites}/3`)),
		h("ul", null, taches.map(([texte, fait, lien], i) => h("li", { class: fait ? "faite" : null, "--i": i }, h("a", { href: lien }, h("i.case", { "aria-hidden": "true" }, fait ? icone("coche") : null), h("span", null, texte), fait ? h("span.pour-lecteur", null, t("fait")) : null)))),
		scellee ? h("i", { class: "sceau" + (neuve ? " tombe" : ""), role: "img", "aria-label": t("Séance scellée") }, icone("etoile")) : null);
	boite.classList.toggle("scellee", scellee);
	if (neuve) { garde.ecrire("sceau", jour()); setTimeout(() => eclat(boite.querySelector(".sceau"), "#c9303a", 30), 620); }
}

export function ouvrir(scene) {
	const titre = h("canvas.titre", { "aria-hidden": "true" });
	const suite = h(".suite");
	const boite = h("section.seance.plaque");
	brancher();
	actif = true;
	document.body.classList.add("planete-active");
	monde.dormir(false);
	if (monde.auSol()) monde.poser("accueil");
	else if (etat.suite.id) monde.cadrer(etat.suite.id.split("/")[0]);
	else monde.poser("accueil");
	scene.append(h(".accueil", null,
		h(".accueil-texte", null, h("h1.pour-lecteur", null, "Atlas des fous"), titre, h("span.beta", null, "BÊTA"), suite, boite, h("nav.portes", { "aria-label": t("Aller vers") },
			[["librairie", "livres", t("La librairie des fous")], ["trophees", "trophee", t("Salle des trophées des fous")]].map(([ou, dessin, nom]) => h("a.touche.fine", { href: "#/" + ou }, icone(dessin), nom))))));
	const arreter = grandTitre(titre, [{ texte: "ATLAS" }, { texte: "DES FOUS", part: .62, filets: true }]);
	const relief_ = relief(suite, 7);

	const peindreSuite = () => {
		const n = notion(etat.suite.id), m = n && module(n.module);
		const nom = h("strong", null, n ? n.titre : t("Choisir mon premier module"));
		vider(relief_,
			h("p", null, n ? `${m.nom} · ${n.groupe}` : t("Aucun module installé")),
			nom,
			h("a.touche.or", { href: n ? adresseNotion(n) : "#/librairie" }, n ? (n.etat === 1 ? t("Continuer") : t("Commencer")) : t("Ouvrir la librairie"), icone("droite")));
		dechiffrer(nom, n ? n.titre : t("Choisir mon premier module"), 420);
	};
	const peindreSeance = async () => { const s = await api("stats"); if (s.bien && boite.isConnected) seance(boite, s); };
	peindreSuite();
	peindreSeance();
	peindreReperes();
	const oublier = monde.ecouter(placer);
	let avant = etat.suite.id;

	return {
		maj() {
			peindreReperes();
			if (avant !== etat.suite.id) { avant = etat.suite.id; peindreSuite(); }
			peindreSeance();
		},
		fermer() {
			actif = false;
			document.body.classList.remove("planete-active");
			viser(null);
			oublier();
			arreter();
			vider(reperes);
		},
		touche(e) {
			if (e.key === "ArrowLeft" || e.key === "ArrowRight") { monde.pousser(e.key === "ArrowLeft" ? -1 : 1); return true; }
			return false;
		}
	};
}
