import { h, t, icone, vider, garde, accorderHumeur, borne, tirer, accord, systemeCalme, crans } from "./outils.js";
import { etat, agir, api, progres, installes, installe } from "./donnees.js";
import { copier, maintenir, rouleaux } from "./effets.js";
import { disque, mo } from "./disque.js";
import { ouvrirPanneau, depeche, fermer } from "./panneaux.js";
import { DOSAGE } from "./dosage.js";

export function cadran() {
	const nombre = rouleaux(etat.reglages.heures), phrase = h("p"), roue = h(".molette", { tabindex: 0, role: "slider", "aria-label": t("Heures par semaine"), "aria-valuemin": 1, "aria-valuemax": 40 }, h("i.repere-molette"), Array.from({ length: 24 }, (_, i) => h("i.cran", { "--a": i * 15 + "deg" })));
	let v = etat.reglages.heures, angle = v * 15, attend = 0, avant = 0;
	const dire = () => {
		const m = installes()[0] || etat.modules.find((x) => x.etat === "pret" && x.duree);
		roue.setAttribute("aria-valuenow", v);
		roue.setAttribute("aria-valuetext", accord(v, "{0} heure par semaine", "{0} heures par semaine"));
		if (!m || !m.duree) { phrase.textContent = ""; return; }
		const reste = m.duree * (1 - (progres(m.id).part || 0)), fin = new Date(Date.now() + Math.max(1, Math.ceil(reste / v)) * 6048e5);
		phrase.textContent = t("À ce rythme, « {0} » est fini vers le {1}.", m.nom, fin.toLocaleDateString(etat.reglages.langue === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long" }));
	};
	const poser = (n, libre) => {
		const neuf = borne(Math.round(n), 1, 40);
		if (!libre) angle = neuf * 15;
		roue.style.setProperty("--tour", angle + "deg");
		if (neuf === v) return;
		v = neuf;
		nombre.vers(v);
		dire();
		clearTimeout(attend);
		attend = setTimeout(() => agir("reglage", { cle: "heures", valeur: v }), 450);
	};
	const angleDe = (e) => { const r = roue.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
	tirer(roue, {
		debut: (e) => { avant = angleDe(e); roue.classList.add("tenue"); },
		bouge: (_x, _y, d) => { const a = angleDe(d.ev), pas = ((a - avant + 540) % 360) - 180; avant = a; angle = borne(angle + pas, 15, 600); poser(angle / 15, true); },
		fin: () => { roue.classList.remove("tenue"); poser(v); }
	});
	roue.addEventListener("keydown", (e) => { const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key]; if (s) { e.preventDefault(); e.stopPropagation(); poser(v + s); } });
	const cran = crans(90);
	roue.addEventListener("wheel", (e) => { if (e.ctrlKey) return; e.preventDefault(); poser(v - cran(e)); }, { passive: false });
	roue.style.setProperty("--tour", angle + "deg");
	dire();
	return h(".cadran", null, roue, h("div", null, h("strong", null, nombre, h("span", null, t("h par semaine"))), phrase));
}

export function teintes(peintres) {
	const boite = h(".themes", { role: "radiogroup", "aria-label": t("Couleurs") });
	const peindre = () => {
		const f = boite.contains(document.activeElement);
		vider(boite, etat.themes.map((x) => h("button.theme", { type: "button", role: "radio", "aria-checked": x.id === etat.reglages.couleurs, onclick: () => agir("reglage", { cle: "couleurs", valeur: x.id }) }, h("i.nuancier", { "--f": x.fond, "--p": x.panneau, "--a": x.accent, "--t": x.clair, "--b": x.bien }, h("i"), h("i"), h("i")), x.nom)));
		if (f) boite.querySelector('[aria-checked="true"]')?.focus();
	};
	peindre();
	peintres.push(peindre);
	return boite;
}

export function explication() {
	return h("ul.garde", null,
		h("li", null, icone("dossier"), h("div", null, h("b", null, t("Un seul dossier, chez toi")), h("p", null, t("Tout est rangé sur ton ordinateur. Pas de compte, et rien n'est envoyé.")))),
		h("li", null, icone("lettre"), h("div", null, h("b", null, t("Des fichiers texte")), h("p", null, t("Tu peux les ouvrir, les copier ou les effacer sans l'outil.")))),
		h("li", null, icone("coeur"), h("div", null, h("b", null, t("Ta progression survit à tout")), h("p", null, t("Retirer un module, changer de version ou fermer la page n'efface rien.")))));
}

export function mesDonnees() {
	const tableau = h("table.donnees"), sortie = h("p.sauvee", { role: "status" }), cadre = h("canvas", { "aria-hidden": "true" });
	const taille = (o) => o < 1024 ? t("{0} octets", o) : mo(Math.round(o / 1024));
	api("donnees").then((r) => {
		if (!r.bien) return;
		vider(tableau, h("tbody", null, r.fichiers.filter((f) => f.present).map((f) => h("tr", null, h("th", { scope: "row" }, h("code", null, f.nom)), h("td", null, f.texte), h("td", null, taille(f.octets))))));
	});
	setTimeout(() => disque(cadre, { part: etat.place / etat.limite, tranches: etat.modules.filter((m) => installe(m) && m.taille).map((m) => ({ poids: m.taille, couleur: m.couleur })), cote: 44 }), 60);
	return [
		explication(),
		h(".ligne-disque", null, cadre, h("div", null, h("p.disque-compte", null, h("b", null, mo(etat.place))), h("p", null, t("C'est la place utilisée sur ton ordinateur, modules et progression compris.")))),
		h(".reglage", null, h("h4", null, t("Le dossier")), copier(h("button.commande", { type: "button", "aria-label": t("Copier le dossier") }, h("code", null, etat.dossier), icone("copier")), etat.dossier)),
		h(".reglage", null, h("h4", null, t("Ce qu'il contient")), tableau),
		h(".reglage", null, h("h4", null, t("Garder une copie")),
			h("p", null, t("Un seul fichier avec toute ta progression. Sur un autre ordinateur, reprends-le avec :"), " ", h("code", null, "adf donnees reprendre")),
			h("button.touche.fine", { type: "button", onclick: async (e) => { const b = e.currentTarget; b.disabled = true; const r = await api("sauvegarder", { oui: 1 }); b.disabled = false; vider(sortie, r.bien ? [icone("coche"), h("code", null, r.chemin)] : r.message); } }, icone("disque"), t("Faire une sauvegarde")), sortie)
	];
}

const nu = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function reglages(voulu) {
	const peintres = [];
	const groupe = (titre, note, boite) => h(".reglage", null, h("h4", null, titre), note ? h("p", null, note) : null, boite);
	const radios = (titre, note, valeurs, noms, actuel, poser, dessiner) => {
		const boite = h(".choix", { role: "radiogroup", "aria-label": titre });
		const peindre = () => {
			const rang = [...boite.children].indexOf(document.activeElement);
			vider(boite, valeurs.map((v, i) => { const oui = actuel(v, i); return h("button", { type: "button", role: "radio", "aria-checked": oui, onclick: async (e) => { const q = [...boite.children].indexOf(e.currentTarget); await poser(v); peindre(); boite.children[q]?.focus(); } }, dessiner ? dessiner(v) : null, noms[i]); }));
			if (rang >= 0) boite.children[rang]?.focus();
		};
		boite.addEventListener("keydown", (e) => {
			const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key], l = [...boite.children];
			if (s) { e.preventDefault(); l[borne(l.indexOf(document.activeElement) + s, 0, l.length - 1)].focus(); }
		});
		peindre();
		peintres.push(peindre);
		return groupe(titre, note, boite);
	};
	const choix = (titre, note, cle, valeurs, noms, dessiner) => radios(titre, note, valeurs, noms, (v, i) => etat.reglages[cle] === (typeof etat.reglages[cle] === "number" ? i : v), (v) => agir("reglage", { cle, valeur: v }), dessiner);
	const local = (titre, note, cle, defaut, valeurs, noms) => radios(titre, note, valeurs, noms, (v) => garde.lire(cle, defaut) === v, (v) => { garde.ecrire(cle, v); accorderHumeur(); });
	const oui_non = [t("Oui"), t("Non")];
	const nom = h("input.champ-nom", { type: "text", maxlength: 24, autocomplete: "off", spellcheck: "false", value: etat.reglages.nom, "aria-label": t("Ton nom"), onchange: (e) => agir("reglage", { cle: "nom", valeur: e.target.value.trim() }) });
	const essai = (genre, texte, dessin) => h("button.touche.fine", { type: "button", onclick: () => agir("essai-avis", { genre }) }, icone(dessin), texte);

	const parties = [
		["toi", "coeur", t("Toi"), () => [
			groupe(t("Ton nom"), t("Il reste sur ton ordinateur."), nom),
			groupe(t("Ton rythme"), t("Il sert à calculer la durée de chaque module."), cadran()),
			groupe(t("Le guide du début"), t("Reprends toutes les questions, et change tes conseils."), h("button.touche.fine", { type: "button", onclick: async () => { fermer(); (await import("./guide.js")).guide(); } }, icone("droite"), t("Refaire le guide")))]],
		["demarrage", "planete", t("Démarrage"), () => [
			choix(t("Ouvrir dans"), t("Où l'outil s'ouvre quand tu écris adf. La version web s'ouvre toute seule dans ton navigateur."), "interface", ["web", "terminal"], [t("Le navigateur"), t("Le terminal")]),
			choix(t("Premier écran"), t("Ce qui s'ouvre quand tu lances l'outil."), "depart", ["accueil", "librairie", "notions"], [t("La planète"), t("La librairie"), t("Mon parcours")]),
			choix(t("Terminal des défis"), t("Celui de l'Atlas est le même pour tout le monde et t'explique tes erreurs. Le tien garde tes raccourcis."), "coquille", ["atlas", "mienne"], [t("Celui de l'Atlas"), t("Le mien")]),
			choix(t("Langue"), t("La langue des menus. Les notions restent en français."), "langue", ["fr", "en"], ["Français", "English"]),
			choix(t("Mises à jour"), t("Comment recevoir les nouvelles versions."), "maj", ["demander", "auto", "jamais"], [t("Me demander avant"), t("Automatiques"), t("Ne pas chercher")])]],
		["couleurs", "plume", t("Couleurs"), () => [
			groupe(t("L'atelier des styles"), t("La planète, les couleurs, l'écriture, tes images : tout se change au même endroit."), h("a.touche.or", { href: "#/styles", onclick: () => fermer() }, icone("plume"), t("Ouvrir l'atelier"))),
			groupe(t("Le thème"), t("Il change tout : la page, la planète et le terminal."), teintes(peintres)),
			choix(t("Couleur forte"), t("La couleur du titre, des touches et de la sélection."), "accent", ["theme", "or", "bleu", "vert", "rose", "rouge", "violet", "blanc"], [t("Celle du thème"), t("Or"), t("Bleu"), t("Vert"), t("Rose"), t("Rouge"), t("Violet"), t("Blanc")], (v) => h("i", { class: "pastille " + v }))]],
		["ciel", "etoile", t("Planète et ciel"), () => [
			choix(t("Fond"), t("Ce qui se trouve derrière les menus."), "decor", ["planete", "etoiles", "aucun"], [t("Planète et étoiles"), t("Étoiles seules"), t("Rien")]),
			choix(t("Planète"), "", "planete", ["terre", "ambre", "glace", "braise", "violette"], [t("Terre"), t("Ambre"), t("Glace"), t("Braise"), t("Violette")], (v) => h("i", { class: "bille " + v })),
			choix(t("Vitesse de la planète"), "", "vitesse", ["normale", "rapide", "arretee", "lente"], [t("Normale"), t("Rapide"), t("Arrêtée"), t("Lente")]),
			choix(t("Sens de rotation"), "", "sens", ["droite", "gauche"], [t("Vers la droite"), t("Vers la gauche")]),
			choix(t("Étoiles"), "", "etoiles", ["normal", "beaucoup", "peu"], [t("Normal"), t("Beaucoup"), t("Peu")]),
			choix(t("Étoiles filantes et comètes"), "", "filantes", ["oui", "non"], oui_non)]],
		["mouvement", "courbe", t("Mouvement"), () => [
			choix(t("Animations"), t("« Aucune » coupe tout : plus calme, et plus léger pour un vieil ordinateur."), "animations", ["toutes", "douces", "aucune"], [t("Toutes"), t("Douces"), t("Aucune")]),
			local(t("Ressenti des boutons"), "", "ressenti", "souple", ["sec", "souple", "rebondi"], [t("Sec"), t("Souple"), t("Rebondi")]),
			systemeCalme() ? local(t("Ton ordinateur demande moins de mouvement"), "", "forcer", "", ["", "1"], [t("Respecter"), t("Tout montrer quand même")]) : null]],
		["notions", "livres", t("Librairie et notions"), () => [
			choix(t("Modules en préparation"), t("Cache ce qui n'est pas encore prêt."), "preparation", ["montrer", "cacher"], [t("Montrer"), t("Cacher")]),
			choix(t("Langue des liens"), t("Quels liens montrer, et dans quel ordre."), "liens", ["francais-avant", "tous", "francais", "anglais-avant"], [t("Français d'abord"), t("Ordre normal"), t("Français seulement"), t("Anglais d'abord")]),
			choix(t("Ouvrir un lien"), t("Ce que fait un clic sur un lien."), "ouverture", ["navigateur", "copier"], [t("Dans un nouvel onglet"), t("Copier l'adresse")])]],
		["defis", "drapeau", t("Défis"), () => [
			choix(t("Défis du jour"), t("Des petits défis choisis pour toi chaque jour."), "jour", ["oui", "non"], oui_non),
			...DOSAGE().map(([cle, titre, note, valeurs, noms]) => choix(titre, note, cle, valeurs, noms))]],
		["avis", "cloche", t("Notifications"), () => [
			choix(t("Lesquelles recevoir"), t("Les mises à jour, les problèmes et les bonnes nouvelles. Jamais pendant un défi."), "notifications", ["toutes", "importantes", "aucune"], [t("Toutes"), t("Importantes seulement"), t("Aucune")]),
			groupe(t("Essayer une notification"), t("Elle arrive en haut à droite, puis reste dans la cloche."), h(".rangee", null, essai("info", t("Information"), "lettre"), essai("bien", t("Bonne nouvelle"), "etoile"), essai("alerte", t("Problème"), "croix")))]],
		["clavier", "clavier", t("Clavier"), () => [
			choix(t("Touches de déplacement"), t("H J K L sont les flèches de Vim, un éditeur très utilisé dans le terminal."), "touches", ["fleches", "vim"], [t("Flèches"), t("Flèches et H J K L")]),
			groupe(t("Toutes les touches"), "", h("button.touche.fine", { type: "button", onclick: async () => { fermer(); (await import("./panneaux.js")).aide(); } }, icone("clavier"), t("Voir la liste")))]],
		["terminal", "sortie", t("Dans le terminal"), () => [
			h("p.note", null, t("Ces réglages changent seulement la version terminal.")),
			choix(t("Titre"), t("Le style des grandes lettres de l'accueil."), "titre", ["degrade", "uni", "arc"], [t("Dégradé"), t("Une seule couleur"), t("Arc-en-ciel")]),
			choix(t("Cadres"), t("La forme des bords."), "cadres", ["rond", "droit", "double", "epais"], [t("Arrondis"), t("Droits"), t("Doubles"), t("Épais")]),
			choix(t("Images par seconde"), t("Plus il y en a, plus c'est fluide, et plus ça demande au processeur."), "images", ["30", "60", "20", "12", "6"], ["30", "60", "20", "12", "6"]),
			choix(t("Montrer les commandes"), t("Écrit en bas la commande qui fait la même chose, pour t'habituer au terminal."), "commandes", ["oui", "non"], oui_non),
			choix(t("Ordre des modules"), "", "tri", ["prets", "nom", "niveau", "duree"], [t("Prêts d'abord"), t("Par nom"), t("Par niveau"), t("Par durée")]),
			choix(t("Après une notion vue"), "", "apres", ["suivante", "rester"], [t("Notion suivante"), t("Rester")]),
			choix(t("Notions déjà vues"), "", "vues", ["montrer", "cacher"], [t("Montrer"), t("Cacher")]),
			choix(t("Demander avant d'installer"), t("Montre la taille et l'origine avant de télécharger."), "confirmer", ["oui", "non"], oui_non),
			choix(t("Retenir mes recherches"), t("Tes 8 dernières recherches, gardées sur ton ordinateur seulement."), "memoire", ["oui", "non"], oui_non)]],
		["donnees", "disque", t("Mes données"), mesDonnees],
		["neuf", "croix", t("Remettre à neuf"), () => [
			groupe(t("Oublier mes recherches"), t("Efface la mémoire de recherche."), h("button.touche.fine", { type: "button", onclick: async () => { const r = await api("oublier", { oui: 1 }); depeche({ genre: r.bien ? "bien" : "alerte", texte: r.bien ? t("Tes recherches sont effacées.") : t("Je n'ai pas pu l'enregistrer.") }); } }, t("Effacer"))),
			groupe(t("Tout remettre comme au début"), t("Tes réglages seulement. Ta progression et tes modules restent."), maintenir(h("button.touche.fine.danger", { type: "button" }, h("i.niveau"), h("span", null, t("Maintiens pour remettre"))), async () => { ["ressenti", "forcer", "filtre"].forEach((c) => garde.ecrire(c, "")); await agir("remettre", { oui: 1 }); depeche({ genre: "bien", texte: t("Tes réglages sont comme au début.") }); }))]],
		["page", "info", t("Cette page"), () => [
			groupe(t("Version {0}", etat.version), t("Elle tourne sur ton ordinateur, et personne d'autre ne peut l'ouvrir. Fermer l'onglet ne perd rien."), h("button.touche.fine.danger", { type: "button", onclick: () => api("fermer", { oui: 1 }) }, t("Arrêter la version web")))]]
	];

	const corps = h(".reglages-corps", { tabindex: -1 }), sommaire = h("nav.reglages-sommaire", { "aria-label": t("Réglages") });
	const champ = h("input", { type: "search", placeholder: t("Chercher un réglage"), autocomplete: "off", spellcheck: "false", "aria-label": t("Chercher un réglage") });
	const rien = h("p.note", { hidden: true }, t("Aucun réglage avec ce mot."));
	let ici = parties.some((p) => p[0] === voulu) ? voulu : garde.lire("reglages", "toi");
	const sections = parties.map(([id, dessin, titre, faire]) => ({ id, titre, dessin, corps: h("section", { "data-id": id }, h("h3", null, icone(dessin), titre), faire()) }));
	vider(corps, sections.map((s) => s.corps), rien);
	vider(sommaire, h("label.champ-reglage", null, icone("loupe"), champ), sections.map((s) => h("button", { type: "button", "data-id": s.id, onclick: () => { champ.value = ""; montrer(s.id); } }, icone(s.dessin), h("span", null, s.titre))));
	function montrer(id) {
		ici = id;
		garde.ecrire("reglages", id);
		sections.forEach((s) => { s.corps.hidden = s.id !== id; s.corps.querySelectorAll(".reglage").forEach((r) => { r.hidden = false; }); });
		sommaire.querySelectorAll("button").forEach((b) => b.setAttribute("aria-current", b.dataset.id === id));
		rien.hidden = true;
		corps.scrollTop = 0;
	}
	champ.addEventListener("input", () => {
		const q = nu(champ.value.trim());
		if (!q) { montrer(ici); return; }
		let vus = 0;
		sections.forEach((s) => {
			const entier = nu(s.titre).includes(q);
			let n = 0;
			s.corps.querySelectorAll(".reglage").forEach((r) => { const oui = entier || nu(r.textContent).includes(q); r.hidden = !oui; n += oui; });
			s.corps.hidden = !n;
			vus += n;
		});
		sommaire.querySelectorAll("button").forEach((b) => b.setAttribute("aria-current", false));
		rien.hidden = vus > 0;
	});
	sommaire.addEventListener("keydown", (e) => {
		const s = { ArrowDown: 1, ArrowUp: -1 }[e.key], l = [...sommaire.querySelectorAll("button")];
		if (!s) return;
		e.preventDefault();
		const b = l[borne(l.indexOf(document.activeElement) + s, 0, l.length - 1)];
		b.focus();
		b.click();
	});
	montrer(ici);
	if (ouvrirPanneau("reglages", t("Réglages"), h(".reglages", null, sommaire, corps), () => peintres.forEach((f) => f()))) sommaire.querySelector('[aria-current="true"]').focus({ preventScroll: true });
}
