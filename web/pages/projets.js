import { h, t, icone, vider, accord, borne } from "./outils.js";
import { etat, module, notion, adresseNotion, projets, installe, api, relire, sonder } from "./donnees.js";
import { monde } from "./monde.js";
import { dechiffrer, eclat, copier, secouer } from "./effets.js";
import { depeche } from "./panneaux.js";

const NIVEAUX = ["", "Débutant", "Intermédiaire", "Avancé"];
export const adresseProjet = (m) => `#/projet/${m.court}`;
export const volets = (ici) => h("nav.sections", { "aria-label": t("Le Testeur des fous") },
	[["defis", "La machine en panne"], ["projets", "Les projets"]].map(([nom, texte]) => h("a", { href: "#/" + nom, "aria-current": nom === ici ? "page" : null }, t(texte))));

function rendre(texte) {
	const sortie = [];
	let liste = null, brut = null, phrase = null;
	for (const ligne of texte.split("\n")) {
		const famille = /^([+!]) (.+?)\s+[■□]+\s+(\d+)\/(\d+)$/.exec(ligne);
		if (ligne.startsWith("    ")) {
			if (!brut) sortie.push(brut = h("pre"));
			brut.append((brut.textContent ? "\n" : "") + ligne.slice(4));
			phrase = liste = null;
			continue;
		}
		brut = null;
		if (famille) {
			const bons = Number(famille[3]), total = Number(famille[4]);
			sortie.push(h(famille[1] === "+" ? "p.famille.bien" : "p.famille.mal", null, icone(famille[1] === "+" ? "coche" : "croix"), h("span", null, famille[2]), h("i.jauge", { "aria-hidden": "true" }, h("i", { pose: { transform: `scaleX(${bons / total})` } })), h("small", null, `${bons}/${total}`)));
			phrase = liste = null;
		} else if (/^[+!] /.test(ligne)) {
			sortie.push(h(ligne[0] === "+" ? "p.constat.bien" : "p.constat.mal", null, icone(ligne[0] === "+" ? "coche" : "croix"), h("span", null, ligne.slice(2))));
			phrase = liste = null;
		} else if (ligne.startsWith("# ")) {
			sortie.push(h("h3", null, ligne.slice(2)));
			phrase = liste = null;
		} else if (ligne.startsWith("- ")) {
			if (!liste) sortie.push(liste = h("ul"));
			liste.append(h("li", null, ligne.slice(2)));
			phrase = null;
		} else if (!ligne.trim()) phrase = liste = null;
		else if (phrase) phrase.append(" " + ligne);
		else { sortie.push(phrase = h("p", null, ligne)); liste = null; }
	}
	return sortie;
}

const situation = (m) => m.etat === "bientot" ? t("en préparation") : !installe(m) ? t("à installer") : m.suivi === 2 ? t("validé") : m.suivi === 1 ? t("en cours") : t("pas commencé");

function galerie(scene) {
	const cartes = h(".galerie");
	const compte = h("p.repare");
	scene.append(h(".projets", null, h("header", null, h("h1", null, t("Les projets")), volets("projets"), compte), h("p.annonce", null, t("Un projet se code chez toi, avec ton éditeur. Le Testeur des fous le compile et lui donne des cas tirés au hasard, différents à chaque fois.")), cartes));
	const peindre = () => {
		const l = projets(), rang = (m) => installe(m) ? 0 : m.etat === "pret" ? 1 : 2;
		vider(compte, h("span", null, l.filter((m) => m.suivi === 2).length), h("span", null, t("sur {0} validés", l.length)));
		vider(cartes, l.sort((a, b) => rang(a) - rang(b)).map((m, i) => h(m.suivi === 2 ? "a.projet-carte.reussi" : "a.projet-carte", { href: installe(m) ? adresseProjet(m) : "#/librairie/" + m.id, "data-etat": m.etat, "--c": m.couleur || "var(--accent)", "--i": i },
			h("header", null, h("small", null, m.domaine), h("span.crans", { role: "img", "aria-label": t("Difficulté {0} sur 3", m.niveau) }, [1, 2, 3].map((k) => h("i", { class: k <= m.niveau ? "plein" : null })))),
			h("h2", null, m.nom), h("p", null, m.description),
			h("footer", null, h("span", null, situation(m)), m.suivi === 2 ? h("i.cachet", null, icone("coche")) : m.etat === "bientot" ? null : icone(installe(m) ? "droite" : "plus")))));
	};
	peindre();
	return { args: (a) => !a.length, maj: peindre, touche(e) {
		const l = [...cartes.children], i = l.indexOf(document.activeElement), sens = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
		if (!sens) return false;
		l[borne(i + sens, 0, l.length - 1)]?.focus();
		return true;
	} };
}

function etabli(scene, m) {
	const id = m.id;
	let vu = null, suivi = 0, ferme = false, marque = m.suivi;
	const titre = h("h1", null, m.nom), etiquette = h("p.etat-projet"), sujet = h("section.plaque.sujet", { tabindex: 0, "aria-label": t("Le sujet") });
	const actions = h(".actions"), resultats = h("section.plaque.resultats", { "aria-live": "polite", "aria-label": t("Les résultats") }), aides = h(".aides");
	scene.append(h(".projet", null, h("header", null, h("a.retour", { href: "#/projets" }, icone("gauche"), t("Les projets")), titre, etiquette), sujet, h(".atelier-projet", null, actions, resultats, aides)));
	dechiffrer(titre, m.nom);

	function peindreActions() {
		const j = etat.juge, tourne = suivi && j.id === id && !j.fini;
		vider(etiquette, situation(module(id) || m), h("small", null, `${t(NIVEAUX[m.niveau] || NIVEAUX[3])} · ${accord(m.semaines, "{0} semaine", "{0} semaines")}`));
		etiquette.classList.toggle("reussi", (module(id) || m).suivi === 2);
		if (!vu.commence) { vider(actions, h("button.touche.or.grande", { type: "button", onclick: commencer }, t("Commencer"), icone("droite")), h("p", null, t("Je prépare un dossier sur ton ordinateur, avec ton sujet et des exemples."))); return; }
		const commande = `cd "${vu.dossier}"`;
		vider(actions,
			tourne ? h("button.touche.or.grande.travaille", { type: "button", disabled: true, "--p": j.avance / 1000 }, h("i.niveau"), h("span", null, j.texte ? j.texte + "…" : t("Je commence…"))) : h("button.touche.or.grande", { type: "button", onclick: tester }, icone("coche"), t("Tester")),
			copier(h("button.commande", { type: "button", "aria-label": t("Copier la commande") }, h("code", null, commande), icone("copier")), commande),
			h("p", null, t("Colle cette ligne dans ton terminal pour aller dans le dossier. Là-bas, la commande tdf vérifie aussi ton projet.")));
	}

	function peindre() {
		vider(sujet, rendre(vu.sujet.replace(/^# .*\n+/, "")));
		vider(resultats, vu.rapport ? rendre(vu.rapport) : h("p", null, vu.commence ? t("Écris ton programme dans le dossier du projet, puis clique sur Tester. Le Testeur des fous le compile et lui donne 200 cas tirés au hasard.") : t("Tes résultats arriveront ici.")));
		const l = vu.notions.map((n) => notion(n)).filter(Boolean);
		vider(aides, h("h2", null, t("Notions utiles")), l.length ? h("ul", null, l.map((n) => h("li", null, h("a", { href: adresseNotion(n) }, icone(n.etat === 2 ? "etoile" : "creuse"), n.titre)))) : h("p", null, h("a", { href: "#/librairie/" + vu.module }, t("Installe « {0} » pour les lire.", module(vu.module)?.nom || vu.module))));
		aides.hidden = !vu.module;
		peindreActions();
	}

	async function lire() {
		const r = await api("projet?id=" + encodeURIComponent(id));
		if (ferme) return false;
		if (!r.bien) { vider(resultats, h("p", null, t("Ce projet est abîmé. Réinstalle-le."))); return false; }
		vu = r;
		peindre();
		return true;
	}

	async function commencer() {
		const r = await api("commencer", { id });
		if (!r.bien) { depeche({ genre: "alerte", texte: r.message || t("Je n'arrive pas à préparer le dossier du projet.") }); return; }
		await relire();
		await lire();
		actions.querySelector(".touche")?.focus({ preventScroll: true });
	}

	async function tester() {
		if (suivi) return;
		suivi = 1;
		const r = await api("tester", { id });
		if (!r.bien) { suivi = 0; depeche({ genre: "alerte", texte: r.message || t("La vérification n'a pas pu commencer.") }); return; }
		etat.juge = { id, avance: 1, texte: "", fini: false };
		resultats.classList.add("attend");
		peindreActions();
		const suivre = async () => {
			if (ferme) return;
			const x = await api("marque");
			if (x.bien) etat.juge = x.juge;
			if (!x.bien || !x.juge.fini) {
				const b = actions.querySelector(".travaille");
				if (b && x.bien) { b.style.setProperty("--p", x.juge.avance / 1000); b.querySelector("span").textContent = x.juge.texte ? x.juge.texte + "…" : t("Je commence…"); }
				setTimeout(suivre, x.bien ? 160 : 1500);
				return;
			}
			suivi = 0;
			await relire();
			resultats.classList.remove("attend");
			if (!await lire()) return;
			resultats.scrollTop = 0;
			if (x.juge.reussi) { eclat(etiquette, null, 40); eclat(resultats, "#86c98c", 40); if (marque !== 2) depeche({ genre: "bien", texte: t("Projet validé. Bravo.") }); marque = 2; } else secouer(resultats);
			sonder();
			if (document.activeElement === document.body) actions.querySelector(".touche")?.focus({ preventScroll: true });
		};
		setTimeout(suivre, 160);
	}

	lire();
	return {
		args: ([court]) => court === m.court,
		maj() { if (vu && !suivi) lire(); },
		fermer() { ferme = true; },
		touche(e) {
			if (e.key.toLowerCase() === "t" && vu?.commence) { tester(); return true; }
			if (e.key === "Enter" && vu && !vu.commence && !/^(A|BUTTON)$/.test(document.activeElement.tagName)) { commencer(); return true; }
			return false;
		}
	};
}

export function ouvrir(scene, [court]) {
	monde.poser(document.documentElement.dataset.nuit === "non" ? "petit" : "ombre");
	const m = court && projets().find((x) => x.court === court || x.id === court);
	if (m && installe(m)) return etabli(scene, m);
	if (court) setTimeout(() => { location.hash = m ? "#/librairie/" + m.id : "#/projets"; });
	return galerie(scene);
}
