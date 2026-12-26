import { h, t, icone, vider, borne, attendre, calme, chiffre } from "./outils.js";
import { etat, agir, api, module, installe, sonder, relire, NIVEAUX } from "./donnees.js";
import { monde } from "./monde.js";
import { grandTitre } from "./titre.js";
import { eclat } from "./effets.js";
import { teintes, explication } from "./reglages.js";
import { disque, mo } from "./disque.js";
import { fermer as ranger, liberer } from "./panneaux.js";
import { lireCharte, regles, signature, signer } from "./charte.js";

const AUTRES = ["barre", "scene", "coin", "reperes", "voile"];
let boite = null;
export const enGuide = () => !!boite;

export async function guide(premier = false) {
	if (boite) return;
	const [{ questions = [] }, lue] = await Promise.all([api("quiz"), lireCharte()]);
	const reponses = new Map(), chemin = [];
	const fond = h(".guide", { role: "dialog", "aria-modal": "true", "aria-label": t("Le guide du début") }), carte = h("section.guide-carte.plaque"), points = h("ol.guide-points"), tete = h("canvas.titre", { "aria-hidden": "true" });
	let etape = 0, ici = questions[0]?.id || "", arreter = () => {}, peintres = [], bloque = false, montree = 0;
	ranger();
	boite = fond;
	AUTRES.forEach((id) => { document.getElementById(id).inert = true; });
	document.body.classList.add("guide-ouvert");
	fond.append(tete, carte, points);
	if (etat.toutOuvert || !premier) fond.append(h("button.touche.fine.guide-passer", { type: "button", onclick: () => passer() }, t("Tout passer"), icone("droite")));
	document.body.append(fond);

	const fermer = () => {
		arreter();
		document.removeEventListener("langue", refaire);
		document.removeEventListener("teinte", repeindre);
		removeEventListener("keydown", touche, true);
		AUTRES.forEach((id) => { document.getElementById(id).inert = false; });
		document.body.classList.remove("guide-ouvert");
		fond.classList.add("part");
		boite = null;
		liberer();
		setTimeout(() => fond.remove(), calme() ? 0 : 420);
	};
	const passer = async () => {
		if (premier) { await api("guide", { gouts: "" }); await relire(); }
		fermer();
	};
	const repeindre = () => peintres.forEach((f) => f());
	const refaire = async () => { Object.assign(lue, await lireCharte()); montrer(0); };

	const cartes = (liste, actuel, poser) => {
		const zone = h(".guide-choix", { role: "radiogroup" });
		vider(zone, liste.map(([cle, dessin, nom, note]) => h("button.guide-option", { type: "button", role: "radio", "aria-checked": actuel() === cle, onclick: () => poser(cle) }, dessin ? icone(dessin) : null, h("span", null, h("b", null, nom), note ? h("small", null, note) : null))));
		return zone;
	};
	const pied = (suite, nom = t("Continuer"), retour = etape > 0) => h("footer", null, retour ? h("button.touche.fine", { type: "button", "data-retour": "", onclick: () => reculer() }, icone("gauche"), t("Retour")) : h("span"), suite ? h("button.touche.or", { type: "button", "data-suite": "", onclick: (e) => { if (e.timeStamp - montree > 260) suite(e); } }, nom, icone("droite")) : null);

	function reculer() {
		if (ETAPES[etape] === pageQuestions && chemin.length) { ici = chemin.pop(); montrer(-1); return; }
		if (etape) { etape--; montrer(-1); }
	}
	const avancer = () => { etape++; montrer(1); };

	const pageLangue = () => [
		h("h2", null, "Français, English"),
		cartes([["fr", null, "Français", "Les menus en français"], ["en", null, "English", "Menus in English, lessons in French"]], () => etat.reglages.langue, async (v) => { if (v !== etat.reglages.langue) await agir("reglage", { cle: "langue", valeur: v }); avancer(); }),
		pied(avancer)];

	const pageLieu = () => [
		h("h2", null, t("Où veux-tu l'ouvrir ?")),
		h("p", null, t("Quand tu écris adf dans ton terminal. Tu pourras changer dans les réglages.")),
		cartes([["web", "planete", t("Dans le navigateur"), t("Cette page s'ouvre toute seule.")], ["terminal", "clavier", t("Dans le terminal"), t("Tout au clavier. « adf web » ouvre cette page.")]], () => etat.reglages.interface === 1 ? "web" : "terminal", async (v) => { await agir("reglage", { cle: "interface", valeur: v }); avancer(); }),
		pied(avancer)];

	const pageCharte = () => {
		const signee = !!etat.reglages.charte, place = h(".guide-charte", null, signee ? [signature().feuille] : [h("p", null, lue.debut), regles(lue.regles)]);
		const suite = pied(async (e) => {
			if (signee) { avancer(); return; }
			const bas = e.currentTarget.closest("footer");
			bas.inert = bloque = true;
			const bon = await signer(place);
			await attendre(700);
			bloque = false;
			bon ? avancer() : montrer(0);
		}, signee ? t("Continuer") : t("Je signe"));
		return [h("h2", null, t("La charte des fous")), place, suite];
	};

	const pageCouleurs = () => [h("h2", null, t("Choisis tes couleurs")), teintes(peintres), pied(avancer)];

	const pageQuestions = () => {
		const q = questions.find((x) => x.id === ici), faites = chemin.length, total = faites + q.reste, choisies = reponses.get(q.id) || new Set();
		let pris = false;
		reponses.set(q.id, choisies);
		const suivre = async () => {
			if (pris || !choisies.size) return;
			pris = true;
			chemin.push(q.id);
			const suite = q.choix[q.plusieurs ? 0 : [...choisies][0]].suite;
			if (suite !== "fin" && questions.some((x) => x.id === suite)) { ici = suite; montrer(1); return; }
			const gouts = chemin.flatMap((id) => [...reponses.get(id)].sort((a, b) => a - b).map((i) => questions.find((x) => x.id === id).choix[i].gouts)).filter(Boolean).join(" ");
			await api("guide", { gouts });
			await relire();
			ici = chemin.pop();
			avancer();
		};
		const suite = pied(suivre), bouton = suite.querySelector("[data-suite]");
		bouton.disabled = !choisies.size;
		const zone = h(".guide-reponses", { role: q.plusieurs ? "group" : "radiogroup", "aria-label": q.texte }, q.choix.map((c, i) => h("button", { type: "button", role: q.plusieurs ? "checkbox" : "radio", "aria-checked": choisies.has(i), onclick: (e) => {
			if (!q.plusieurs) choisies.clear();
			choisies.has(i) ? choisies.delete(i) : choisies.add(i);
			[...zone.children].forEach((b, k) => b.setAttribute("aria-checked", choisies.has(k)));
			bouton.disabled = !choisies.size;
			if (!q.plusieurs) { bloque = true; e.currentTarget.classList.add("prise"); setTimeout(() => { bloque = false; suivre(); }, calme() ? 0 : 230); }
		} }, h("i.case", { "aria-hidden": "true" }, icone("coche")), c.texte)));
		return [h("p.guide-compte", null, h("span.jauge", null, h("i", { pose: { transform: `scaleX(${faites / total})` } })), `${faites + 1} / ${total}`), h("h2", null, q.texte), q.plusieurs ? h("p", null, t("Plusieurs réponses possibles.")) : null, zone, suite];
	};

	const pageDonnees = () => {
		const toile = h("canvas", { "aria-hidden": "true" });
		setTimeout(() => disque(toile, { part: etat.place / etat.limite, cote: 48 }), 40);
		return [h("h2", null, t("Tes données restent chez toi")), h(".guide-donnees", null, explication(), h("figure", null, toile, h("figcaption", null, h("b", null, mo(etat.place)), h("p", null, t("C'est la place utilisée pour l'instant."))))), h("p", null, t("Le dossier :"), " ", h("code", null, etat.dossier)), pied(avancer)];
	};

	const pageModule = () => {
		const l = etat.conseils.map(module).filter(Boolean), prets = [...l.filter((m) => m.etat === "pret" || installe(m)), ...etat.modules.filter((m) => m.genre === "cursus" && (m.etat === "pret" || installe(m)) && !l.includes(m))].slice(0, 3), suite = l.filter((m) => m.etat === "bientot").slice(0, 3);
		const finir = (vers) => { fermer(); location.hash = vers; };
		const prendre = async (m, e) => {
			const b = e.currentTarget;
			if (installe(m)) { eclat(b, m.couleur, 40); await attendre(320); finir("#/ciel/" + m.id); return; }
			const r = await api("installer", { id: m.id });
			if (!r.bien) { b.querySelector("small").textContent = r.message || t("L'installation n'a pas pu commencer."); return; }
			carte.querySelectorAll("button").forEach((x) => { x.disabled = true; });
			b.classList.add("travaille");
			sonder(200);
			const suivre = async () => {
				const c = etat.chantier;
				if (c.id !== m.id || !c.fini) { b.style.setProperty("--p", borne(c.id === m.id ? c.etape : 0, 0, 3) / 3); setTimeout(suivre, 100); return; }
				await relire();
				if (c.rate) { montrer(0); carte.querySelector(".guide-erreur").textContent = c.message; return; }
				eclat(b, m.couleur, 50);
				await attendre(420);
				finir("#/ciel/" + m.id);
			};
			suivre();
		};
		return [h("h2", null, t("Ton premier module")), h("ol.guide-chemin", { "aria-label": t("Comment ça marche ?") }, [["livres", t("Tu lis"), t("les meilleurs liens d'une notion")], ["drapeau", t("Tu essaies"), t("avec un défi ou un projet")], ["sablier", t("Tu valides"), t("avec une épreuve, pour de vrai")]].map(([dessin, un, deux]) => h("li", null, icone(dessin), h("span", null, h("b", null, un), h("small", null, deux))))), h("p", null, t("D'après tes réponses. Il s'installe tout de suite, et tu peux le retirer quand tu veux.")),
			h(".guide-modules", null, prets.map((m) => h("button.guide-module", { type: "button", "--c": m.couleur || "var(--accent)", onclick: (e) => prendre(m, e) }, h("i.niveau"), h("b", null, m.nom), h("p", null, m.description), h("small", null, installe(m) ? t("installé") : [m.niveau ? t(NIVEAUX[m.niveau]) : "", mo(m.taille)].filter(Boolean).join(" · "))))),
			h("p.guide-erreur", { role: "alert" }),
			suite.length ? h("p.guide-bientot", null, t("Bientôt, pour toi :"), " ", suite.map((m) => m.nom).join(", ")) : null,
			h("footer", null, h("button.touche.fine", { type: "button", "data-retour": "", onclick: () => reculer() }, icone("gauche"), t("Retour")), h("button.touche.or", { type: "button", "data-suite": "", onclick: () => finir("#/librairie") }, t("Voir toute la librairie"), icone("livres")))];
	};

	const PAGES = [
		[pageLangue, "accueil", () => t("Langue")],
		premier && etat.reglages.interface === 1 ? null : [pageLieu, "petit", () => t("Ouverture")],
		lue.bien ? [pageCharte, "horizon", () => t("Charte")] : null,
		[pageCouleurs, "accueil", () => t("Couleurs")],
		questions.length ? [pageQuestions, "petit", () => t("Toi")] : null,
		[pageDonnees, "horizon", () => t("Données")],
		[pageModule, "accueil", () => t("Module")]
	].filter(Boolean);
	const ETAPES = PAGES.map((p) => p[0]), NOMS = () => PAGES.map((p) => p[2]());

	function montrer(sens) {
		peintres = [];
		montree = performance.now();
		const page = ETAPES[etape]();
		fond.dataset.etape = etape;
		vider(carte, page);
		vider(points, NOMS().map((nom, i) => h("li", { class: i < etape ? "passee" : null, "aria-current": i === etape ? "step" : null }, h("i"), nom)));
		if (sens && !calme()) carte.animate([{ opacity: 0, transform: `translateX(${sens * 34}px)` }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.2,.8,.2,1)" });
		(carte.querySelector('[aria-checked="true"]') || carte.querySelector(".guide-reponses button, .guide-module, [data-suite]"))?.focus({ preventScroll: true });
		monde.aller(PAGES[etape][1], 1.6);
	}

	function touche(e) {
		if (e.ctrlKey || e.metaKey || e.altKey) return;
		const l = [...fond.querySelectorAll("button:not(:disabled)")], i = l.indexOf(document.activeElement);
		if (e.key === "Tab") { e.preventDefault(); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length]?.focus(); return; }
		const sens = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
		if (sens) { e.preventDefault(); l[borne(i + sens, 0, l.length - 1)]?.focus(); }
		else if (e.key === "Escape") { e.preventDefault(); if (!premier && !etape) fermer(); else if (!bloque) reculer(); }
		else if (e.key === "Enter" && document.activeElement?.getAttribute("role") === "checkbox") { e.preventDefault(); carte.querySelector("[data-suite]:not(:disabled)")?.click(); }
		else if (chiffre(e)) { const r = carte.querySelectorAll(".guide-reponses button, .guide-option, .guide-module")[chiffre(e) - 1]; if (r) { e.preventDefault(); r.focus(); r.click(); } }
		e.stopPropagation();
	}

	addEventListener("keydown", touche, true);
	document.addEventListener("langue", refaire);
	document.addEventListener("teinte", repeindre);
	arreter = grandTitre(tete, [{ texte: "ATLAS" }, { texte: "DES FOUS", part: .62, filets: true }]);
	montrer(1);
}
