import { h, t, icone, vider, accord, garde } from "./outils.js";
import { etat, projets, installe, api } from "./donnees.js";
import { monde } from "./monde.js";
import { grandTitre } from "./titre.js";
import { secouer } from "./effets.js";
import { depeche } from "./panneaux.js";
import { adresseProjet, adresseDossier, situation } from "./projets.js";
import { joursDe, adresseJour, DESSINS_JOUR } from "./jours.js";

export function ouvrir(scene) {
	monde.poser(document.documentElement.dataset.nuit === "non" ? "petit" : "ombre");
	const toile = h("canvas.titre", { "aria-hidden": "true" });
	const champ = h("input", { type: "text", placeholder: "~/mon-projet", autocomplete: "off", spellcheck: "false", "aria-label": t("Le chemin du dossier"), value: garde.lire("chemin") });
	const liste = h("ul.arbre"), explorateur = h(".explorateur", { hidden: true }), derniers = h(".derniers"), cartes = h(".galerie"), jour = h(".jour-rapide");
	const lancer = async (chemin) => {
		const r = await api("dossiers?ici=" + encodeURIComponent(chemin));
		if (!r.bien) { secouer(formulaire); depeche({ genre: "alerte", texte: t("Je ne trouve pas ce dossier. Vérifie le chemin.") }); return; }
		garde.ecrire("chemin", chemin);
		location.hash = adresseDossier(r.ici);
	};
	const formulaire = h("form.champ-dossier", { onsubmit: (e) => { e.preventDefault(); if (champ.value.trim()) lancer(champ.value.trim()); else champ.focus(); } }, icone("dossier"), champ,
		h("button.touche.fine", { type: "button", "aria-expanded": "false", onclick: (e) => { explorateur.hidden = !explorateur.hidden; e.currentTarget.setAttribute("aria-expanded", !explorateur.hidden); if (!explorateur.hidden) parcourir(champ.value.trim() || "~"); } }, t("Parcourir")),
		h("button.touche.or", { type: "submit" }, icone("coche"), t("Tester")));

	async function parcourir(chemin) {
		let r = await api("dossiers?ici=" + encodeURIComponent(chemin));
		if (!r.bien) r = await api("dossiers?ici=~");
		if (!r.bien || !explorateur.isConnected) return;
		champ.value = r.ici;
		const haut = r.ici.replace(/\/[^/]*$/, "") || "/";
		vider(explorateur, h("header", null, h("code", null, r.ici), h("span", null, r.programmes ? accord(r.programmes, "{0} fichier de code ici", "{0} fichiers de code ici") : t("aucun fichier de code ici"))), liste);
		vider(liste, r.ici === "/" ? null : h("li", null, h("button", { type: "button", onclick: () => parcourir(haut) }, icone("haut"), t("Dossier du dessus"))),
			r.dossiers.map((nom) => h("li", null, h("button", { type: "button", onclick: () => parcourir((r.ici === "/" ? "" : r.ici) + "/" + nom) }, icone("dossier"), nom))));
		liste.scrollTop = 0;
	}

	scene.append(h(".testeur", null,
		h("header", null, h("h1.pour-lecteur", null, t("Le Testeur des fous")), toile),
		h("section.plaque.atelier-dossier", null, h("h2", null, t("Tester un dossier")), h("p", null, t("C, Python, JavaScript ou shell. Il compile, cherche les fuites de mémoire et lance tes exemples.")), formulaire, explorateur, derniers),
		h("section.plaque", null, h("header", null, h("h2", null, t("Les défis du jour")), h("a.lien-suite", { href: "#/defis" }, t("Tout voir"), icone("droite"))), jour),
		h("section.projets-librairie", null, h("header", null, h("h2", null, t("Les projets de la librairie")), h("a.lien-suite", { href: "#/librairie/projets" }, t("Ouvrir la librairie"), icone("droite"))), cartes)));
	const arreter = grandTitre(toile, [{ texte: "LE TESTEUR" }, { texte: "DES FOUS", part: .72, filets: true }]);

	function peindre() {
		vider(derniers, etat.dossiers.length ? [h("h3", null, t("Tes derniers dossiers")), h("ul", null, etat.dossiers.map((d) => h("li", null, h("a", { href: adresseDossier(d.chemin), class: d.bon ? "bien" : "mal" }, icone(d.bon ? "coche" : "croix"), h("span", null, h("b", null, d.chemin.split("/").pop() || "/"), h("small", null, d.chemin)), h("small", null, d.total ? `${d.langage} · ${d.bons}/${d.total}` : d.langage)))))] : null);
		vider(jour, joursDe(0).map((d) => h("a", { href: adresseJour(d), class: d.etat === 2 ? "bien" : null }, icone(d.etat === 2 ? "coche" : DESSINS_JOUR[d.genre]), h("span", null, h("b", null, d.titre), h("small", null, d.nom)))));
		const l = projets(), rang = (m) => installe(m) ? 0 : m.etat === "pret" ? 1 : 2;
		vider(cartes, l.sort((a, b) => rang(a) - rang(b)).slice(0, 9).map((m, i) => h(m.suivi === 2 ? "a.projet-carte.reussi" : "a.projet-carte", { href: installe(m) ? adresseProjet(m) : "#/librairie/" + m.id, "data-etat": m.etat, "--c": m.couleur || "var(--accent)", "--i": i },
			h("header", null, h("small", null, m.domaine), h("span.crans", { role: "img", "aria-label": t("Difficulté {0} sur 4", m.niveau) }, [1, 2, 3, 4].map((k) => h("i", { class: k <= m.niveau ? "plein" : null })))),
			h("h3", null, m.nom), h("p", null, m.description),
			h("footer", null, h("span", null, situation(m)), m.suivi === 2 ? h("i.cachet", null, icone("coche")) : m.etat === "bientot" ? null : icone(installe(m) ? "droite" : "plus")))));
	}
	peindre();
	return {
		maj: peindre,
		fermer: arreter,
		touche(e) {
			if (e.key.toLowerCase() === "t") { champ.focus(); champ.select(); return true; }
			const l = [...scene.querySelectorAll(".derniers a, .jour-rapide a, .galerie a")], i = l.indexOf(document.activeElement), sens = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
			if (!sens) return false;
			l[Math.min(l.length - 1, Math.max(0, i + sens))]?.focus();
			return true;
		}
	};
}
