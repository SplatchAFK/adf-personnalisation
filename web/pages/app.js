import { h, t, vider, attendre, accorderHumeur, icone, garde, poserMots, systemeCalme, calme, chiffre } from "./outils.js";
import { etat, prendreCle, relire, sonder, ecouter, api, zoneDe, installes, quandPerdu } from "./donnees.js";
import { monde } from "./monde.js";
import * as accueil from "./accueil.js";
import * as ciel from "./ciel.js";
import * as cartes from "./cartes.js";
import * as librairie from "./librairie.js";
import * as ctf from "./ctf.js";
import * as parcours from "./parcours.js";
import * as tuteur from "./tuteur.js";
import * as profil from "./profil.js";
import * as crypte from "./crypte.js";
import * as jours from "./jours.js";
import * as testeur from "./testeur.js";
import * as projets from "./projets.js";
import * as stats from "./stats.js";
import * as trophees from "./trophees.js";
import * as styles from "./styles.js";
import * as home from "./home.js";
import * as epreuves from "./epreuves.js";
import * as charte from "./charte.js";
import * as competences from "./competences.js";
import { styler } from "./style.js";
import * as panneaux from "./panneaux.js";
import { reglages } from "./reglages.js";
import { guide, enGuide } from "./guide.js";
import { aiderSafari } from "./mac.js";

const scene = document.getElementById("scene");
const barre = document.getElementById("barre"), sous = document.getElementById("sous");
const VUES = { "": accueil, librairie, ciel, cartes, parcours, tuteur, competences, profil, defis: jours, ctf, defi: crypte, testeur, projet: projets, jour: projets, dossier: projets, epreuve: projets, epreuves, stats, trophees, styles, home, charte };
const ONGLETS = [["", "planete", "Planète"], ["librairie", "livres", "Librairie"], ["defis", "drapeau", "Défis"], ["epreuves", "sablier", "Épreuves"], ["trophees", "trophee", "Trophées"], ["parcours", "etoile", "Mon parcours"]];
const SOUS = {
	defis: [["defis", "plume", "Aujourd'hui"], ["ctf", "drapeau", "CTF"], ["testeur", "marteau", "Le Testeur"], ["home", "maison", "Home des fous"]],
	parcours: [["parcours", "etoile", "Ma carte"], ["tuteur", "aide", "Le tuteur"], ["competences", "eclair", "Compétences"], ["profil", "tete", "Mon profil"], ["stats", "courbe", "Mes stats"]]
};
let lance = false, courante = null, nomCourant = null, tour = 0, glisse, cloche, liens = [];

const lire = () => {
	const [nom, ...args] = location.hash.replace(/^#\/?/, "").split("/").map((x) => { try { return decodeURIComponent(x); } catch { return ""; } });
	return [nom in VUES ? nom : "", args.filter((a) => a !== "")];
};

const PARENTS = { home: "defis", epreuve: "epreuves", styles: "", ctf: "defis", testeur: "defis", stats: "parcours", tuteur: "parcours", competences: "parcours", profil: "parcours", defi: "ctf", jour: "defis", projet: "testeur", dossier: "testeur", cartes: "parcours", ciel: "parcours" };
const onglet = (nom) => { while (nom in PARENTS) nom = PARENTS[nom]; return nom; };
const sousOnglet = (nom, liste) => { while (nom && !liste.some(([n]) => n === nom)) nom = PARENTS[nom]; return nom; };

function peindreBarre() {
	glisse = h("i.glisse", { "aria-hidden": "true" });
	liens = ONGLETS.map(([nom, dessin, texte], i) => h("a.onglet", { href: "#/" + nom, "data-nom": nom, "aria-keyshortcuts": i + 1 }, icone(dessin), h("span", null, t(texte))));
	const outil = (nom, dessin, texte, touche, action) => h("button.rond", { type: "button", "aria-label": texte, "data-bulle": texte, "data-touche": touche, "data-nom": nom, onclick: action }, icone(dessin));
	cloche = outil("depeches", "cloche", t("Notifications"), "N", () => panneaux.depeches());
	vider(barre,
		h("a.marque", { href: "#/", "aria-label": t("Atlas des fous, version {0} bêta", etat.numero) }, h("b", null, "ADF"), h("small", null, `${etat.numero} ${t("bêta")}`)),
		h("nav.onglets", { "aria-label": t("Écrans") }, glisse, liens),
		h(".outils", null,
			outil("home", "clavier", t("Ton Home et son terminal"), "T", () => { location.hash = "#/home"; }),
			outil("recherche", "loupe", t("Rechercher"), "/", () => panneaux.recherche()),
			cloche,
			outil("reglages", "roue", t("Réglages"), "R", () => reglages())));
	document.getElementById("version").textContent = t("Atlas des fous, version {0} bêta", etat.numero);
	sonner();
	placerGlisse();
}

function peindreSous() {
	const liste = SOUS[onglet(nomCourant)], ici = liste && sousOnglet(nomCourant, liste);
	document.body.classList.toggle("a-sous", !!liste);
	sous.hidden = !liste;
	vider(sous, liste ? liste.map(([nom, dessin, texte]) => h("a", { href: "#/" + nom, "aria-current": nom === ici ? "page" : null }, icone(dessin), h("span", null, t(texte)))) : null);
}

function sonner() {
	const neufs = etat.avis.filter((a) => !a.lu).length, texte = neufs ? t("Notifications, {0} à lire", neufs) : t("Notifications");
	if (cloche.dataset.neufs === String(neufs)) return;
	cloche.dataset.neufs = neufs;
	cloche.dataset.bulle = texte;
	cloche.setAttribute("aria-label", texte);
	vider(cloche, icone("cloche"), neufs ? h("b.badge", null, neufs > 9 ? "9+" : neufs) : null);
}

function placerGlisse() {
	const ici = liens.find((l) => l.dataset.nom === onglet(nomCourant));
	liens.forEach((l) => { l === ici ? l.setAttribute("aria-current", "page") : l.removeAttribute("aria-current"); });
	if (!ici || !glisse) return;
	glisse.style.transform = `translateX(${ici.offsetLeft}px)`;
	glisse.style.width = ici.offsetWidth + "px";
}
addEventListener("resize", placerGlisse);

function habiller() {
	const r = document.documentElement, clarte = (c) => [1, 3, 5].reduce((a, i) => a + parseInt(c.slice(i, i + 2), 16), 0);
	const choisi = etat.palette[0], cave = ["ciel", "defi", "trophees"].includes(nomCourant);
	const p = cave && clarte(choisi.fond) > 380 ? etat.themes.find((x) => clarte(x.fond) < 380) || choisi : choisi;
	["fond", "panneau", "choisi", "bord", "clair", "doux", "accent", "bien", "alerte"].forEach((c) => r.style.setProperty("--" + c, p[c]));
	const sombre = clarte(p.fond) < 380;
	r.style.setProperty("--sur", clarte(p.accent) < 330 ? "#fff4e0" : "#1b1106");
	r.dataset.nuit = sombre ? "oui" : "non";
	r.lang = etat.reglages.langue;
	accorderHumeur(etat.reglages.animations);
	monde.regler(etat.reglages, p);
	monde.poserZones(installes().map(zoneDe));
	r.classList.toggle("sans-planete", etat.reglages.decor !== 0);
	styler();
	document.dispatchEvent(new Event("teinte"));
}

export async function aller() {
	const [nom, args] = lire();
	if (nom === "ciel" && !args.length) { location.replace("#/parcours"); return; }
	panneaux.fermer();
	if (courante && nomCourant === nom && courante.args && courante.args(args)) return;
	const moi = ++tour;
	const plonge = nomCourant === "" && nom === "ciel";
	if (courante) {
		courante.fermer && courante.fermer();
		scene.classList.add(plonge ? "traverse" : "part");
		if (plonge && etat.modules.some((m) => m.id === args[0])) monde.plonger(args[0]);
		await attendre(plonge ? 420 : 170);
		if (moi !== tour) return;
	}
	scene.classList.remove("part", "traverse", "deja");
	vider(scene);
	scene.scrollTop = 0;
	nomCourant = nom;
	document.body.dataset.vue = nom || "accueil";
	habiller();
	placerGlisse();
	peindreSous();
	courante = VUES[nom].ouvrir(scene, args, nom);
	panneaux.concentrer(["defi", "cartes", "jour", "epreuve"].includes(nom));
	const titre = scene.querySelector("h1");
	document.title = titre && nom ? `${titre.getAttribute("aria-label") || titre.textContent} · Atlas des fous` : "Atlas des fous";
	if (moi > 1) scene.focus({ preventScroll: true });
}

addEventListener("hashchange", () => {
	if (location.hash.startsWith("#cle=")) location.reload();
	else if (lance) aller();
});

const VIM = { h: "ArrowLeft", j: "ArrowDown", k: "ArrowUp", l: "ArrowRight" };

addEventListener("keydown", (e) => {
	if (e.ctrlKey || e.metaKey || e.altKey || enGuide()) return;
	const ecrit = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
	if (etat.reglages.touches === 1 && !ecrit && VIM[e.key]) {
		e.preventDefault();
		e.stopImmediatePropagation();
		e.target.dispatchEvent(new KeyboardEvent("keydown", { key: VIM[e.key], bubbles: true, cancelable: true }));
		return;
	}
	if (e.key === "Escape") {
		if (panneaux.ouvert()) { panneaux.quitter(); return; }
		if (panneaux.fermer()) return;
		if (ecrit && e.target.type !== "range") e.target.blur();
		else if (courante && courante.touche && courante.touche(e)) return;
		else if (nomCourant === "ctf" && lire()[1].length) location.hash = "#/ctf";
		else if (nomCourant) location.hash = "#/" + (PARENTS[nomCourant] || "");
		return;
	}
	if (ecrit || panneaux.ouvert()) return;
	if (courante && courante.touche && courante.touche(e)) { e.preventDefault(); return; }
	const rang = ONGLETS[chiffre(e) - 1];
	if (rang) location.hash = "#/" + rang[0];
	else if (e.key === "/") { e.preventDefault(); panneaux.recherche(); }
	else if (e.key === "?") panneaux.aide();
	else if (e.key.toLowerCase() === "n") panneaux.depeches();
	else if (e.key.toLowerCase() === "t") location.hash = "#/home";
	else if (e.key.toLowerCase() === "r") reglages();
});

let actif = 0, secondes = 0;
["pointermove", "keydown", "wheel", "touchstart"].forEach((n) => addEventListener(n, () => { actif = performance.now(); }, { passive: true, capture: true }));
setInterval(() => {
	if (document.hidden || performance.now() - actif > 90000) return;
	secondes += 15;
	if (secondes >= 60) { secondes = 0; api("temps", { secondes: 60 }); }
}, 15000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) sonder(); });

function coupure(raison) {
	document.getElementById("coupure")?.remove();
	if (!raison) return;
	document.body.append(h(".coupure", { id: "coupure", role: "alert" }, h(".plaque", null,
		h("h2", null, raison === "cle" ? t("Cette page n'a plus sa clé") : t("L'outil est fermé")),
		h("p", null, raison === "cle" ? t("L'outil en crée une neuve à chaque lancement. Rouvre la page depuis ton terminal :") : t("Rien n'est perdu, tout est enregistré. Relance-le dans ton terminal :")),
		h("code", null, "adf web"))));
}

async function langue() {
	const l = etat.reglages.langue;
	if (l === "fr") poserMots(null);
	else try { poserMots(await (await fetch(`langues/${l}.json`)).json()); } catch { poserMots(null); }
	document.documentElement.lang = l;
	document.dispatchEvent(new Event("langue"));
}

async function demarrer() {
	accorderHumeur(0);
	quandPerdu(coupure);
	document.documentElement.classList.toggle("sans-monde", !monde.demarrer(document.getElementById("monde")));
	if (!prendreCle()) { coupure("cle"); return; }
	if (!await relire()) return;
	let parle = etat.reglages.langue;
	await langue();
	habiller();
	peindreBarre();
	panneaux.preparer();
	ecouter(async () => {
		habiller();
		if (etat.reglages.langue !== parle) {
			parle = etat.reglages.langue;
			await langue();
			peindreBarre();
			peindreSous();
			panneaux.preparer();
			if (courante) { courante.fermer && courante.fermer(); courante = null; }
			aller();
			return;
		}
		sonner();
		panneaux.maj();
		scene.classList.add("deja");
		if (courante && courante.maj) courante.maj();
	});
	document.documentElement.classList.add("pret");
	lance = true;
	if (/^#?\/?$/.test(location.hash) && etat.reglages.depart) history.replaceState(null, "", etat.reglages.depart === 1 ? "#/librairie" : "#/parcours");
	aller();
	if (!etat.reglages.accueilli) guide(true);
	sonder(1500);
	if (systemeCalme() && calme() && !garde.lire("prevenu")) {
		garde.ecrire("prevenu", "1");
		panneaux.depeche({ genre: "info", texte: t("Ton ordinateur demande moins de mouvement : les animations sont coupées."), action: [t("Montrer"), () => { garde.ecrire("forcer", "1"); accorderHumeur(); aller(); }] });
	}
}
aiderSafari();
demarrer();
