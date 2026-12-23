import { h, t, accord, tirer, doux, icone, vider, garde } from "./outils.js";
import { etat, installes, progres, module, notion, adresseNotion, etoiles, api } from "./donnees.js";
import { monde } from "./monde.js";
import { poussiere, scribe, dechiffrer, relief, eclat } from "./effets.js";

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

function placer() {
	const bas = innerWidth > 820 ? innerHeight : innerHeight * .2;
	for (const r of reperes.children) {
		const p = monde.projeter(r.dataset.id);
		if (!p) continue;
		const visible = p.y > bas ? 0 : Math.min(1, Math.max(0, p.devant * 5));
		r.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`;
		r.style.opacity = visible;
		r.style.pointerEvents = visible > .3 ? "auto" : "none";
	}
}

function peindreReperes() {
	vider(reperes, installes().map((m) => {
		const p = progres(m.id);
		return h("a.repere", {
			href: "#/ciel/" + m.id, "data-id": m.id, "--c": m.couleur || "var(--accent)",
			"aria-label": t("Plonger dans {0}, {1}", m.nom, etoiles(p)),
			onpointerenter: () => viser(m.id), onpointerleave: () => viser(null),
			onfocus: () => { viser(m.id); monde.montrer(m.id); }, onblur: () => { viser(null); monde.relacher(); }
		}, h("i.tige"), h("span.etiquette", null, h("b", null, m.nom), h("small", null, etoiles(p))));
	}));
}

const jour = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-"); };

function seance(boite, stats) {
	const n = stats.exemple ? {} : { liens: stats.liens.at(-1), vues: stats.vues.at(-1), defis: stats.defis.at(-1), minutes: stats.minutes.at(-1) };
	const reste = etat.defis.find((d) => d.ouvert && d.etat !== 2);
	const aSuivre = notion(etat.suite.id);
	const taches = [
		[t("Ouvrir un lien"), n.liens > 0 || n.vues > 0, aSuivre ? adresseNotion(aSuivre) : "#/librairie"],
		[t("Allumer une étoile"), n.vues > 0, aSuivre ? adresseNotion(aSuivre) : "#/librairie"],
		reste || n.defis > 0 ? [t("Réparer un bout de la machine"), n.defis > 0, "#/defis"] : [t("Rester dix minutes"), n.minutes >= 10, "#/stats"]
	];
	const faites = taches.filter((x) => x[1]).length, scellee = faites === 3, neuve = scellee && garde.lire("sceau") !== jour();
	vider(boite,
		h(".seance-tete", null, h("h2", null, t("Ta séance du jour")), h("small", null, `${faites}/3`)),
		h("ul", null, taches.map(([texte, fait, lien], i) => h("li", { class: fait ? "faite" : null, "--i": i }, h("a", { href: lien }, h("i.case", { "aria-hidden": "true" }, fait ? icone("coche") : null), h("span", null, texte), fait ? h("span.pour-lecteur", null, t("fait")) : null)))),
		scellee ? h("i", { class: "sceau" + (neuve ? " tombe" : ""), role: "img", "aria-label": t("Séance scellée") }, icone("etoile")) : null);
	boite.classList.toggle("scellee", scellee);
	if (neuve) { garde.ecrire("sceau", jour()); setTimeout(() => eclat(boite.querySelector(".sceau"), "#c9303a", 30), 620); }
}

function phrase() {
	const zones = installes(), total = etat.notions.length, faits = etat.notions.filter((n) => n.etat === 2).length;
	if (!zones.length) return t("Ta planète est encore vierge. Installe un premier module, et une zone s'allume.");
	if (!faits) return t("Fais tourner la planète, choisis une zone, et plonge dedans.");
	if (faits === total) return t("Toutes tes étoiles brillent. Il est temps d'ouvrir une nouvelle zone.");
	const m = module((etat.suite.id || "").split("/")[0]);
	const reste = m ? progres(m.id).total - progres(m.id).faits : total - faits;
	return m ? accord(reste, "Te revoilà. Encore {0} étoile à allumer dans ", "Te revoilà. Encore {0} étoiles à allumer dans ") + `« ${m.nom} ».` : accord(total - faits, "Encore {0} étoile à allumer.", "Encore {0} étoiles à allumer.");
}

export function ouvrir(scene) {
	const titre = h("canvas.titre", { "aria-hidden": "true" });
	const mot = h("p.scribe");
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
		h(".accueil-texte", null, h("h1.pour-lecteur", null, "Atlas des fous"), titre, h("span.beta", null, "BÊTA"), mot, suite, boite),
		h("p.geste", { "aria-hidden": "true" }, doux() ? "" : t("Attrape la planète, lance-la, clique pour plonger"))));
	const arreter = poussiere(titre, ["lATLAS", "DES FOUS"]);
	setTimeout(() => scribe(mot, phrase()), 700);
	const relief_ = relief(suite, 7);

	const peindreSuite = () => {
		const n = notion(etat.suite.id), m = n && module(n.module);
		const nom = h("strong", null, n ? n.titre : t("Choisir mon premier module"));
		vider(relief_,
			h("p", null, n ? `${m.nom} · ${n.groupe}` : t("Tout commence ici")),
			nom,
			h("a.touche.or", { href: n ? adresseNotion(n) : "#/librairie" }, n ? (n.etat === 1 ? t("Continuer") : t("Commencer")) : t("Ouvrir la librairie"), icone("droite")));
		dechiffrer(nom, n ? n.titre : t("Choisir mon premier module"), 420);
	};
	const peindreSeance = async () => { const s = await api("stats"); if (s.bien && boite.isConnected) seance(boite, s); };
	peindreSuite();
	peindreSeance();
	peindreReperes();
	const oublier = monde.ecouter(placer);
	let avant = etat.suite.id, zones = installes().length;

	return {
		maj() {
			peindreReperes();
			if (zones !== installes().length) { zones = installes().length; scribe(mot, phrase()); }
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
