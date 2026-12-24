import { h, t, borne, graine, vider, icone, accord, calme, garde, langueDite } from "./outils.js";
import { etat, module, progres, etoiles, agir, api, sonder, notionsDe, relire, installe as present, NIVEAUX } from "./donnees.js";
import { monde } from "./monde.js";
import { dechiffrer, maintenir, eclat, filer } from "./effets.js";
import { depeche } from "./panneaux.js";
import { reglages } from "./reglages.js";
import { disque, mo } from "./disque.js";
import { aPrendre, boutonLot, enTravail } from "./installation.js";
import { adresseSerie, partSerie } from "./series.js";

const ETAPES = ["Téléchargement", "Vérification", "Rangement"];
const SECTIONS = [["module", "Modules"], ["projet", "Projets"], ["ctf", "CTF"]];
const ADRESSES = { modules: "module", projets: "projet", ctf: "ctf" };
const ETATS = [["tout", "Tout"], ["installe", "Installés"], ["pret", "À installer"], ["bientot", "En préparation"], ["coeur", "Favoris"]];
const TRIS = [["conseil", "Conseillés d'abord"], ["nom", "Par nom"], ["niveau", "Du plus facile"], ["duree", "Du plus court"], ["taille", "Du plus léger"]];
const TOUT = "*";
let section = "module";
const derniers = { module: { domaine: "", id: "" }, projet: { domaine: "", id: "" }, ctf: { domaine: "", id: "" } };
const filtre = { etat: "tout", niveau: 0, tri: "conseil" };
try { Object.assign(filtre, JSON.parse(garde.lire("filtre", "{}"))); } catch { garde.ecrire("filtre", "{}"); }

const sectionDe = (m) => m.genre === "projet" || m.genre === "ctf" ? m.genre : "module";
const tous = () => etat.modules.filter((m) => m.genre !== "interface" && sectionDe(m) === section && (!etat.reglages.preparation || m.etat !== "bientot" || m.favori));
const cleDe = (m) => section === "projet" ? m.domaine : m.domaine + "/" + m.rayon;
const dansEtat = (m, e) => e === "tout" || (e === "coeur" ? m.favori : e === "installe" ? present(m) : m.etat === e);
const passe = (m) => dansEtat(m, filtre.etat) && (!filtre.niveau || m.niveau === filtre.niveau);
const nomDe = (cle) => cle === TOUT ? t("Tous les rayons") : cle.split("/")[1] || cle.split("/")[0];

function ranger(liste) {
	const fini = (v) => v || 1e9, rang = (m) => present(m) ? 0 : m.etat === "pret" ? 1 : 2, conseil = (m) => { const i = etat.conseils.indexOf(m.id); return i < 0 ? 99 : i; };
	const ordre = { conseil: (a, b) => rang(a) - rang(b) || conseil(a) - conseil(b), nom: (a, b) => a.nom.localeCompare(b.nom, langueDite()), niveau: (a, b) => fini(a.niveau) - fini(b.niveau), duree: (a, b) => fini(a.semaines) - fini(b.semaines), taille: (a, b) => fini(a.taille) - fini(b.taille) }[filtre.tri];
	return ordre ? [...liste].sort(ordre) : liste;
}

export function ouvrir(scene, [voulu]) {
	if (voulu in ADRESSES) section = ADRESSES[voulu];
	else if (module(voulu)) section = sectionDe(module(voulu));
	let liste = [], domaine = "", choisi = null, chantier = 0, fini = false, arret = null, rangee = "";
	const rayons = h("nav.rayons", { "aria-label": t("Domaines") });
	const etagere = h(".etagere", { role: "listbox", "aria-label": t("Modules"), "aria-orientation": "horizontal" });
	const fiche = h("section.fiche", { "aria-live": "polite" });
	const titre = h("h2.nom-rayon"), lots = h(".lots");
	const sections = h(".sections", { role: "group", "aria-label": t("Sections") });
	const barre = h(".filtres", { role: "group", "aria-label": t("Trier la librairie") });
	const cadran = h("canvas", { "aria-hidden": "true" }), place = h("span");
	const jauge = h("button.place", { type: "button", "aria-expanded": "false", onclick: () => ouvrirDisque() }, cadran, place, h("i.rond-info", null, icone("info")));
	const panneau = h("section.plaque.disque", { hidden: true, "aria-label": t("Place utilisée") });
	const racine = h(".librairie", null, h("header", null, h("h1", null, t("La librairie des fous")), sections, jauge, panneau), barre, rayons, h(".salle", null, h(".salle-tete", null, titre, lots), etagere), fiche);
	monde.poser("petit");
	scene.append(racine);

	const livresDe = (cle) => ranger(tous().filter((m) => (cle === TOUT || cleDe(m) === cle) && passe(m)));
	const visibles = () => [TOUT, ...liste.filter((d) => livresDe(d).length)];

	function placer(id, voulue) {
		liste = [...new Set(tous().map(cleDe))];
		const familles = [...new Set(liste.map((d) => d.split("/")[0]))];
		liste.sort((a, b) => familles.indexOf(a.split("/")[0]) - familles.indexOf(b.split("/")[0]));
		if (!tous().some(passe)) { filtre.etat = "tout"; filtre.niveau = 0; }
		const m = id && module(id);
		if (m && !passe(m)) { filtre.etat = "tout"; filtre.niveau = 0; }
		const permis = visibles();
		domaine = voulue && permis.includes(voulue) ? voulue : section === "ctf" ? TOUT : m ? cleDe(m) : permis.includes(domaine) ? domaine : permis[1] || TOUT;
		const livres = livresDe(domaine);
		choisi = livres.find((x) => x.id === id) || livres[0] || null;
		derniers[section] = { domaine, id: choisi ? choisi.id : "" };
	}

	function filtrer(change) {
		Object.assign(filtre, change);
		garde.ecrire("filtre", JSON.stringify(filtre));
		placer(choisi && passe(choisi) ? choisi.id : "", change.tri || (choisi && passe(choisi)) ? domaine : TOUT);
		tout(true);
	}

	function peindreFiltres() {
		const base = tous().filter((m) => !filtre.niveau || m.niveau === filtre.niveau), id = document.activeElement?.dataset?.filtre;
		const i = TRIS.findIndex(([cle]) => cle === filtre.tri);
		vider(barre,
			h(".choix-filtre", null, ETATS.map(([cle, nom]) => { const n = base.filter((m) => dansEtat(m, cle)).length; return h("button", { type: "button", "data-filtre": cle, "data-etat": cle, "aria-pressed": filtre.etat === cle, disabled: !n && filtre.etat !== cle, onclick: () => filtrer({ etat: cle }) }, h("i.voyant"), t(nom), h("small", null, n)); })),
			h(".choix-filtre.niveaux", null, [1, 2, 3, 4].map((n) => h("button", { type: "button", "data-filtre": "n" + n, "aria-pressed": filtre.niveau === n, "aria-label": t(NIVEAUX[n]), "data-bulle": t(NIVEAUX[n]), onclick: () => filtrer({ niveau: filtre.niveau === n ? 0 : n }) }, h("span.crans", null, [1, 2, 3, 4].map((k) => h("i", { class: k <= n ? "plein" : null })))))),
			h("button.ordre", { type: "button", "data-filtre": "tri", onclick: () => filtrer({ tri: TRIS[(i + 1) % TRIS.length][0] }) }, icone("filtre"), t(TRIS[Math.max(0, i)][1])));
		if (id) barre.querySelector(`[data-filtre="${id}"]`)?.focus({ preventScroll: true });
	}

	function peindreRayons() {
		vider(sections, SECTIONS.map(([cle, nom]) => h("button", { type: "button", "aria-pressed": cle === section, onclick: () => changer(cle) }, t(nom))));
		const bouton = (d, seule) => {
			const l = livresDe(d), la = l.filter(present).length;
			return h("button", { type: "button", class: seule ? "seule" : null, disabled: !l.length, "aria-current": d === domaine ? "true" : null, onclick: () => rayon(d) }, h("span", null, nomDe(d)), h("small", null, la ? h("b", null, icone("etoile"), la) : null, h("span", null, l.length)));
		};
		const haut = rayons.scrollTop, cote = rayons.scrollLeft;
		vider(rayons, bouton(TOUT, true), liste.flatMap((d, i) => {
			const famille = d.split("/")[0], seule = liste.filter((x) => x.split("/")[0] === famille).length < 2;
			const tete = !seule && (!i || liste[i - 1].split("/")[0] !== famille) ? [h("h3", null, famille)] : [];
			return [...tete, bouton(d, seule)];
		}));
		rayons.scrollTop = haut;
		rayons.scrollLeft = cote;
	}

	function peindrePlace() {
		place.textContent = mo(etat.place);
		jauge.setAttribute("aria-label", t("{0} utilisés", mo(etat.place)));
		if (!panneau.hidden) peindreDisque();
	}

	function peindreDisque() {
		const la = etat.modules.filter((m) => present(m) && m.taille).sort((a, b) => b.taille - a.taille), total = la.reduce((a, m) => a + m.taille, 0), reste = Math.max(0, etat.place - total);
		const parts = [...la.map((m) => ({ nom: m.nom, poids: m.taille, couleur: m.couleur || "" })), { nom: t("Ta progression et tes réglages"), poids: reste, couleur: "" }].filter((x) => x.poids);
		const grand = h("canvas", { "aria-hidden": "true" });
		vider(panneau,
			h("header", null, h("h2", null, t("Place utilisée")), h("button.rond", { type: "button", "aria-label": t("Fermer"), onclick: () => ouvrirDisque(false) }, icone("croix"))),
			h(".disque-corps", null, grand, h("div", null,
				h("p.disque-compte", null, h("b", null, mo(etat.place))),
				h("p", null, t("C'est la place utilisée sur ton ordinateur, modules et progression compris.")))),
			h("ul", null, parts.map((x) => h("li", { "--c": x.couleur || "var(--accent)" }, h("i"), h("span", null, x.nom), h("small", null, mo(x.poids))))),
			h("button.touche.fine", { type: "button", onclick: () => reglages("donnees") }, icone("disque"), t("Où sont mes données")));
		arret && arret();
		arret = disque(grand, { part: etat.place / etat.limite, tranches: parts, cote: 60 });
	}

	function ouvrirDisque(oui = panneau.hidden) {
		panneau.hidden = !oui;
		jauge.setAttribute("aria-expanded", oui);
		if (oui) { peindreDisque(); panneau.querySelector("button").focus({ preventScroll: true }); } else { arret && arret(); arret = null; jauge.focus({ preventScroll: true }); }
	}

	function peindreLots() {
		const l = tous(), famille = domaine.split("/")[0], tetes = [], ajouter = (liste, texte) => { const n = aPrendre(liste).length; if (n && !tetes.some((x) => x.n === n)) tetes.push({ n, b: boutonLot(liste, texte, " fine") }); };
		if (domaine === TOUT) ajouter(l, t("Installer toute la section"));
		else {
			ajouter(l.filter((m) => cleDe(m) === domaine), t("Installer ce rayon"));
			ajouter(l.filter((m) => m.domaine === famille), t("Installer tout {0}", famille));
		}
		ajouter(etat.modules.filter((m) => m.genre !== "interface"), t("Installer toute la librairie"));
		if (enTravail() && lots.querySelector(".travaille")) return;
		vider(lots, enTravail() ? boutonLot(l, "", " fine") : tetes.map((x) => x.b));
	}

	function gonfler(x) {
		if (etagere.classList.contains("longue")) return;
		const livres = [...etagere.children];
		livres.forEach((l) => {
			const r = l.getBoundingClientRect(), d = x == null ? 9e9 : Math.abs(r.left + r.width / 2 - x);
			l.style.setProperty("--g", 1 + 1.15 * Math.exp(-d * d / 9000) + (l.dataset.id === choisi?.id ? 1.1 : 0));
		});
	}

	function montrerLivre() {
		const l = etagere.querySelector('[aria-selected="true"]');
		if (l && etagere.classList.contains("longue")) etagere.scrollTo({ left: l.offsetLeft - etagere.clientWidth / 2 + l.offsetWidth / 2, behavior: calme() ? "auto" : "smooth" });
	}

	function peindreEtagere(neuf) {
		const livres = livresDe(domaine), ou = etagere.scrollLeft, vue = domaine + livres.map((m) => m.id + m.etat + (m.favori ? 1 : 0)).join();
		if (!neuf && vue === rangee) return;
		rangee = vue;
		if (titre.textContent !== nomDe(domaine)) dechiffrer(titre, nomDe(domaine));
		etagere.classList.toggle("longue", livres.length > 18);
		etagere.classList.remove("range");
		vider(etagere, livres.length ? livres.map((m, i) => {
			const g = graine(m.id);
			return h("button.livre", {
				type: "button", role: "option", "data-id": m.id, "data-etat": m.etat, "aria-selected": m.id === choisi.id ? "true" : "false", tabindex: m.id === choisi.id ? 0 : -1,
				"--c": m.couleur || "var(--choisi)", "--i": Math.min(i, 24), "--ht": 78 + (g % 23) + "%", "data-reliure": g % 4,
				"aria-label": `${m.nom}, ${etatDe(m)}`, onclick: () => choisir(m), onfocus: () => { if (m.id !== choisi.id) choisir(m); }
			}, h("span.dos-livre", null, m.nom), h("i.marque-page", null, present(m) ? icone("etoile") : m.etat === "pret" ? icone("plus") : null), m.favori ? h("i.aime", null, icone("coeur")) : null);
		}) : h("p.etagere-vide", null, t("Rien ici avec ce tri."), h("button.touche.fine", { type: "button", onclick: () => filtrer({ etat: "tout", niveau: 0 }) }, t("Tout afficher"))));
		if (neuf && !calme()) { void etagere.offsetWidth; etagere.classList.add("range"); }
		etagere.scrollLeft = ou;
		gonfler();
		if (neuf) montrerLivre();
	}

	function tout(neuf) {
		peindreFiltres();
		peindreRayons();
		peindreEtagere(neuf);
		peindreLots();
		peindreFiche(neuf);
	}

	const etatDe = (m) => ({ installe: t("installé"), maj: t("mise à jour prête"), pret: t("prêt à installer"), bientot: t("en préparation") })[m.etat];

	function choisir(m) {
		const change = m.id !== choisi.id;
		choisi = m;
		derniers[section] = { domaine, id: m.id };
		[...etagere.children].forEach((l) => { const oui = l.dataset.id === m.id; l.setAttribute("aria-selected", oui); l.tabIndex = oui ? 0 : -1; });
		gonfler();
		montrerLivre();
		if (change) peindreFiche(true);
	}

	function bouton() {
		const m = choisi, c = etat.chantier;
		if (chantier && c.id === m.id && !c.fini) return h("button.touche.or.travaille", { type: "button", disabled: true, "--p": borne(c.etape, 0, 3) / 3 }, h("i.niveau"), h("span", null, t(ETAPES[borne(c.etape, 1, 3) - 1]) + "…"));
		if (m.etat === "bientot") return h("p.bientot", null, m.favori ? t("En préparation. Tu seras prévenu dès qu'il est prêt.") : t("En préparation. Mets un cœur, et tu seras prévenu dès qu'il est prêt."));
		if (m.etat === "installe" && m.genre === "projet") return h("a.touche.or", { href: "#/projet/" + m.court }, icone("serrure"), m.suivi ? t("Continuer") : t("Voir le sujet"));
		if (m.etat === "installe" && m.genre === "ctf") return h("a.touche.or", { href: adresseSerie(m) }, icone("drapeau"), t("Ouvrir la série"));
		if (m.etat === "installe" && !notionsDe(m.id).length) return m.id === "stats-des-fous" ? h("a.touche.or", { href: "#/stats" }, icone("courbe"), t("Ouvrir mes stats")) : null;
		if (m.etat === "installe") return h("a.touche.or", { href: "#/ciel/" + m.id }, icone("planete"), t("Plonger dedans"));
		return h("button.touche.or", { type: "button", onclick: installer }, icone("plus"), m.etat === "maj" ? t("Mettre à jour en {0}", m.nouvelle) : t("Installer"));
	}

	function peindreFiche(neuf) {
		if (!choisi) { fiche.hidden = true; return; }
		fiche.hidden = false;
		const m = choisi, p = m.genre === "ctf" ? partSerie(m) : progres(m.id), nom = h("h2", null, m.nom);
		const coeur = h("button.coeur", { type: "button", "aria-pressed": m.favori, "aria-label": m.favori ? t("Oublier") : t("Garder en favori"), onclick: aimer }, h("i.plein"), icone("coeur"));
		const infos = [
			m.niveau ? [t("Niveau"), t(NIVEAUX[m.niveau])] : null,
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
			depeche({ genre: "bien", texte: notionsDe(id).length ? t("« {0} » est installé.", module(id).nom) : c.message, action: notionsDe(id).length ? [t("Plonger dedans"), () => { location.hash = "#/ciel/" + id; }] : module(id).genre === "projet" ? [t("Voir le sujet"), () => { location.hash = "#/projet/" + module(id).court; }] : module(id).genre === "ctf" ? [t("Ouvrir la série"), () => { location.hash = adresseSerie(module(id)); }] : null });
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

	function rayon(cle) {
		placer("", cle);
		tout(true);
		rayons.querySelector("[aria-current]").scrollIntoView({ block: "nearest", inline: "nearest" });
	}

	function changer(cle) {
		if (cle === section) return;
		section = cle;
		placer(derniers[cle].id, derniers[cle].domaine);
		tout(true);
		sections.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
	}

	etagere.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") gonfler(e.clientX); });
	etagere.addEventListener("pointerleave", () => gonfler());
	etagere.addEventListener("wheel", (e) => { if (etagere.classList.contains("longue") && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { etagere.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
	placer(module(voulu) ? voulu : derniers[section].id, module(voulu) ? "" : derniers[section].domaine);
	tout(true);
	peindrePlace();
	disque(cadran, { part: etat.place / etat.limite, cote: 26 });

	return {
		args([id]) {
			const m = module(id);
			if (id in ADRESSES) changer(ADRESSES[id]);
			else if (m && m.genre !== "interface") { section = sectionDe(m); placer(id); tout(true); }
			return true;
		},
		maj() {
			placer(choisi ? choisi.id : "", domaine);
			const la = etagere.contains(document.activeElement), coeur = document.activeElement?.classList.contains("coeur");
			tout();
			peindrePlace();
			if (la) etagere.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
			if (coeur) fiche.querySelector(".coeur")?.focus({ preventScroll: true });
		},
		fermer() { fini = true; arret && arret(); },
		touche(e) {
			if (e.key === "Escape") { if (panneau.hidden) return false; ouvrirDisque(false); return true; }
			const livres = livresDe(domaine), i = livres.findIndex((m) => m.id === choisi?.id), lettre = e.key.toLowerCase();
			const sens = { ArrowRight: 1, ArrowLeft: -1 }[e.key], haut = { ArrowDown: 1, ArrowUp: -1 }[e.key];
			if (sens && livres[i + sens]) { choisir(livres[i + sens]); etagere.children[i + sens].focus({ preventScroll: true }); return true; }
			if (haut) { const l = visibles(), q = l[l.indexOf(domaine) + haut]; if (q) rayon(q); return true; }
			if (lettre === "f") { const q = ETATS.findIndex(([cle]) => cle === filtre.etat); filtrer({ etat: ETATS[(q + 1) % ETATS.length][0] }); return true; }
			if (lettre === "t") { const q = TRIS.findIndex(([cle]) => cle === filtre.tri); filtrer({ tri: TRIS[(q + 1) % TRIS.length][0] }); return true; }
			if (lettre === "i") { ouvrirDisque(); return true; }
			if (e.key === "Enter" && (document.activeElement.classList.contains("livre") || document.activeElement.id === "scene")) { fiche.querySelector(".touche.or")?.click(); return true; }
			if (lettre === "c" && choisi) { aimer(); return true; }
			if (lettre === "p") { changer(SECTIONS[(SECTIONS.findIndex(([cle]) => cle === section) + 1) % SECTIONS.length][0]); return true; }
			if (lettre === "d") { lots.querySelector("button:not([disabled])")?.click(); return true; }
			return false;
		}
	};
}
