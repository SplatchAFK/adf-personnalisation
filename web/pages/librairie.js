import { h, t, borne, graine, vider, icone, accord, calme } from "./outils.js";
import { etat, module, progres, etoiles, agir, api, sonder, notionsDe, relire, installe as present } from "./donnees.js";
import { monde } from "./monde.js";
import { dechiffrer, maintenir, eclat, filer } from "./effets.js";
import { depeche } from "./panneaux.js";

const ETAPES = ["Téléchargement", "Vérification", "Rangement"];
const NIVEAUX = ["", "Débutant", "Intermédiaire", "Avancé"];
const SECTIONS = [["module", "Modules"], ["projet", "Projets"]];
let section = "module";
const derniers = { module: { domaine: 0, id: "" }, projet: { domaine: 0, id: "" } };

const sectionDe = (m) => m.genre === "projet" ? "projet" : "module";
const tous = () => etat.modules.filter((m) => m.genre !== "interface" && sectionDe(m) === section);
const cleDe = (m) => section === "projet" ? m.domaine : m.domaine + "/" + m.rayon;
const livresDe = (cle) => tous().filter((m) => cleDe(m) === cle);
const domaines = () => [...new Set(tous().map(cleDe))].sort((a, b) => rangDe(a) - rangDe(b));
const familles = () => [...new Set(tous().map((m) => m.domaine))];
const rangDe = (cle) => familles().indexOf(cle.split("/")[0]);
const nomDe = (cle) => cle.split("/")[1] || cle.split("/")[0];

export function ouvrir(scene, [voulu]) {
	if (module(voulu)) section = sectionDe(module(voulu));
	let liste = domaines();
	let choisi = module(voulu) || module(derniers[section].id) || livresDe(liste[derniers[section].domaine] || liste[0])[0];
	let domaine = Math.max(0, liste.indexOf(cleDe(choisi)));
	let chantier = 0, fini = false;
	const rayons = h("nav.rayons", { "aria-label": t("Domaines") });
	const etagere = h(".etagere", { role: "listbox", "aria-label": t("Modules"), "aria-orientation": "horizontal" });
	const fiche = h("section.fiche", { "aria-live": "polite" });
	const titre = h("h2.nom-rayon");
	const place = h("p.place");
	const sections = h(".sections", { role: "group", "aria-label": t("Sections") });
	const racine = h(".librairie", null, h("header", null, h("h1", null, t("La librairie des fous")), sections, place), rayons, h(".salle", null, titre, etagere), fiche);
	scene.append(racine);
	monde.poser(document.documentElement.dataset.nuit === "non" ? "horizon" : "cote");

	function peindreRayons() {
		vider(sections, SECTIONS.map(([cle, nom]) => h("button", { type: "button", "aria-pressed": cle === section, onclick: () => changer(cle) }, t(nom))));
		vider(rayons, liste.flatMap((d, i) => {
			const famille = d.split("/")[0], seule = liste.filter((x) => x.split("/")[0] === famille).length < 2;
			const tete = !seule && (!i || liste[i - 1].split("/")[0] !== famille) ? [h("h3", null, famille)] : [];
			const l = livresDe(d), la = l.filter(present).length, prets = l.filter((m) => m.etat === "pret").length;
			return [...tete, h("button", { type: "button", class: seule ? "seule" : null, "aria-current": i === domaine ? "true" : null, onclick: () => rayon(i) }, h("span", null, nomDe(d)), h("small", null, la ? icone("etoile") : null, la || "", prets ? h("b", null, accord(prets, "{0} prêt", "{0} prêts")) : null))];
		}));
		const ko = etat.place, mo = (n) => n >= 1024 ? t("{0} Mo", (n / 1024).toFixed(1).replace(".", etat.reglages.langue === "fr" ? "," : ".")) : t("{0} Ko", n);
		place.textContent = t("{0} utilisés sur {1}", mo(ko), mo(etat.limite));
	}

	function gonfler(x) {
		const livres = [...etagere.children];
		livres.forEach((l) => {
			const r = l.getBoundingClientRect(), d = x == null ? 9e9 : Math.abs(r.left + r.width / 2 - x);
			l.style.setProperty("--g", 1 + 1.15 * Math.exp(-d * d / 9000) + (l.dataset.id === choisi.id ? 1.1 : 0));
		});
	}

	function peindreEtagere(neuf) {
		dechiffrer(titre, nomDe(liste[domaine]));
		vider(etagere, livresDe(liste[domaine]).map((m, i) => {
			const g = graine(m.id);
			return h("button.livre", {
				type: "button", role: "option", "data-id": m.id, "data-etat": m.etat, "aria-selected": m.id === choisi.id ? "true" : "false", tabindex: m.id === choisi.id ? 0 : -1,
				"--c": m.couleur || "var(--choisi)", "--i": i, "--ht": 78 + (g % 23) + "%", "data-reliure": g % 4,
				"aria-label": `${m.nom}, ${etatDe(m)}`, onclick: () => choisir(m), onfocus: () => { if (m.id !== choisi.id) choisir(m); }
			}, h("span.dos-livre", null, m.nom), h("i.marque-page", null, present(m) ? icone("etoile") : m.etat === "pret" ? icone("plus") : null), m.favori ? h("i.aime", null, icone("coeur")) : null);
		}));
		if (neuf && !calme()) { etagere.classList.remove("range"); void etagere.offsetWidth; etagere.classList.add("range"); }
		gonfler();
	}

	const etatDe = (m) => ({ installe: t("installé"), maj: t("mise à jour prête"), pret: t("prêt à installer"), bientot: t("en préparation") })[m.etat];

	function choisir(m) {
		const change = m.id !== choisi.id;
		choisi = m;
		derniers[section] = { domaine, id: m.id };
		[...etagere.children].forEach((l) => { const oui = l.dataset.id === m.id; l.setAttribute("aria-selected", oui); l.tabIndex = oui ? 0 : -1; });
		gonfler();
		if (change) peindreFiche(true);
	}

	function bouton() {
		const m = choisi, c = etat.chantier;
		if (chantier && c.id === m.id && !c.fini) return h("button.touche.or.travaille", { type: "button", disabled: true, "--p": borne(c.etape, 0, 3) / 3 }, h("i.niveau"), h("span", null, t(ETAPES[borne(c.etape, 1, 3) - 1]) + "…"));
		if (m.etat === "bientot") return h("p.bientot", null, m.favori ? t("En préparation. Tu seras prévenu dès qu'il est prêt.") : t("En préparation. Mets un cœur, et tu seras prévenu dès qu'il est prêt."));
		if (m.etat === "installe" && m.genre === "projet") return h("a.touche.or", { href: "#/projet/" + m.court }, icone("serrure"), m.suivi ? t("Continuer") : t("Voir le sujet"));
		if (m.etat === "installe") return h("a.touche.or", { href: "#/ciel/" + m.id }, icone("planete"), t("Plonger dedans"));
		return h("button.touche.or", { type: "button", onclick: installer }, icone("plus"), m.etat === "maj" ? t("Mettre à jour en {0}", m.nouvelle) : t("Installer"));
	}

	function peindreFiche(neuf) {
		const m = choisi, p = progres(m.id), nom = h("h2", null, m.nom);
		const coeur = h("button.coeur", { type: "button", "aria-pressed": m.favori, "aria-label": m.favori ? t("Oublier") : t("Garder en favori"), onclick: aimer }, h("i.plein"), icone("coeur"));
		const infos = [
			m.niveau ? [t("Niveau"), t(NIVEAUX[m.niveau] || NIVEAUX[3])] : null,
			m.semaines ? [t("À ton rythme"), accord(m.semaines, "{0} semaine", "{0} semaines")] : null,
			m.taille ? [t("Taille"), t("{0} Ko", m.taille)] : null,
			m.version && m.etat !== "bientot" ? [t("Version"), m.version] : null
		].filter(Boolean);
		vider(fiche, h(".couverture", { "--c": m.couleur || "var(--choisi)", "data-reliure": graine(m.id) % 4 }, h("span", null, m.nom), icone(present(m) ? "etoile" : "creuse")),
			h(".fiche-texte", null,
				h(".fiche-tete", null, nom, coeur),
				h("p", null, m.description),
				m.permet.length ? h("ul", null, m.permet.map((x) => h("li", null, x))) : null,
				m.manque.length ? h("p.manque", null, t("Il te manque : {0}", m.manque.join(", "))) : null),
			h(".fiche-cote", null,
				h("dl", null, infos.map(([a, b]) => h("div", null, h("dt", null, a), h("dd", null, b)))),
				p.total ? h("p.fiche-avancee", null, h("span.jauge", null, h("i", { pose: { transform: `scaleX(${p.part})` } })), etoiles(p)) : m.contient ? h("p.contient", null, m.contient) : null,
				bouton(),
				present(m) ? maintenir(h("button.touche.fine.danger", { type: "button" }, h("i.niveau"), h("span", null, t("Maintiens pour retirer"))), retirer) : null));
		if (neuf) { dechiffrer(nom, m.nom); if (!calme()) fiche.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" }); }
	}

	async function aimer() {
		const avant = module(choisi.id).favori;
		const r = await agir("favori", { id: choisi.id });
		if (r.bien && !avant) eclat(fiche.querySelector(".coeur"), "#e0566b", 18);
	}

	async function installer() {
		const id = choisi.id, r = await api("installer", { id });
		if (!r.bien) { depeche({ genre: "alerte", texte: r.message || t("L'installation n'a pas pu commencer.") }); return; }
		chantier = 1;
		sonder(200);
		const suivre = async () => {
			if (fini) return;
			const c = etat.chantier;
			if (c.id !== id || !c.fini) { if (choisi.id === id) avancer(); setTimeout(suivre, 90); return; }
			chantier = 0;
			await relire();
			if (c.rate) { depeche({ genre: "alerte", texte: c.message }); return; }
			const livre = etagere.querySelector(`[data-id="${id}"]`);
			if (livre) filer(livre, { x: 40, y: innerHeight * .72 }, module(id).couleur, 60);
			depeche({ genre: "bien", texte: notionsDe(id).length ? t("Une nouvelle zone s'allume sur ta planète.") : c.message, action: notionsDe(id).length ? [t("Plonger dedans"), () => { location.hash = "#/ciel/" + id; }] : module(id).genre === "projet" ? [t("Voir le sujet"), () => { location.hash = "#/projet/" + module(id).court; }] : null });
		};
		avancer();
		setTimeout(suivre, 90);
	}

	function avancer() {
		const b = fiche.querySelector(".travaille");
		if (!b) { peindreFiche(); return; }
		b.style.setProperty("--p", borne(etat.chantier.etape, 0, 3) / 3);
		b.querySelector("span").textContent = t(ETAPES[borne(etat.chantier.etape, 1, 3) - 1]) + "…";
	}

	async function retirer() {
		const r = await agir("retirer", { id: choisi.id });
		depeche({ genre: r.bien ? "info" : "alerte", texte: r.message || t("Je n'ai pas pu le retirer.") });
	}

	function rayon(i) {
		if (i < 0 || i >= liste.length) return;
		domaine = i;
		choisi = livresDe(liste[i])[0];
		derniers[section] = { domaine, id: choisi.id };
		peindreRayons();
		peindreEtagere(true);
		peindreFiche(true);
		rayons.querySelector("[aria-current]").scrollIntoView({ block: "nearest", inline: "nearest" });
	}

	function changer(cle) {
		if (cle === section) return;
		section = cle;
		liste = domaines();
		choisi = module(derniers[cle].id) || livresDe(liste[0])[0];
		domaine = Math.max(0, liste.indexOf(cleDe(choisi)));
		peindreRayons();
		peindreEtagere(true);
		peindreFiche(true);
		sections.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
	}

	etagere.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") gonfler(e.clientX); });
	etagere.addEventListener("pointerleave", () => gonfler());
	peindreRayons();
	peindreEtagere(true);
	peindreFiche(true);

	return {
		args([id]) {
			const m = module(id);
			if (m && m.genre !== "interface") { section = sectionDe(m); liste = domaines(); domaine = Math.max(0, liste.indexOf(cleDe(m))); choisi = m; derniers[section] = { domaine, id }; peindreRayons(); peindreEtagere(true); peindreFiche(true); }
			return true;
		},
		maj() {
			liste = domaines();
			choisi = module(choisi.id) || livresDe(liste[0])[0];
			domaine = Math.max(0, liste.indexOf(cleDe(choisi)));
			const garde = etagere.contains(document.activeElement), coeur = document.activeElement?.classList.contains("coeur");
			peindreRayons();
			peindreEtagere();
			peindreFiche();
			if (garde) etagere.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
			if (coeur) fiche.querySelector(".coeur")?.focus({ preventScroll: true });
		},
		fermer() { fini = true; },
		touche(e) {
			const livres = livresDe(liste[domaine]), i = livres.findIndex((m) => m.id === choisi.id);
			const sens = { ArrowRight: 1, ArrowLeft: -1 }[e.key], haut = { ArrowDown: 1, ArrowUp: -1 }[e.key];
			if (sens && livres[i + sens]) { choisir(livres[i + sens]); etagere.children[i + sens].focus({ preventScroll: true }); return true; }
			if (haut) { rayon(domaine + haut); return true; }
			if (e.key === "Enter" && (document.activeElement.classList.contains("livre") || document.activeElement.id === "scene")) { fiche.querySelector(".touche.or")?.click(); return true; }
			if (e.key.toLowerCase() === "c") { aimer(); return true; }
			if (e.key.toLowerCase() === "p") { changer(section === "module" ? "projet" : "module"); return true; }
			return false;
		}
	};
}
