import { h, t, borne, graine, vider, icone, accord, calme, garde, langueDite } from "./outils.js";
import { etat, module, progres, etoiles, agir, api, sonder, notionsDe, relire, installe as present, NIVEAUX } from "./donnees.js";
import { monde } from "./monde.js";
import { dechiffrer, maintenir, eclat, filer } from "./effets.js";
import { depeche } from "./panneaux.js";
import { reglages } from "./reglages.js";
import { disque, mo } from "./disque.js";
import { aPrendre, boutonLot, enTravail } from "./installation.js";
import { adresseSerie, partSerie } from "./series.js";
import { epreuves, adresseEpreuve } from "./epreuves.js";

const ETAPES = ["Téléchargement", "Vérification", "Rangement"];
const SECTIONS = [["module", "Modules"], ["projet", "Projets"], ["ctf", "CTF"]];
const ADRESSES = { modules: "module", projets: "projet", ctf: "ctf" };
const ETATS = [["installe", "Installés"], ["pret", "À installer"], ["bientot", "En préparation"], ["coeur", "Favoris"]];
const TRIS = [["conseil", "Conseillés"], ["nom", "Par nom"], ["niveau", "Par niveau"], ["duree", "Par durée"], ["taille", "Par taille"]];
const VUS = 5;
let enLivres = garde.lire("rayonnage") !== "liste";
let section = "module";
const derniers = { module: "", projet: "", ctf: "" };
const filtre = { etat: "tout", niveau: 0, tri: "conseil" };
{ const tri = garde.lire("tri"); if (TRIS.some(([cle]) => cle === tri)) filtre.tri = tri; }

const sectionDe = (m) => m.genre === "projet" || m.genre === "ctf" ? m.genre : "module";
const tous = () => etat.modules.filter((m) => m.genre !== "interface" && sectionDe(m) === section && (!etat.reglages.preparation || m.etat !== "bientot" || m.favori));
const dansEtat = (m, e) => e === "tout" || (e === "coeur" ? m.favori : e === "installe" ? present(m) : m.etat === e);
const passe = (m) => dansEtat(m, filtre.etat) && (!filtre.niveau || m.niveau === filtre.niveau);
const libre = () => filtre.etat === "tout" && !filtre.niveau;

function ranger(liste) {
	const fini = (v) => v || 1e9, rang = (m) => present(m) ? 0 : m.etat === "pret" ? 1 : 2, conseil = (m) => { const i = etat.conseils.indexOf(m.id); return i < 0 ? 99 : i; };
	const ordre = { conseil: (a, b) => rang(a) - rang(b) || conseil(a) - conseil(b), nom: (a, b) => a.nom.localeCompare(b.nom, langueDite()), niveau: (a, b) => fini(a.niveau) - fini(b.niveau), duree: (a, b) => fini(a.semaines) - fini(b.semaines), taille: (a, b) => fini(a.taille) - fini(b.taille) }[filtre.tri];
	return ordre ? [...liste].sort(ordre) : liste;
}

export function ouvrir(scene, [voulu]) {
	if (voulu in ADRESSES) section = ADRESSES[voulu];
	else if (module(voulu)) section = sectionDe(module(voulu));
	let choisi = null, chantier = 0, fini = false, arret = null, range = "";
	const domaines = h("nav.domaines", { "aria-label": t("Domaines") });
	const plan = h(".plan", { role: "listbox", "aria-label": t("Modules") });
	const fiche = h("section.fiche", { "aria-live": "polite" });
	const phrase = h("p.allumes", { "aria-live": "polite" }), lots = h(".lots");
	const sections = h(".sections", { role: "group", "aria-label": t("Sections") });
	const rangement = h("button.ordre.rangement", { type: "button", onclick: () => { enLivres = !enLivres; garde.ecrire("rayonnage", enLivres ? "livres" : "liste"); range = ""; tout(true); } });
	const barre = h(".filtres", { role: "group", "aria-label": t("Trier la librairie") });
	const cadran = h("canvas", { "aria-hidden": "true" }), place = h("span");
	const jauge = h("button.place", { type: "button", "aria-expanded": "false", onclick: () => ouvrirDisque() }, cadran, place, h("i.rond-info", null, icone("info")));
	const panneau = h("section.plaque.disque", { hidden: true, "aria-label": t("Place utilisée") });
	const racine = h(".librairie", null, h("header", null, h("h1", null, t("La librairie des fous")), sections, rangement, jauge, panneau), barre, h(".sous-filtres", null, phrase, lots), domaines, plan, fiche);
	monde.poser("petit");
	scene.append(racine);

	const tuiles = () => [...plan.querySelectorAll(".volume")];
	const tuile = (id) => plan.querySelector(`.volume[data-id="${id}"]`);

	function placer(id) {
		const l = ranger(tous());
		choisi = l.find((m) => m.id === id) || l.find((m) => passe(m) && m.etat !== "bientot") || l.find(passe) || l[0] || null;
		derniers[section] = choisi ? choisi.id : "";
	}

	function filtrer(change) {
		Object.assign(filtre, change);
		garde.ecrire("tri", filtre.tri);
		if (!choisi || !passe(choisi)) placer("");
		tout(false);
		const premiere = plan.querySelector(".volume.allume");
		if (!libre() && premiere) premiere.scrollIntoView({ block: "center", behavior: calme() ? "auto" : "smooth" });
	}

	function peindreFiltres() {
		const l = tous(), id = document.activeElement?.dataset?.filtre, i = TRIS.findIndex(([cle]) => cle === filtre.tri);
		const compte = (e, n) => l.filter((m) => dansEtat(m, e) && (!n || m.niveau === n)).length;
		vider(barre,
			h(".choix-filtre.niveaux", { role: "group", "aria-label": t("Niveau") }, [1, 2, 3, 4].map((n) => h("button", { type: "button", "data-filtre": "n" + n, "data-niveau": n, "aria-pressed": filtre.niveau === n, onclick: () => filtrer({ niveau: filtre.niveau === n ? 0 : n }) }, h("span.crans", null, [1, 2, 3, 4].map((k) => h("i", { class: k <= n ? "plein" : null }))), t(NIVEAUX[n]), h("small", null, compte(filtre.etat, n))))),
			h(".choix-filtre", { role: "group", "aria-label": t("État") }, ETATS.map(([cle, nom]) => h("button", { type: "button", "data-filtre": cle, "data-etat": cle, "aria-pressed": filtre.etat === cle, onclick: () => filtrer({ etat: filtre.etat === cle ? "tout" : cle }) }, h("i.voyant"), t(nom), h("small", null, compte(cle, filtre.niveau))))),
			h("button.ordre", { type: "button", "data-filtre": "tri", onclick: () => filtrer({ tri: TRIS[(i + 1) % TRIS.length][0] }) }, icone("filtre"), t(TRIS[Math.max(0, i)][1])));
		if (id) barre.querySelector(`[data-filtre="${id}"]`)?.focus({ preventScroll: true });
		const n = l.filter(passe).length, quoi = [filtre.niveau ? t(NIVEAUX[filtre.niveau]) : "", filtre.etat === "tout" ? "" : t(ETATS.find(([cle]) => cle === filtre.etat)[1])].filter(Boolean).join(" · ");
		vider(phrase, libre() ? [h("b", null, l.length), " ", section === "module" ? t("modules, tous affichés. Choisis un niveau : il s'allume.") : section === "projet" ? t("projets, tous affichés. Choisis un niveau : il s'allume.") : t("séries, toutes affichées. Choisis un niveau : il s'allume.")]
			: [h("b", null, quoi), " : ", n ? t(n > 1 ? "{0} allumés sur {1}" : "{0} allumé sur {1}", n, l.length) : t("rien ici pour l'instant. Tout le reste est éteint."), h("button.touche.fine", { type: "button", onclick: () => filtrer({ etat: "tout", niveau: 0 }) }, t("Tout rallumer"))]);
	}

	function peindreDomaines() {
		const autre = enLivres ? t("Voir en liste") : t("Voir en livres");
		rangement.setAttribute("aria-label", autre);
		rangement.dataset.bulle = autre;
		vider(rangement, icone(enLivres ? "liste" : "livres"));
		vider(sections, SECTIONS.map(([cle, nom]) => h("button", { type: "button", "aria-pressed": cle === section, onclick: () => changer(cle) }, t(nom), h("small", null, etat.modules.filter((m) => m.genre !== "interface" && sectionDe(m) === cle).length))));
		const l = tous(), noms = [...new Set(l.map((m) => m.domaine))];
		domaines.hidden = noms.length < 2;
		vider(domaines, noms.map((d) => { const la = l.filter((m) => m.domaine === d), n = la.filter(passe).length; return h("button", { type: "button", class: n ? null : "vide", onclick: () => plan.querySelector(`[data-domaine="${CSS.escape(d)}"]`)?.scrollIntoView({ block: "start", behavior: calme() ? "auto" : "smooth" }) }, d, h("small", null, n)); }));
	}

	function versEpreuve(d) {
		const l = section === "module" ? epreuves().filter((e) => e.domaine === d) : [], e = l.find((x) => !x.reussie) || l[0];
		return e ? h("a.touche.fine", { href: adresseEpreuve(e) }, icone("sablier"), t("Passer l'épreuve")) : null;
	}

	function peindrePlan(neuf) {
		const l = ranger(tous()), cle = section + filtre.tri + l.map((m) => m.id + m.etat + (m.favori ? 1 : 0)).join();
		if (cle === range) {
			tuiles().forEach((b) => { const m = module(b.dataset.id); b.classList.toggle("allume", passe(m)); marquer(b, m); });
			plan.classList.toggle("tamise", !libre());
			return;
		}
		range = cle;
		const haut = scene.scrollTop;
		plan.classList.toggle("tamise", !libre());
		plan.classList.toggle("en-livres", enLivres);
		let rang = 0;
		vider(plan, [...new Set(tous().map((m) => m.domaine))].map((d) => {
			const ici = l.filter((m) => m.domaine === d), rayons = [...new Set(tous().filter((m) => m.domaine === d).map((m) => m.rayon))];
			return h("section.domaine", { "data-domaine": d },
				h("header", null, h("h2", null, d), h("small", null, t("{0} sur {1} installés", ici.filter(present).length, ici.length)), h(".domaine-actions", null, versEpreuve(d), aPrendre(ici).length ? boutonLot(ici, t("Tout installer"), " fine") : null)),
				h(".rayons", null, rayons.map((r) => h(".rayon", { class: "rayon" + (ici.filter((m) => m.rayon === r).length > 9 ? " large" : "") }, r && r !== d ? h("h3", null, r) : null, h("ul", null, ici.filter((m) => m.rayon === r).map((m) => {
					const b = h("button.volume", { type: "button", role: "option", "data-id": m.id, "data-bulle": enLivres ? m.nom : null, "data-reliure": graine(m.id) % 4, "--ht": 87 + (graine(m.id) % 14) + "%", "data-etat": m.etat, class: "volume" + (passe(m) ? " allume" : ""), "--c": m.couleur || "var(--choisi)", "--i": Math.min(rang++, 40), "aria-label": `${m.nom}, ${m.niveau ? t(NIVEAUX[m.niveau]) + ", " : ""}${etatDe(m)}`, onclick: () => choisir(m), onfocus: () => { if (m.id !== choisi.id) choisir(m); } },
						h("i.tranche", { "data-reliure": graine(m.id) % 4 }), h("span", null, m.nom), m.favori ? h("i.aime", null, icone("coeur")) : null, m.niveau ? h("span.crans", null, [1, 2, 3, 4].map((k) => h("i", { class: k <= m.niveau ? "plein" : null }))) : null, h("i.marque-page", null, present(m) ? icone("coche") : m.etat === "pret" ? icone("plus") : null));
					marquer(b, m);
					return h("li", null, b);
				}))))));
		}));
		if (neuf && !calme()) { void plan.offsetWidth; plan.classList.add("range"); }
		scene.scrollTop = haut;
	}

	function marquer(b, m) {
		const oui = choisi && m.id === choisi.id;
		b.setAttribute("aria-selected", !!oui);
		b.tabIndex = oui ? 0 : -1;
	}

	function peindrePlace() {
		place.textContent = mo(etat.place);
		jauge.setAttribute("aria-label", t("{0} utilisés", mo(etat.place)));
		if (!panneau.hidden) peindreDisque();
	}

	function peindreDisque() {
		const la = etat.modules.filter((m) => present(m) && m.taille).sort((a, b) => b.taille - a.taille), total = la.reduce((a, m) => a + m.taille, 0), reste = Math.max(0, etat.place - total);
		const parts = [...la.map((m) => ({ nom: m.nom, poids: m.taille, couleur: m.couleur || "" })), { nom: t("Ta progression et tes réglages"), poids: reste, couleur: "" }].filter((x) => x.poids).sort((a, b) => b.poids - a.poids);
		const ligne = (x) => h("li", { "--c": x.couleur || "var(--accent)" }, h("i"), h("span", null, x.nom), h("small", null, mo(x.poids)));
		const grand = h("canvas", { "aria-hidden": "true" });
		vider(panneau,
			h("header", null, h("h2", null, t("Place utilisée")), h("button.rond", { type: "button", "aria-label": t("Fermer"), onclick: () => ouvrirDisque(false) }, icone("croix"))),
			h(".disque-corps", null, grand, h("div", null,
				h("p.disque-compte", null, h("b", null, mo(etat.place))),
				h("p", null, t("C'est la place utilisée sur ton ordinateur, modules et progression compris.")))),
			h("ul", null, parts.slice(0, VUS).map(ligne)),
			parts.length > VUS ? h("details.reste-disque", null, h("summary", null, t("Les {0} autres, {1}", parts.length - VUS, mo(parts.slice(VUS).reduce((a, x) => a + x.poids, 0)))), h("ul", null, parts.slice(VUS).map(ligne))) : null,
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
		if (enTravail() && lots.querySelector(".travaille")) return;
		const l = tous().filter(passe), texte = libre() ? t("Installer toute la section") : t("Installer ce qui est allumé");
		vider(lots, enTravail() || aPrendre(l).length ? boutonLot(l, texte, " fine") : null, libre() && !enTravail() && aPrendre(etat.modules.filter((m) => m.genre !== "interface")).length > aPrendre(l).length ? boutonLot(etat.modules.filter((m) => m.genre !== "interface"), t("Installer toute la librairie"), " fine") : null);
	}

	function tout(neuf) {
		peindreFiltres();
		peindreDomaines();
		peindrePlan(neuf);
		peindreLots();
		peindreFiche(neuf);
	}

	const etatDe = (m) => ({ installe: t("installé"), maj: t("mise à jour prête"), pret: t("prêt à installer"), bientot: t("en préparation") })[m.etat];

	function choisir(m) {
		const change = m.id !== choisi.id;
		choisi = m;
		derniers[section] = m.id;
		tuiles().forEach((b) => marquer(b, { id: b.dataset.id }));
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
			const livre = tuile(id);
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

	function changer(cle) {
		if (cle === section) return;
		section = cle;
		placer(derniers[cle]);
		scene.scrollTop = 0;
		tout(true);
		sections.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
	}

	function voisine(sens, vertical) {
		const l = tuiles().filter((b) => libre() || b.classList.contains("allume")), ici = tuile(choisi?.id);
		if (!vertical || !ici) return l[l.indexOf(ici) + sens];
		const r = ici.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
		return l.map((b) => { const q = b.getBoundingClientRect(); return { b, dx: Math.abs(q.left + q.width / 2 - x), dy: (q.top + q.height / 2 - y) * sens }; }).filter((v) => v.dy > 6).sort((a, b) => a.dy + a.dx * 3 - b.dy - b.dx * 3)[0]?.b;
	}

	placer(module(voulu) ? voulu : derniers[section]);
	tout(true);
	if (module(voulu)) tuile(voulu)?.scrollIntoView({ block: "center" });
	peindrePlace();
	disque(cadran, { part: etat.place / etat.limite, cote: 26 });

	return {
		args([id]) {
			const m = module(id);
			if (id in ADRESSES) changer(ADRESSES[id]);
			else if (m && m.genre !== "interface") { section = sectionDe(m); placer(id); tout(true); tuile(id)?.scrollIntoView({ block: "center" }); }
			return true;
		},
		maj() {
			placer(choisi ? choisi.id : "");
			const la = plan.contains(document.activeElement), coeur = document.activeElement?.classList.contains("coeur");
			tout();
			peindrePlace();
			if (la) plan.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
			if (coeur) fiche.querySelector(".coeur")?.focus({ preventScroll: true });
		},
		fermer() { fini = true; arret && arret(); },
		touche(e) {
			if (e.key === "Escape") { if (panneau.hidden) return false; ouvrirDisque(false); return true; }
			const lettre = e.key.toLowerCase(), sens = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[e.key];
			if (sens) { const b = voisine(sens, e.key === "ArrowDown" || e.key === "ArrowUp"); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest" }); } return !!b; }
			if (lettre === "f") { const q = ETATS.findIndex(([cle]) => cle === filtre.etat); filtrer({ etat: ETATS[q + 1]?.[0] || "tout" }); return true; }
			if (lettre === "v") { filtrer({ niveau: (filtre.niveau + 1) % 5 }); return true; }
			if (lettre === "t") { const q = TRIS.findIndex(([cle]) => cle === filtre.tri); filtrer({ tri: TRIS[(q + 1) % TRIS.length][0] }); return true; }
			if (lettre === "i") { ouvrirDisque(); return true; }
			if (e.key === "Enter" && (document.activeElement.classList.contains("volume") || document.activeElement.id === "scene")) { fiche.querySelector(".touche.or")?.click(); return true; }
			if (lettre === "c" && choisi) { aimer(); return true; }
			if (lettre === "p") { changer(SECTIONS[(SECTIONS.findIndex(([cle]) => cle === section) + 1) % SECTIONS.length][0]); return true; }
			if (lettre === "d") { lots.querySelector("button:not([disabled])")?.click(); return true; }
			return false;
		}
	};
}
