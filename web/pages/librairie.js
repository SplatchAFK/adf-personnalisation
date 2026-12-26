import { h, t, borne, graine, vider, icone, accord, calme, garde, langueDite, coller, chiffre } from "./outils.js";
import { etat, module, progres, etoiles, agir, api, sonder, notionsDe, relire, installe as present, adresseNotion, compte, NIVEAUX } from "./donnees.js";
import { monde } from "./monde.js";
import { maintenir, eclat } from "./effets.js";
import { depeche } from "./panneaux.js";
import { reglages } from "./reglages.js";
import { disque, mo } from "./disque.js";
import { aPrendre, boutonLot, enTravail, suivre } from "./installation.js";
import { adresseSerie, adresseDefi, defisDe, partSerie } from "./series.js";
import { epreuves, adresseEpreuve } from "./epreuves.js";
import { croquis } from "./croquis.js";
import { noterLivre, plat } from "./fouille.js";

const ETAPES = ["Téléchargement", "Vérification", "Rangement"];
const SECTIONS = [["module", "Modules"], ["projet", "Projets"], ["ctf", "CTF"]];
const ADRESSES = { modules: "module", projets: "projet", ctf: "ctf" };
const ETATS = [["installe", "Installés", "coche"], ["pret", "À installer", "plus"], ["bientot", "En préparation", "sablier"], ["coeur", "Favoris", "coeur"]];
const TRIS = [["conseil", "Conseillés"], ["nom", "Par nom"], ["niveau", "Par niveau"], ["duree", "Par durée"], ["taille", "Par taille"]];
const TEINTES = { "Programmation": "#6fa8ff", "Système et réseau": "#7fd18a", "Cyber": "#f0708c", "Données et IA": "#c193ff", "Ordinateur": "#f4bd5b", "Réflexion": "#5fd0c5", "Outils des fous": "#f1a06e" };
const OUVERT = 262, RAYON = 1900, HAUT = 430, PLEIN = 10, VUS = 5, GRIS = "#b09eba";
const doigt = matchMedia("(pointer: coarse)").matches;

let section = "module", sommaires = null;
const derniers = { module: "", projet: "", ctf: "" };
const filtre = { etat: "tout", niveau: 0, tri: "conseil", liste: false };
{ const tri = garde.lire("tri"); if (TRIS.some(([cle]) => cle === tri)) filtre.tri = tri; }

const sectionDe = (m) => m.genre === "projet" || m.genre === "ctf" ? m.genre : "module";
const visibles = (cle) => etat.modules.filter((m) => m.genre !== "interface" && sectionDe(m) === cle && (!etat.reglages.preparation || m.etat !== "bientot" || m.favori));
const dansEtat = (m, e) => e === "tout" || (e === "coeur" ? m.favori : e === "installe" ? present(m) : m.etat === e);
const passe = (m) => dansEtat(m, filtre.etat) && (!filtre.niveau || m.niveau === filtre.niveau);
const filtree = () => filtre.etat !== "tout" || filtre.niveau > 0;
const court = (nom) => nom.split(",")[0];
const clarte = (c) => [1, 3, 5].reduce((a, i, k) => a + parseInt(c.slice(i, i + 2), 16) / 255 * [.3, .59, .11][k], 0);
const crans = (n) => n ? h("span.crans", { "aria-hidden": "true" }, [1, 2, 3, 4].map((k) => h("i", { class: k <= n ? "plein" : null }))) : null;
const etatDe = (m) => ({ installe: t("installé"), maj: t("mise à jour prête"), pret: t("prêt à installer"), bientot: t("en préparation") })[m.etat];

function ranger(liste, tri = filtre.tri) {
	const fini = (v) => v || 1e9, rang = (m) => present(m) ? 0 : m.etat === "pret" ? 1 : 2, conseil = (m) => { const i = etat.conseils.indexOf(m.id); return i < 0 ? 99 : i; };
	const ordre = { conseil: (a, b) => rang(a) - rang(b) || conseil(a) - conseil(b), nom: (a, b) => a.nom.localeCompare(b.nom, langueDite()), niveau: (a, b) => fini(a.niveau) - fini(b.niveau), duree: (a, b) => fini(a.semaines) - fini(b.semaines), taille: (a, b) => fini(a.taille) - fini(b.taille) }[tri];
	return [...liste].sort((a, b) => ordre(a.m, b.m));
}

const regle = document.createElement("canvas").getContext("2d");
let police = "";
const large = (s) => regle.measureText(s).width / 100;
function lirePolice() {
	const p = getComputedStyle(document.documentElement).getPropertyValue("--titre").trim();
	if (p === police) return false;
	police = p;
	regle.font = `700 100px ${p}`;
	return true;
}
function couper(texte, long, lignesMax) {
	const lignes = [""];
	for (const mot of texte.split(" ")) {
		const debut = lignes.at(-1), essai = debut ? debut + " " + mot : mot;
		if (!debut || large(essai) <= long) lignes[lignes.length - 1] = essai; else lignes.push(mot);
	}
	return lignes.length <= lignesMax && lignes.every((l) => large(l) <= long) ? lignes : null;
}
function tailler(texte, long, haut, max, min) {
	for (let q = max; q >= min; q--) { const l = couper(texte, long / q, Math.floor(haut / (q * 1.13))); if (l) return [q, l.join("\n")]; }
	return [min, couper(texte, long / min, 9)?.join("\n") || texte];
}

export function ouvrir(scene, [voulu]) {
	const veille = new AbortController(), signal = veille.signal;
	let livres = new Map(), salles = {}, S = null, ici = null, u = 1, s = 0, v = 0, W = 1000, X0 = 0, marche = 0, avant = 0, tire = null, survol = null, lit = false, fini = false, arret = null, chantier = "", attente = 0, trouves = [], raisons = new Map(), cherche = false, sceau = "";

	const champ = h("input", { type: "text", placeholder: t("Tape un livre, une notion"), "aria-label": t("Chercher un livre ou une notion"), autocomplete: "off", spellcheck: "false" });
	const efface = h("button", { type: "button", "aria-label": t("Effacer la recherche"), hidden: true, onclick: () => remettre() }, icone("croix"));
	const sections = h(".sections", { role: "group", "aria-label": t("Sections") }), tamis = h(".tamis", { role: "group", "aria-label": t("Trier la librairie") });
	const coins = h("nav.coins", { "aria-label": t("Rayons") }), liste = h("section.trouves", { "aria-label": t("Livres trouvés"), hidden: true }), pied = h(".lib-pied");
	const cadran = h("canvas", { "aria-hidden": "true" }), place = h("span");
	const jauge = h("button.place", { type: "button", "aria-expanded": "false", onclick: () => ouvrirDisque() }, cadran, place);
	const lots = h(".lots"), panneau = h("section.plaque.disque", { hidden: true, "aria-label": t("Place utilisée") });
	const cote = h("aside.lib-cote", null, h("h1", null, t("La librairie des fous")), sections, h("label.lib-champ", null, icone("loupe"), champ, efface), tamis, coins, liste, pied);
	pied.append(lots, jauge);
	const mur = h(".tenture"), ronde = h(".ronde"), vitrine = h(".vitrine", { "aria-hidden": "true" }, mur, h(".parquet"), ronde);
	const fleche = (classe, sens, quoi) => h("button.aller." + classe, { type: "button", onclick: quoi }, sens < 0 ? icone("gauche") : null, h("span"), sens > 0 ? icone("droite") : null);
	const avantLui = fleche("rayon-avant", -1, () => rayon(-1)), apresLui = fleche("rayon-apres", 1, () => rayon(1)), carte = h("section.lib-fiche", { "aria-label": t("Le livre choisi") });
	const annonce = h("p.pour-lecteur", { "aria-live": "polite" });
	const salle = h(".salle", null, vitrine, h(".lib-bas", null, avantLui, carte, apresLui));
	const gauche = h(".page-g"), droite = h(".page-d"), pageAvant = fleche("page-avant", -1, () => feuilleter(-1)), pageApres = fleche("page-apres", 1, () => feuilleter(1));
	const ouvert = h(".bouquin", null, droite, h(".volet", null, h(".devant"), gauche));
	const lecture = h(".lecture", { role: "dialog", "aria-label": t("Le livre ouvert"), inert: true, onclick: (e) => { if (e.target === lecture) lire(false); } }, pageAvant, ouvert, pageApres, h("button.aller.refermer", { type: "button", onclick: () => lire(false) }, h("span", null, t("Fermer")), icone("croix")));
	const racine = h(".librairie", null, cote, salle, lecture, panneau, annonce);

	const rendre = () => (doigt || etat.reglages.touches === 1 ? scene : champ).focus({ preventScroll: true });
	const passer = (key) => { champ.blur(); scene.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })); };
	const ecart = (de, a) => { const d = ((a - de) % S.tour + S.tour) % S.tour; return d > S.tour / 2 ? d - S.tour : d; };
	const teinte = (l) => l.m.couleur || GRIS;

	function sonderTitres(l) {
		const la = sommaires?.[l.id], vifs = l.m.genre === "ctf" ? defisDe(l.id) : notionsDe(l.id);
		l.vifs = vifs;
		l.titres = vifs.length ? vifs.map((n) => n.titre) : la ? la.map((n) => n[0]) : [];
		const mots = new Map(la || []);
		l.liens = l.titres.map((x) => " " + (mots.get(x) || "") + " ");
		l.notions = l.titres.map(plat);
	}

	function construire(id) {
		livres = new Map();
		salles = {};
		for (const [cle] of SECTIONS) {
			const la = visibles(cle).map((m) => {
				const nom = plat(m.nom), l = { id: m.id, m, cle, nom, mots: nom.split(/[^a-z0-9+#]+/).filter(Boolean), colle: nom.replace(/ /g, ""), autour: plat(`${m.rayon} ${m.domaine}`), texte: plat(`${m.description} ${m.permet.join(" ")}`), haut: Math.round(HAUT * (.87 + (graine(m.id) % 14) / 100)), x: 0 };
				sonderTitres(l);
				livres.set(m.id, l);
				return l;
			});
			const domaines = [...new Set(la.map((l) => l.m.domaineFr))].map((fr) => {
				const dans = la.filter((l) => l.m.domaineFr === fr), nom = dans[0].m.domaine, seul = cle !== "module" && dans.length <= PLEIN;
				return { nom, couleur: TEINTES[fr] || GRIS, livres: dans, rayons: (seul ? [nom] : [...new Set(dans.map((l) => l.m.rayon || nom))]).map((r) => ({ nom: r, court: court(r), livres: dans.filter((l) => seul || (l.m.rayon || nom) === r).sort((a, b) => (a.m.etat === "bientot") - (b.m.etat === "bientot")), armoires: [] })) };
			});
			const armoires = [];
			for (const d of domaines) for (const r of d.rayons) {
				const n = Math.ceil(r.livres.length / PLEIN), par = Math.ceil(r.livres.length / n);
				for (let i = 0; i < n; i++) {
					const a = { d, r, part: n > 1 ? `${i + 1}/${n}` : "", livres: r.livres.slice(i * par, (i + 1) * par), rang: armoires.length };
					a.livres.forEach((l) => { l.a = a; });
					r.armoires.push(a);
					armoires.push(a);
				}
			}
			salles[cle] = { cle, domaines, armoires, suite: armoires.flatMap((a) => a.livres), tour: 1 };
		}
		vider(ronde);
		sceau = tampon();
		const l = livres.get(id) || livres.get(derniers[section]) || premier(section);
		if (l) section = l.cle;
		S = salles[section];
		ici = l || null;
	}
	const tampon = () => SECTIONS.map(([cle]) => visibles(cle).map((m) => m.id + (m.etat === "bientot" ? 0 : 1)).join()).join("|") + police;
	const premier = (cle) => { const l = salles[cle].suite; return ranger(l, "conseil").find((x) => x.m.etat !== "bientot") || l[0]; };

	function meubler(a) {
		a.e = h(".armoire", { "--c": a.d.couleur, "--l": a.large },
			["fond", "plafond", "flanc g", "flanc d", "planche", "tapis"].map((c) => h("i", { class: c })),
			a.livres.map((l) => {
				const c = teinte(l), [tt, face] = tailler(coller(l.m.nom), 228, 172, 44, 20);
				l.dos = h("b");
				l.marque = h("i.signet");
				l.e = h(".tome", { "data-reliure": graine(l.id) % 4, "--c": c, "--h": `calc(var(--u) * ${l.haut})`, "--tt": tt, "--x": l.x },
					h(".envers"), h(".couv", null, h("b", null, face), croquis(l.m), crans(l.m.niveau)), h(".tranche", null, l.marque, l.dos, crans(l.m.niveau)));
				l.e.livre = l;
				if (clarte(c) < .3) l.e.classList.add("clairs");
				marquer(l);
				return l.e;
			}),
			h("i.montant"), h("i.montant.d2"), h("i.socle"), h(".fronton", null, h("span", null, a.r.nom, " ", a.part ? h("small", null, a.part) : null)), h("i.ombre"));
		a.e.armoire = a;
		titrer(a);
	}
	function titrer(a) {
		for (const l of a.livres) { const [q, dos] = tailler(coller(l.m.nom), l.haut - 118, a.pas - 14, 46, 16); l.dos.textContent = dos; l.e.style.setProperty("--t", q); }
		a.e.style.setProperty("--l", a.large);
		a.e.style.setProperty("--L", `calc(var(--u) * ${a.pas - 4})`);
	}
	function marquer(l) {
		if (!l.e) return;
		const m = l.m, vu = m.etat + (m.favori ? 1 : 0);
		l.e.classList.toggle("bientot", m.etat === "bientot");
		l.e.classList.toggle("eteint", cherche && !trouves.includes(l));
		if (l.vu === vu) return;
		l.vu = vu;
		l.marque.className = "signet " + m.etat;
		vider(l.marque, present(m) ? icone(m.etat === "maj" ? "haut" : "coche") : null, m.favori ? h("i.aime", null, icone("coeur")) : null);
	}

	function mesurer() {
		if (fini || !S || !ici) return;
		const r = vitrine.getBoundingClientRect(), H = vitrine.clientHeight, petit = innerWidth <= 700, moyen = innerWidth <= 1100, haut = moyen ? 10 : 18, bas = petit ? 262 : moyen ? 232 : 168;
		if (!r.width || !H) return;
		W = vitrine.clientWidth;
		X0 = r.left;
		u = borne(Math.min((H - haut - bas) / 610, petit ? 1 : W / 1240), .36, 1.7);
		salle.style.setProperty("--u", u + "px");
		salle.style.setProperty("--haut", haut + Math.max(0, (H - haut - bas - 610 * u) / 2) + "px");
		for (const cle in salles) {
			const x = salles[cle];
			x.tour = 0;
			for (const a of x.armoires) {
				const n = a.livres.length, p = Math.floor(borne((W / u * .97 - OUVERT - 60) / n, 84, 124)), change = a.pas !== p;
				a.pas = p;
				a.large = Math.max(n * p + OUVERT, 720) + 60;
				a.s = x.tour + a.large / 2;
				x.tour += a.large + 46;
				if (a.e && change) titrer(a);
			}
		}
		aligner();
		s = but();
		v = 0;
		poser();
	}
	function aligner() {
		for (const a of S.armoires) {
			const k = a.livres.indexOf(ici), n = a.livres.length, p = a.pas, tout = n * p + (k < 0 ? 0 : OUVERT), serre = k < 0 ? -Math.sign(ecart(ici.a.s, a.s)) * (a.large - 60 - tout) / 2 : 0;
			a.livres.forEach((l, i) => { l.x = serre - tout / 2 + (i + .5) * p + (k >= 0 && i > k ? OUVERT : i === k ? OUVERT / 2 : 0); if (l.e) { l.e.style.setProperty("--x", l.x); l.e.classList.toggle("choisi", i === k); } });
		}
		reveiller();
	}
	const cale = () => { const libre = Math.max(0, (ici.a.large - W / u) / 2 + 30); return borne(ici.x, -libre, libre); };
	const but = () => ici.a.s + cale();

	function poser() {
		for (const a of S.armoires) {
			const d = ecart(s, a.s), angle = d / RAYON, vu = Math.abs(d) - a.large / 2 < W / u / 2 + 160 && Math.abs(angle) < 1.05;
			if (!vu) { if (a.e?.isConnected) a.e.remove(); continue; }
			if (!a.e) { meubler(a); a.livres.forEach((l) => l.e.classList.toggle("choisi", l === ici)); }
			if (!a.e.isConnected) { a.livres.forEach((l) => l.e.style.setProperty("--x", l.x)); ronde.append(a.e); }
			a.e.style.transform = `translate3d(${(Math.sin(angle) * RAYON * u).toFixed(2)}px, 0, ${((1 - Math.cos(angle)) * RAYON * u).toFixed(2)}px) rotateY(${(-angle).toFixed(4)}rad)`;
			a.e.style.setProperty("--noir", borne(Math.abs(d) / 1000 - .12, 0, .5).toFixed(2));
		}
		if (ici.a.e) {
			const long = large(ici.a.r.nom + " " + ici.a.part) * 40, bord = Math.max(0, (ici.a.large - long) / 2 - 20);
			ici.a.e.style.setProperty("--dec", borne(cale(), -bord, bord).toFixed(0));
		}
		mur.style.setProperty("--glisse", (-s * u * .55 % (92 * u)).toFixed(1) + "px");
	}
	function avancer(dt) {
		const d = ecart(s, but());
		if (calme() || Math.abs(d) < .3 && Math.abs(v) < 4) { s += d; v = 0; return false; }
		for (let i = 0; i < 4; i++) { v += (ecart(s, but()) * 62 - v * 15.2) * dt / 4; s += v * dt / 4; }
		return true;
	}
	function pas(ms) {
		marche = 0;
		if (fini) return;
		const dt = Math.min(.034, (ms - avant) / 1000 || .016);
		avant = ms;
		const encore = tire?.fait ? true : avancer(dt);
		poser();
		if (encore) marche = requestAnimationFrame(pas);
	}
	function reveiller() { if (!marche && !fini) marche = requestAnimationFrame((ms) => { avant = ms - 16; pas(ms); }); }

	function aller(l) {
		clearTimeout(attente);
		attente = 0;
		if (!l) return;
		const autre = l.cle !== section, n = salles[l.cle].armoires.length, saut = autre ? 9 : Math.abs(l.a.rang - ici.a.rang), loin = autre || Math.min(saut, n - saut) > 1;
		if (autre) { section = l.cle; S = salles[section]; vider(ronde); s = 0; peindreCote(); }
		ici = l;
		derniers[section] = l.id;
		if (loin && !calme()) {
			const sens = autre ? 1 : Math.sign(ecart(s, l.a.s)) || 1;
			s = l.a.s - sens * (l.a.large + W / u) * .43;
			v = sens * 1500;
			poser();
			void vitrine.offsetWidth;
		}
		aligner();
		if (calme()) { s = but(); v = 0; poser(); }
		dire();
	}
	const ordre = () => cherche && trouves.length ? trouves : S.suite;
	const voisin = (k) => { const l = ordre(), i = l.indexOf(ici); return l[i < 0 ? 0 : (i + k + l.length) % l.length]; };
	const rayon = (k) => { const l = S.armoires; aller(l[(ici.a.rang + k + l.length) % l.length].livres[0]); };

	function peindreCote() {
		vider(sections, SECTIONS.map(([cle, nom]) => h("button", { type: "button", "data-quoi": cle, "aria-pressed": cle === section, onclick: () => changer(cle) }, t(nom), h("small", null, salles[cle].suite.length))));
		const l = [...livres.values()].filter((x) => x.cle === section).map((x) => x.m), n = (e, niveau) => l.filter((m) => dansEtat(m, e) && (!niveau || m.niveau === niveau)).length;
		const bouton = (cle, nom, oui, quoi, ...dedans) => h("button", { type: "button", "data-quoi": "f" + cle, "aria-pressed": oui, "aria-label": nom, "data-bulle": nom, onclick: quoi }, ...dedans);
		vider(tamis,
			[1, 2, 3, 4].map((k) => bouton(k, `${t(NIVEAUX[k])} (${n(filtre.etat, k)})`, filtre.niveau === k, () => filtrer({ niveau: filtre.niveau === k ? 0 : k }), h("span.crans", { "data-niveau": k }, [1, 2, 3, 4].map((q) => h("i", { class: q <= k ? "plein" : null }))))),
			ETATS.map(([cle, nom, dessin]) => bouton(cle, `${t(nom)} (${n(cle, filtre.niveau)})`, filtre.etat === cle, () => filtrer({ etat: filtre.etat === cle ? "tout" : cle }), icone(dessin))),
			bouton("liste", t("Tout voir en liste"), filtre.liste, () => filtrer({ liste: !filtre.liste }), icone("liste")));
		vider(coins, S.domaines.map((d) => {
			const seul = d.rayons.length === 1 && d.rayons[0].nom === d.nom, e = section === "module" ? epreuves().filter((x) => x.domaine === d.nom) : [], epreuve = e.find((x) => !x.reussie) || e[0], prets = aPrendre(d.livres.map((x) => x.m));
			return h("section", { "--c": d.couleur },
				seul && !epreuve ? null : h("header", null, h("h2", null, d.nom), epreuve ? h("a.vers-epreuve", { href: adresseEpreuve(epreuve), "data-quoi": "e" + d.nom, "aria-label": t("Passer l'épreuve : {0}", d.nom) }, icone("sablier"), t("Épreuve")) : null, prets.length && !enTravail() ? h("button.tout-prendre", { type: "button", "data-quoi": "i" + d.nom, "data-bulle": t("Tout installer ({0})", prets.length), "aria-label": t("Tout installer : {0}", d.nom), onclick: () => prendreTout(d) }, icone("plus")) : null),
				d.rayons.map((r) => {
					r.traits = r.livres.map((x) => h("i", { "--k": x.m.etat === "bientot" ? "var(--bord)" : teinte(x), "--h": `${62 + graine(x.id) % 38}%` }));
					return r.b = h("button.coin", { type: "button", "data-quoi": "r" + r.nom, onclick: () => { const k = r.armoires.indexOf(ici.a); aller(r.armoires[(k + 1) % r.armoires.length].livres[0]); } }, h("span", null, r.court), h("i.tranches", { "aria-hidden": "true" }, r.traits));
				}));
		}));
	}

	function prendreTout(d) {
		const b = boutonLot(d.livres.map((x) => x.m), t("Tout installer"), " fine");
		if (!b) return;
		vider(lots, b);
		b.click();
		peindreCote();
	}

	function peindreLots() {
		if (enTravail() && lots.querySelector(".travaille")) return;
		const l = (cherche ? trouves : S.suite).map((x) => x.m), majs = etat.modules.filter((m) => m.etat === "maj" && !m.manque.length);
		if (majs.length && !cherche && !enTravail()) { vider(lots, boutonLot(majs, t("Tout mettre à jour"), " fine or")); return; }
		vider(lots, enTravail() || aPrendre(l).length ? boutonLot(l, cherche ? t("Installer ces livres") : t("Tout installer"), " fine") : null);
	}

	const infos = (l, tout) => { const m = l.m; return [m.niveau ? t(NIVEAUX[m.niveau]) : "", m.semaines ? accord(m.semaines, "{0} semaine", "{0} semaines") : "", m.genre === "cursus" && l.titres.length ? compte(l.titres.length) : "", m.etat === "pret" ? "" : etatDe(m), tout && m.version && m.etat !== "bientot" ? t("version {0}", m.version) : ""].filter(Boolean).join("\u00a0· "); };
	const avancee = (l) => { const p = l.m.genre === "ctf" ? partSerie(l.m) : progres(l.id); return p.total ? h("p.fiche-avancee", { "--c": teinte(l) }, h("span.jauge", null, h("i", { pose: { transform: `scaleX(${p.part})` } })), etoiles(p)) : null; };
	const coeur = (m) => h("button.coeur", { type: "button", "data-quoi": "coeur", "aria-pressed": m.favori, "aria-label": m.favori ? t("Oublier") : t("Garder en favori"), onclick: aimer }, icone("coeur"));

	function bouton(m) {
		const c = etat.chantier, or = (href, dessin, texte) => h("a.touche.or", { href, "data-quoi": "or" }, icone(dessin), texte);
		if (chantier === m.id && !(c.id === m.id && c.fini)) return h("button.touche.or.travaille.pose", { type: "button", disabled: true, "--p": c.id === m.id ? borne(c.etape, 0, 3) / 3 : 0 }, h("i.niveau"), h("span", null, t(ETAPES[borne(c.etape || 1, 1, 3) - 1]) + "…"));
		if (m.etat === "bientot") return h("button.touche", { type: "button", "data-quoi": "or", "aria-pressed": m.favori, onclick: aimer }, icone(m.favori ? "coche" : "cloche"), m.favori ? t("Tu seras prévenu") : t("Me prévenir"));
		if (m.etat === "installe" && m.genre === "projet") return or("#/projet/" + m.court, "serrure", m.suivi ? t("Continuer") : t("Voir le sujet"));
		if (m.etat === "installe" && m.genre === "ctf") return or(adresseSerie(m), "drapeau", t("Ouvrir la série"));
		if (m.etat === "installe" && !notionsDe(m.id).length) return m.id === "stats-des-fous" ? or("#/stats", "courbe", t("Ouvrir mes stats")) : null;
		if (m.etat === "installe") return or("#/ciel/" + m.id, "planete", t("Plonger dedans"));
		return h("button.touche.or", { type: "button", "data-quoi": "or", onclick: installer }, icone("plus"), m.etat === "maj" ? t("Mettre à jour en {0}", m.nouvelle) : t("Installer"), m.etat === "pret" && m.taille ? h("small", null, mo(m.taille)) : null);
	}

	function garder(zone, quoi) {
		const a = document.activeElement, cle = zone.contains(a) && a.dataset.quoi;
		quoi();
		if (cle) (zone.querySelector(`[data-quoi="${CSS.escape(cle)}"]`) || scene).focus({ preventScroll: true });
	}

	function peindreFiche() {
		const l = ici, m = l.m;
		carte.style.setProperty("--c", teinte(l));
		garder(carte, () => vider(carte,
			h("div", null, h("small", null, infos(l)), h("h2", null, m.nom, coeur(m)), h("p", null, m.description), avancee(l)),
			h(".lib-gestes", null, bouton(m), h("button.touche.fine", { type: "button", "data-quoi": "lire", onclick: () => lire(true) }, icone("livres"), t("Ouvrir le livre"), h("kbd", null, t("Entrée"))))));
	}

	function dire() {
		const l = S.armoires, autour = (k) => { const a = l[(ici.a.rang + k + l.length) % l.length]; return a.r.court + (a.part ? " " + a.part : ""); };
		peindreFiche();
		annonce.textContent = `${ici.m.nom}, ${ici.a.r.nom}, ${infos(ici)}`;
		avantLui.hidden = apresLui.hidden = l.length < 2;
		avantLui.querySelector("span").textContent = autour(-1);
		apresLui.querySelector("span").textContent = autour(1);
		for (const d of S.domaines) for (const r of d.rayons) {
			const oui = r === ici.a.r;
			if (!r.b) continue;
			oui ? r.b.setAttribute("aria-current", "true") : r.b.removeAttribute("aria-current");
			r.livres.forEach((x, i) => { r.traits[i].className = oui ? x === ici ? "ici" : x.a === ici.a ? "" : "loin" : ""; });
			if (oui && !cherche) r.b.scrollIntoView({ block: "nearest", inline: "center" });
		}
		if (cherche) for (const b of liste.querySelectorAll("button.trouve")) { const oui = b.livre === ici; oui ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"); if (oui) b.scrollIntoView({ block: "nearest", inline: "nearest" }); }
	}

	function ecrire() {
		const l = ici, m = l.m, mots = plat(champ.value).split(/\s+/).filter((x) => x.length > 1), vise = (x, j) => mots.length && (raisons.get(l) === j || mots.some((q) => plat(x).includes(q)));
		ouvert.style.setProperty("--k", teinte(l));
		garder(gauche, () => vider(gauche,
			h("header", null, h("h2", null, m.nom), coeur(m)),
			h("small", null, infos(l, true)),
			h("p", null, m.description),
			m.permet.length ? h("ul", null, m.permet.map((x) => h("li", null, x))) : null,
			m.manque.length ? h("p.manque", null, t("Il te manque : {0}", m.manque.join(", ")), m.aide?.length ? h("code", null, m.aide.join(" && ")) : null) : null,
			avancee(l), croquis(m),
			h("footer", null, bouton(m), present(m) ? maintenir(h("button.touche.fine.danger", { type: "button", "data-quoi": "retirer" }, h("i.niveau"), h("span", null, t("Maintiens pour retirer"))), retirer) : null)));
		const lien = (x, j) => { const n = l.vifs[j]; return n ? h("a", { href: m.genre === "ctf" ? adresseDefi(n) : adresseNotion(n), "data-quoi": "n" + j }, x, n.etat === 2 ? icone("etoile", t("Validée")) : null) : h("span", null, x); };
		const haut = droite.livre === l ? droite.scrollTop : -1;
		droite.livre = l;
		garder(droite, () => vider(droite, h("h3", null, l.titres.length ? t("Dedans") : m.etat === "bientot" ? t("Bientôt") : m.genre === "projet" ? t("À construire") : t("Dedans")),
			h("small", null, m.genre === "cursus" && l.titres.length ? compte(l.titres.length) : m.contient || (m.etat === "bientot" ? t("Ce livre est en train de s'écrire.") : t("Il s'ajoute à ton Atlas."))),
			l.titres.length ? h("ol", null, l.titres.map((x, j) => h("li", { class: vise(x, j) ? "surligne" : null }, lien(x, j)))) : null));
		const la = droite.querySelector(".surligne");
		droite.scrollTop = haut >= 0 ? haut : la ? Math.max(0, la.offsetTop - 160) : 0;
		pageAvant.hidden = pageApres.hidden = ordre().length < 2;
		pageAvant.querySelector("span").textContent = voisin(-1).m.nom;
		pageApres.querySelector("span").textContent = voisin(1).m.nom;
	}
	function lire(oui) {
		if (oui && attente) aller(trouves[0]);
		lit = oui;
		racine.classList.toggle("lisant", oui);
		lecture.inert = !oui;
		cote.inert = salle.inert = oui;
		if (oui) { ecrire(); gauche.querySelector('[data-quoi="or"]')?.focus({ preventScroll: true }); if (!lecture.contains(document.activeElement)) scene.focus({ preventScroll: true }); } else rendre();
	}
	const feuilleter = (k) => { aller(voisin(k)); droite.livre = null; ecrire(); };

	function fouiller() {
		const mots = plat(champ.value).trim().split(/\s+/).filter(Boolean), id = ici.id;
		clearTimeout(attente);
		attente = 0;
		cherche = mots.length > 0 || filtree() || filtre.liste;
		efface.hidden = !champ.value;
		raisons = new Map();
		trouves = [];
		if (mots.length) {
			const tous = [...livres.values()].filter((l) => passe(l.m)), noter = (flou) => tous.map((l) => [l, noterLivre(l, mots, flou)]).filter((x) => x[1]);
			let l = noter(false);
			if (!l.length || Math.max(...l.map((x) => x[1].total)) < 40) { const flou = noter(true); if (flou.length) l = flou; }
			l.sort((a, b) => b[1].total - a[1].total || (b[0].cle === section) - (a[0].cle === section));
			if (l.length && l[0][1].total > 55) l = l.filter((x) => x[1].total > 20);
			trouves = l.map((x) => x[0]);
			l.forEach(([x, n]) => { if (n.raison >= 0) raisons.set(x, n.raison); });
		} else if (cherche) trouves = ranger(S.suite.filter((l) => passe(l.m)));
		peindreTrouves(mots.length > 0);
		livres.forEach(marquer);
		peindreLots();
		if (mots.length && trouves.length) attente = setTimeout(() => aller(trouves[0]), 170);
		else if (cherche && trouves.length && !trouves.includes(livres.get(id))) aller(trouves[0]);
		dire();
	}
	function peindreTrouves(parMots) {
		const i = Math.max(0, TRIS.findIndex(([cle]) => cle === filtre.tri)), quoi = [filtre.niveau ? t(NIVEAUX[filtre.niveau]) : "", filtre.etat === "tout" ? "" : t(ETATS.find(([cle]) => cle === filtre.etat)[1])].filter(Boolean).join(" · "), haut = liste.scrollTop;
		liste.hidden = !cherche;
		coins.hidden = cherche;
		if (!cherche) { vider(liste); return; }
		garder(liste, () => vider(liste,
			h("header", null, h("h2", null, quoi ? h("b", null, quoi) : null, trouves.length ? accord(trouves.length, "{0} livre", "{0} livres") : parMots ? t("Rien trouvé, essaie un autre mot") : t("Rien ici pour l'instant")),
				parMots ? null : h("button.ordre", { type: "button", "data-quoi": "tri", onclick: () => filtrer({ tri: TRIS[(i + 1) % TRIS.length][0] }) }, icone("filtre"), t(TRIS[i][1])),
				h("button.ordre", { type: "button", "data-quoi": "tout", onclick: () => remettre() }, icone("gauche"), t("Revoir les rayons"))),
			trouves.map((l) => { const b = h("button.trouve", { type: "button", "data-quoi": l.id, "--k": teinte(l), onclick: () => aller(l) }, h("b", null, l.m.nom, present(l.m) ? icone("coche", etatDe(l.m)) : null, l.m.favori ? icone("coeur", t("Favoris")) : null), h("small", null, l.cle === "module" ? l.a.r.court : `${t(SECTIONS.find(([cle]) => cle === l.cle)[1])} · ${l.a.r.court}`, raisons.has(l) ? h("em", null, l.titres[raisons.get(l)]) : null)); b.livre = l; return b; })));
		liste.scrollTop = parMots ? 0 : haut;
	}
	function filtrer(change) {
		Object.assign(filtre, change);
		garde.ecrire("tri", filtre.tri);
		garder(tamis, peindreCote);
		fouiller();
	}
	function remettre() {
		champ.value = "";
		filtrer({ etat: "tout", niveau: 0, liste: false });
		rendre();
	}
	function changer(cle) {
		if (cle === section) return;
		champ.value = "";
		garder(sections, () => aller(livres.get(derniers[cle]) || premier(cle)));
		fouiller();
	}

	function peindrePlace() {
		place.textContent = mo(etat.place);
		jauge.setAttribute("aria-label", t("{0} utilisés", mo(etat.place)));
		disque(cadran, { part: etat.place / etat.limite, cote: 26 });
		if (!panneau.hidden) peindreDisque();
	}
	function peindreDisque() {
		const la = etat.modules.filter((m) => present(m) && m.taille).sort((a, b) => b.taille - a.taille), total = la.reduce((a, m) => a + m.taille, 0), reste = Math.max(0, etat.place - total);
		const parts = [...la.map((m) => ({ nom: m.nom, poids: m.taille, couleur: m.couleur || "" })), { nom: t("Ta progression et tes réglages"), poids: reste, couleur: "" }].filter((x) => x.poids).sort((a, b) => b.poids - a.poids);
		const ligne = (x) => h("li", { "--c": x.couleur || "var(--accent)" }, h("i"), h("span", null, x.nom), h("small", null, mo(x.poids)));
		const grand = h("canvas", { "aria-hidden": "true" }), tous = etat.modules.filter((m) => m.genre !== "interface");
		vider(panneau,
			h("header", null, h("h2", null, t("Place utilisée")), h("button.rond", { type: "button", "aria-label": t("Fermer"), onclick: () => ouvrirDisque(false) }, icone("croix"))),
			h(".disque-corps", null, grand, h("div", null,
				h("p.disque-compte", null, h("b", null, mo(etat.place))),
				h("p", null, t("C'est la place utilisée sur ton ordinateur, modules et progression compris.")))),
			h("ul", null, parts.slice(0, VUS).map(ligne)),
			parts.length > VUS ? h("details.reste-disque", null, h("summary", null, t("Les {0} autres, {1}", parts.length - VUS, mo(parts.slice(VUS).reduce((a, x) => a + x.poids, 0)))), h("ul", null, parts.slice(VUS).map(ligne))) : null,
			boutonLot(tous, t("Installer toute la librairie"), " fine"),
			h("button.touche.fine", { type: "button", onclick: () => reglages("donnees") }, icone("disque"), t("Où sont mes données")));
		arret && arret();
		arret = disque(grand, { part: etat.place / etat.limite, tranches: parts, cote: 60 });
	}
	function ouvrirDisque(oui = panneau.hidden) {
		panneau.hidden = !oui;
		jauge.setAttribute("aria-expanded", oui);
		if (oui) { peindreDisque(); panneau.querySelector("button").focus({ preventScroll: true }); } else { arret && arret(); arret = null; jauge.focus({ preventScroll: true }); }
	}

	async function aimer() {
		const id = ici.id, avant = module(id).favori, zone = lit ? gauche : carte;
		const r = await agir("favori", { id });
		if (r.bien && !avant && !fini) eclat(zone.querySelector(".coeur"), "#e0566b", 18);
	}
	async function installer() {
		const id = ici.id, r = await api("installer", { id });
		if (!r.bien) { depeche({ genre: "alerte", texte: r.message || t("L'installation n'a pas pu commencer.") }); return; }
		chantier = id;
		sonder(200);
		peindreActions();
		const suivre = async () => {
			if (fini) return;
			const c = etat.chantier;
			if (c.id !== id || !c.fini) { avancerPose(); setTimeout(suivre, 90); return; }
			chantier = "";
			await relire();
			if (c.rate) { peindreActions(); depeche({ genre: "alerte", texte: c.message }); return; }
			const m = module(id), l = livres.get(id);
			if (l?.e?.isConnected && !lit) eclat(l.e.querySelector(".couv"), teinte(l), 50);
			depeche({ genre: "bien", texte: notionsDe(id).length ? t("« {0} » est installé.", m.nom) : c.message, action: notionsDe(id).length ? [t("Plonger dedans"), () => { location.hash = "#/ciel/" + id; }] : m.genre === "projet" ? [t("Voir le sujet"), () => { location.hash = "#/projet/" + m.court; }] : m.genre === "ctf" ? [t("Ouvrir la série"), () => { location.hash = adresseSerie(m); }] : null });
		};
		setTimeout(suivre, 90);
	}
	const peindreActions = () => { peindreFiche(); if (lit) ecrire(); };
	function avancerPose() {
		if (etat.chantier.id !== chantier) return;
		racine.querySelectorAll(".pose").forEach((b) => { b.style.setProperty("--p", borne(etat.chantier.etape, 0, 3) / 3); b.querySelector("span").textContent = t(ETAPES[borne(etat.chantier.etape, 1, 3) - 1]) + "…"; });
	}
	async function retirer() {
		const r = await agir("retirer", { id: ici.id });
		depeche({ genre: r.bien ? "info" : "alerte", texte: r.message || t("Je n'ai pas pu le retirer.") });
	}

	function sous(x, y) {
		const l = document.elementsFromPoint(x, y), vus = l.filter((e) => e.closest(".tome > .tranche, .choisi > .couv")).map((e) => e.closest(".tome").livre);
		const m = vus.includes(ici) ? ici : vus.find((q) => q.a === ici.a), proches = l.map((e) => e.closest(".armoire")?.armoire).filter(Boolean);
		return m ? { m, a: ici.a } : proches.includes(ici.a) && Math.abs(x - X0 - W / 2) < ici.a.large * u / 2 ? { a: ici.a } : { m: vus[0], a: vus[0]?.a || proches[0] };
	}
	function survoler(l) {
		if (l === survol) return;
		survol?.e?.classList.remove("survol");
		survol = l;
		survol?.e?.classList.add("survol");
		vitrine.classList.toggle("sur", !!l);
	}
	vitrine.addEventListener("pointerleave", () => survoler(null));
	vitrine.addEventListener("pointerdown", (e) => { if (!e.button) tire = { x: e.clientX, y: e.clientY, s, dernier: e.clientX, t: e.timeStamp, v: 0, fait: false, ...sous(e.clientX, e.clientY) }; });
	addEventListener("pointermove", (e) => {
		if (!tire) { if (e.pointerType === "mouse" && vitrine.contains(e.target)) survoler(sous(e.clientX, e.clientY).m || null); return; }
		const d = e.clientX - tire.x;
		if (!tire.fait && Math.abs(d) < 8) return;
		tire.fait = true;
		vitrine.classList.add("tire");
		tire.v = (tire.dernier - e.clientX) / Math.max(1, e.timeStamp - tire.t) * 1000 / u;
		tire.dernier = e.clientX;
		tire.t = e.timeStamp;
		s = tire.s - d / u;
		reveiller();
	}, { signal });
	function lacher(e) {
		const q = tire;
		tire = null;
		if (!q) return;
		vitrine.classList.remove("tire");
		if (!q.fait) { if (e.type === "pointercancel") return; rendre(); if (q.m) q.m === ici ? lire(true) : aller(q.m); else if (q.a && q.a !== ici.a) aller(q.a.livres[0]); return; }
		v = borne(q.v, -5000, 5000);
		const vise = s + borne(q.v, -2600, 2600) * .22, a = S.armoires.reduce((x, y) => Math.abs(ecart(vise, y.s)) - y.large / 2 < Math.abs(ecart(vise, x.s)) - x.large / 2 ? y : x), serre = a.large > W / u;
		if (a === ici.a && !serre) reveiller(); else aller(serre ? a.livres.reduce((x, y) => Math.abs(ecart(vise, a.s + y.x)) < Math.abs(ecart(vise, a.s + x.x)) ? y : x) : a.livres[0]);
	}
	addEventListener("pointerup", lacher, { signal });
	addEventListener("pointercancel", lacher, { signal });
	let roue = 0, pousse = 0, bloque = 0;
	vitrine.addEventListener("wheel", (e) => {
		if (e.ctrlKey) return;
		e.preventDefault();
		const ms = performance.now(), d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
		if (ms - roue > 200) pousse = 0;
		roue = ms;
		pousse += d;
		if (Math.abs(pousse) < 50 || ms < bloque) return;
		rayon(Math.sign(pousse));
		pousse = 0;
		bloque = ms + 260;
	}, { passive: false });

	function clavier(e, ecrit) {
		const k = e.key, actif = document.activeElement, sens = { ArrowRight: 1, ArrowLeft: -1 }[k], etage = { ArrowDown: 1, ArrowUp: -1, PageDown: 1, PageUp: -1 }[k];
		if (k === "Escape") {
			if (!panneau.hidden) ouvrirDisque(false);
			else if (lit) lire(false);
			else if (champ.value || filtree() || filtre.liste) remettre();
			else if (ecrit) passer(k);
			else return false;
			return true;
		}
		if (!panneau.hidden && panneau.contains(actif)) return false;
		if ((k === "Enter" || k === " ") && !ecrit && actif?.matches("button, a, summary")) return false;
		if (lit) {
			if (sens) feuilleter(sens);
			else if (etage) droite.scrollBy({ top: etage * 110, behavior: calme() ? "auto" : "smooth" });
			else if (k === "Enter") gauche.querySelector('[data-quoi="or"]')?.click();
			else if (k === "Backspace") lire(false);
			else if (k.toLowerCase() === "c") aimer();
			else return false;
			return true;
		}
		if (k === "Enter") { if (cherche && !trouves.length) return false; lire(true); return true; }
		if (etage) { if (attente) aller(trouves[0]); if (!cherche) rayon(etage); else if (trouves.length) aller(voisin(etage)); return true; }
		if (sens && !(ecrit && champ.value)) { aller(voisin(sens)); return true; }
		if ((k === "Home" || k === "End") && !(ecrit && champ.value)) { aller(k === "Home" ? ici.a.livres[0] : ici.a.livres.at(-1)); return true; }
		const rang = /\p{L}/u.test(k) ? 0 : chiffre(e);
		if (ecrit && !champ.value && (k === "?" || rang && rang < 7)) { passer(rang ? String(rang) : k); return true; }
		if (ecrit) return k === "/" && !champ.value;
		if (k === "/") { champ.focus({ preventScroll: true }); champ.select(); return true; }
		if (k.length > 1 || !/\p{L}/u.test(k)) return false;
		champ.value += k;
		champ.focus({ preventScroll: true });
		fouiller();
		return true;
	}
	champ.addEventListener("input", fouiller);
	champ.addEventListener("keydown", (e) => { if (!e.ctrlKey && !e.metaKey && !e.altKey && clavier(e, true)) { e.preventDefault(); e.stopPropagation(); } });
	racine.addEventListener("click", (e) => { if (e.detail && !lit && panneau.hidden && e.target.closest("button")) rendre(); });

	if (voulu in ADRESSES) section = ADRESSES[voulu];
	monde.dormir(true);
	lirePolice();
	scene.append(racine);
	construire(module(voulu) ? voulu : derniers[section]);
	if (!ici) { racine.append(h("p.lib-vide", null, t("Rien ici pour l'instant"))); return { fermer() { monde.dormir(false); } }; }
	peindreCote();
	mesurer();
	fouiller();
	peindrePlace();
	const guet = new ResizeObserver(mesurer);
	guet.observe(vitrine);
	document.fonts?.ready.then(() => { if (!fini) mesurer(); });
	if (!sommaires) fetch("sommaires.json").then((r) => r.json()).then((x) => { sommaires = x; if (fini) return; livres.forEach(sonderTitres); if (champ.value) fouiller(); else { peindreFiche(); if (lit) { droite.livre = null; ecrire(); } } }).catch(() => {});
	setTimeout(() => { if (!fini && !lit && [scene, document.body].includes(document.activeElement)) rendre(); });

	const oublier = suivre(() => { if (!enTravail()) { peindreLots(); garder(cote, peindreCote); } });
	return {
		args([id]) {
			if (id in ADRESSES) changer(ADRESSES[id]);
			else if (livres.has(id)) { champ.value = ""; filtrer({ etat: "tout", niveau: 0, liste: false }); aller(livres.get(id)); }
			return true;
		},
		maj() {
			const change = lirePolice();
			if (change || tampon() !== sceau) {
				construire(ici.id);
				mesurer();
			} else livres.forEach((l) => { l.m = module(l.id); sonderTitres(l); marquer(l); });
			garder(cote, peindreCote);
			if (cherche) fouiller(); else { peindreLots(); dire(); }
			peindrePlace();
			if (lit) ecrire();
		},
		fermer() { fini = true; oublier(); veille.abort(); guet.disconnect(); clearTimeout(attente); cancelAnimationFrame(marche); arret && arret(); monde.dormir(false); },
		touche: (e) => clavier(e, false)
	};
}
