import { h, t, icone, vider, accord } from "./outils.js";
import { etat, module, notion, adresseNotion, projets, installe, api, relire, sonder, NIVEAUX } from "./donnees.js";
import { monde } from "./monde.js";
import { dechiffrer, eclat, copier, secouer } from "./effets.js";
import { depeche } from "./panneaux.js";
import { accueillirDrapeau } from "./porte.js";

export const adresseProjet = (m) => `#/projet/${m.court}`;
export const adresseDossier = (chemin) => "#/dossier/" + encodeURIComponent(chemin);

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

export const situation = (m) => m.etat === "bientot" ? t("en préparation") : !installe(m) ? t("à installer") : m.suivi === 2 ? t("validé") : m.suivi === 1 ? t("en cours") : t("pas commencé");

const VERIFIE = [["C", "Il compile avec tous les avertissements, puis cherche les fuites de mémoire et les débordements."], ["Makefile", "S'il y en a un, il s'en sert, dans une copie de ton dossier."], ["Python, JavaScript, shell", "Il vérifie que le programme se lit et se lance."], ["Tes exemples", "Il donne chaque entrée à ton programme et compare la réponse."]];

function etabli(scene, { cle, valeur, nom, parent, retour, fiche }) {
	const id = cle === "id" ? valeur : "libre", quoi = { [cle]: valeur };
	let vu = null, suivi = 0, ferme = false, marque = fiche ? fiche().fait : false;
	const titre = h("h1", null, nom), etiquette = h("p.etat-projet"), sujet = h("section.plaque.sujet", { tabindex: 0, "aria-label": t("Le sujet") });
	let rate = "", refus = "";
	const actions = h(".actions"), resultats = h("section.plaque.resultats", { "aria-live": "polite", "aria-label": t("Les résultats") }), aides = h(".aides"), ailleurs = h(".aides.ailleurs");
	scene.append(h(".projet", null, h("header", null, h("a.retour", { href: "#/" + parent }, icone("gauche"), retour), titre, etiquette), sujet, h(".atelier-projet", null, actions, resultats, aides, ailleurs)));
	dechiffrer(titre, nom);

	function peindreActions() {
		const j = etat.juge, f = fiche ? fiche() : null;
		vider(etiquette, f ? [f.texte, h("small", null, f.detail)] : h("small", null, valeur));
		etiquette.classList.toggle("reussi", !!f && f.fait);
		if (!vu.commence) { vider(actions, h("button.touche.or.grande", { type: "button", onclick: commencer }, t("Commencer"), icone("droite")), h("p", null, vu.casse ? t("Je mets le programme cassé dans un dossier, sur ton ordinateur. À toi de trouver le bug.") : vu.drapeau ? t("Je prépare les fichiers dans un dossier, sur ton ordinateur.") : t("Je prépare un dossier sur ton ordinateur, avec ton sujet et des exemples."))); return; }
		const commande = `cd "${vu.dossier}"`, ligne = copier(h("button.commande", { type: "button", "aria-label": t("Copier la commande") }, h("code", null, commande), icone("copier")), commande);
		const neuf = vu.casse || vu.drapeau ? h("button.touche.fine", { type: "button", onclick: refaire }, t("Remettre les fichiers du début")) : null;
		if (vu.drapeau) {
			const champ = h("input", { type: "text", placeholder: "flag_des_fous{…}", autocomplete: "off", spellcheck: "false", "aria-label": t("Ton drapeau"), value: rate });
			vider(actions, h("form.champ-dossier", { onsubmit: (e) => { e.preventDefault(); proposer(champ); } }, icone("drapeau"), champ, h("button.touche.or", { type: "submit" }, t("Vérifier"))), h("p.refus", { role: "status" }, refus), ligne, neuf);
			return;
		}
		vider(actions,
			suivi ? h("button.touche.or.grande.travaille", { type: "button", disabled: true, "--p": j.avance / 1000 }, h("i.niveau"), h("span", null, j.texte ? j.texte + "…" : t("Je commence…"))) : h("button.touche.or.grande", { type: "button", onclick: tester }, icone("coche"), t("Tester")),
			ligne, neuf);
	}

	function peindre() {
		vider(sujet, vu.libre ? [h("h3", null, t("Ce que je vérifie")), h("dl.verifie", null, VERIFIE.map(([a, b]) => h("div", null, h("dt", null, t(a)), h("dd", null, t(b))))), h("h3", null, t("Donner des exemples")), h("p", null, t("Mets-les dans un dossier « exemples », à côté de ton code. Deux fichiers par exemple :")), h("pre", null, "exemples/1.entree\nexemples/1.attendu")] : rendre(vu.sujet.replace(/^# .*\n+/, "")));
		vider(resultats, vu.rapport ? rendre(vu.rapport) : h("p", null, vu.commence ? vu.libre ? t("Clique sur Tester.") : t("Écris ton programme dans le dossier, puis clique sur Tester. Il recevra {0} cas tirés au hasard.", vu.cas) : t("Tes résultats arriveront ici.")));
		resultats.hidden = vu.drapeau;
		const l = vu.notions.map((n) => notion(n)).filter(Boolean);
		vider(aides, h("h2", null, t("Notions utiles")), l.length ? h("ul", null, l.map((n) => h("li", null, h("a", { href: adresseNotion(n) }, icone(n.etat === 2 ? "etoile" : "creuse"), n.titre)))) : h("p", null, h("a", { href: "#/librairie/" + vu.module }, t("Installe « {0} » pour les lire.", module(vu.module)?.nom || vu.module))));
		aides.hidden = !vu.module;
		vider(ailleurs, h("h2", null, t("À lire ailleurs")), h("p", null, t("Des pages d'autres sites. Elles ne sont pas toutes libres : ici, il n'y a que le lien.")), h("ul", null, vu.ailleurs.map((a) => h("li", null, h("a", { href: a.adresse, target: "_blank", rel: "noopener noreferrer" }, icone("sortie"), h("span", null, a.titre, " ", h("small", null, { anglais: t("anglais"), "français": t("français") }[a.langue] || a.langue)))))));
		ailleurs.hidden = !vu.ailleurs.length;
		peindreActions();
	}

	async function lire() {
		const r = await api(`projet?${cle}=${encodeURIComponent(valeur)}`);
		if (ferme) return false;
		if (!r.bien) { vider(resultats, h("p", null, cle === "dossier" ? t("Je ne trouve pas ce dossier. Vérifie le chemin.") : t("Ce projet est abîmé. Réinstalle-le."))); return false; }
		vu = r;
		peindre();
		return true;
	}

	async function commencer() {
		const r = await api("commencer", quoi);
		if (!r.bien) { depeche({ genre: "alerte", texte: r.message || t("Je n'arrive pas à préparer le dossier du projet.") }); return; }
		await relire();
		await lire();
		actions.querySelector("input, .touche")?.focus({ preventScroll: true });
	}

	async function refaire() {
		const r = await api("refaire", quoi);
		depeche({ genre: r.bien ? "info" : "alerte", texte: r.bien ? t("Les fichiers du début sont de retour.") : r.message || t("Je n'arrive pas à préparer les fichiers de ce défi.") });
		if (r.bien) lire();
	}

	const partir = accueillirDrapeau(actions, (recu) => {
		const champ = actions.querySelector("input");
		if (!vu?.drapeau || !champ || !recu) return;
		champ.value = `flag_des_fous{${recu}}`;
		proposer(champ);
	});

	async function proposer(champ) {
		if (!champ.value.trim()) return;
		const r = await api("drapeau-jour", { ...quoi, reponse: champ.value.trim() });
		rate = r.bon ? "" : champ.value;
		refus = r.bon ? "" : r.bien ? t("Ce n'est pas le bon drapeau.") : t("La vérification n'a pas répondu. Essaie encore.");
		await relire();
		await lire();
		if (r.bon) { gagner(); return; }
		secouer(actions.querySelector("form"));
		actions.querySelector("input")?.select();
	}

	function gagner() {
		eclat(etiquette, null, 40);
		eclat(vu.drapeau ? actions : resultats, "#86c98c", 40);
		if (!marque) depeche({ genre: "bien", texte: id.startsWith("jour-") ? t("Défi du jour réussi.") : t("Projet validé.") });
		marque = true;
		peindreActions();
	}

	async function tester() {
		if (suivi) return;
		suivi = 1;
		const r = await api("tester", quoi);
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
			if (!x.juge.reussi) secouer(resultats); else if (cle === "id") gagner(); else eclat(resultats, "#86c98c", 40);
			sonder();
			if (document.activeElement === document.body) actions.querySelector(".touche")?.focus({ preventScroll: true });
		};
		setTimeout(suivre, 160);
	}

	lire();
	return {
		args: ([x]) => x === valeur || x === fiche?.().court,
		maj() { if (vu && !suivi && !actions.contains(document.activeElement)) lire(); },
		fermer() { ferme = true; partir(); },
		touche(e) {
			if (e.key.toLowerCase() === "t" && vu?.commence && !vu.drapeau) { tester(); return true; }
			if (e.key === "Enter" && vu && !vu.commence && !/^(A|BUTTON)$/.test(document.activeElement.tagName)) { commencer(); return true; }
			return false;
		}
	};
}

export function ouvrir(scene, [quoi], vue) {
	monde.poser(document.documentElement.dataset.nuit === "non" ? "petit" : "ombre");
	if (vue === "dossier" && quoi) return etabli(scene, { cle: "dossier", valeur: quoi, nom: quoi.split("/").pop() || "/", parent: "testeur", retour: t("Le Testeur") });
	if (vue === "jour") {
		const trouver = () => etat.jours.find((d) => d.id === quoi), d = trouver();
		if (d) return etabli(scene, { cle: "id", valeur: d.id, nom: d.titre, parent: "defis", retour: t("Défis"), fiche: () => { const x = trouver() || d; return { fait: x.etat === 2, texte: x.etat === 2 ? t("réussi") : x.nom, detail: x.etat === 2 ? accord(x.essais, "{0} essai", "{0} essais") : x.raison }; } });
	}
	if (vue === "projet") {
		const trouver = () => projets().find((x) => x.court === quoi || x.id === quoi), m = trouver();
		if (m && installe(m)) return etabli(scene, { cle: "id", valeur: m.id, nom: m.nom, parent: "testeur", retour: t("Le Testeur"), fiche: () => { const x = trouver() || m; return { court: x.court, fait: x.suivi === 2, texte: situation(x), detail: `${t(NIVEAUX[x.niveau])} · ${accord(x.semaines, "{0} semaine", "{0} semaines")}` }; } });
		if (m) { setTimeout(() => { location.hash = "#/librairie/" + m.id; }); return {}; }
	}
	setTimeout(() => { location.hash = vue === "jour" ? "#/defis" : "#/testeur"; });
	return {};
}
