import { h, t, icone, vider, accord, calme } from "./outils.js";
import { etat, etoiles, NIVEAUX } from "./donnees.js";
import { monde } from "./monde.js";
import { dechiffrer, relief } from "./effets.js";
import { machine } from "./machine.js";
import { boutonLot, installerLot, enTravail, prenable } from "./installation.js";
import { series, serieDe, partSerie, partiesDe, prochainDe, adresseSerie, adresseDefi, embleme, crans } from "./series.js";
import { carteHome } from "./home.js";
import { mo } from "./disque.js";
import { reprendre } from "./crypte.js";
import { tutoriel } from "./tutoriel.js";

const TOUS = "";
let theme = TOUS, niveau = 0;

export function carteSerie(s, i) {
	const p = partSerie(s), fini = p.total && p.faits === p.total;
	return relief(h("a", { class: "serie-carte" + (fini ? " finie" : "") + (s.installe ? "" : " a-prendre"), href: adresseSerie(s), "--c": s.couleur || "var(--accent)", "--i": i },
		h(".serie-image", null, embleme(s), fini ? h("i.cachet", null, icone("coche")) : null),
		h(".serie-mots", null,
			h("header", null, h("small", null, s.rayon), crans(s.niveau)),
			h("h3", null, s.nom),
			h("p", null, s.description),
			h("footer", null, s.installe ? [h("span.jauge", null, h("i", { pose: { transform: `scaleX(${p.part})` } })), h("small", null, etoiles(p))] : [h("small", null, s.etat === "pret" ? t("À installer, {0}", mo(s.taille)) : t("en préparation"))], icone("droite")))), 5);
}

function accueil(scene) {
	const somme = h("p.repare"), themes = h("nav.themes-ctf", { "aria-label": t("Thèmes") }), niveaux = h(".themes-ctf.niveaux", { role: "group", "aria-label": t("Niveau") }), rien = h("p.allumes", { "aria-live": "polite" }), grille = h(".series"), haut = h(".ctf-actions");
	const regle = h("details.regle-ctf", { open: !etat.reglages.tuto }, h("summary", null, t("Comment ça marche ?")), h("ol", null,
		h("li", null, t("Chaque défi cache un drapeau. Il ressemble toujours à ceci :"), " ", h("code", null, "flag_des_fous{...}")),
		h("li", null, t("Tu reçois des fichiers. Tu les ouvres dans un vrai terminal, avec les outils que tu veux.")),
		h("li", null, t("Bloqué ? Chaque défi a un indice, un seul, et les notions qui servent."))), h("a.touche.fine", { href: "#/ctf/tuto" }, t("Refaire le tuto"), icone("droite")));
	scene.append(h(".hub.ctf-page", null, h("header", null, h("h1", null, t("Les CTF")), somme, haut), regle, h(".tris-ctf", null, themes, niveaux), rien, grille, carteHome()));
	function peindre() {
		const l = series(), noms = [...new Set(l.map((s) => s.rayon))].sort((a, b) => a.localeCompare(b));
		if (theme && !noms.includes(theme)) theme = TOUS;
		const total = etat.defis.length, faits = etat.defis.filter((d) => d.etat === 2).length;
		vider(somme, h("span", null, faits), h("span", null, total ? accord(total, "drapeau sur {0}", "drapeaux sur {0}") : t("drapeau pour l'instant")));
		if (!enTravail() || !haut.firstChild) vider(haut, boutonLot(l, t("Installer tous les CTF")));
		vider(themes, [TOUS, ...noms].map((n) => h("button", { type: "button", "aria-pressed": n === theme, onclick: () => { theme = n; peindre(); themes.querySelector('[aria-pressed="true"]').focus({ preventScroll: true }); } }, n || t("Tout"), h("small", null, n ? l.filter((s) => s.rayon === n).length : l.length))));
		const dedans = (s) => (!theme || s.rayon === theme) && (!niveau || s.niveau === niveau), n = l.filter(dedans).length, ici = document.activeElement?.dataset?.niveau;
		vider(niveaux, [1, 2, 3, 4].map((k) => h("button", { type: "button", "data-niveau": k, "aria-pressed": niveau === k, onclick: () => { niveau = niveau === k ? 0 : k; peindre(); } }, h("span.crans", null, [1, 2, 3, 4].map((x) => h("i", { class: x <= k ? "plein" : null }))), t(NIVEAUX[k]), h("small", null, l.filter((s) => s.niveau === k && (!theme || s.rayon === theme)).length))));
		if (ici) niveaux.querySelector(`[data-niveau="${ici}"]`)?.focus({ preventScroll: true });
		vider(rien, theme || niveau ? [n ? accord(n, "{0} série allumée", "{0} séries allumées") : t("Aucune série ici pour l'instant. Tout le reste est éteint."), h("button.touche.fine", { type: "button", onclick: () => { theme = TOUS; niveau = 0; peindre(); } }, t("Tout rallumer"))] : null);
		vider(grille, l.sort((a, b) => dedans(b) - dedans(a) || a.niveau - b.niveau).map((s, i) => { const c = carteSerie(s, i); c.classList.toggle("tamisee", !dedans(s)); return c; }));
	}
	peindre();
	return { maj: peindre, touche: (e) => suivreFleches(e, [...grille.querySelectorAll("a")], 3) };
}

export function suivreFleches(e, l, pas = 1) {
	const colonnes = l.length > 1 ? Math.max(1, l.findIndex((x) => x.offsetTop > l[0].offsetTop)) : pas;
	const sens = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: colonnes, ArrowUp: -colonnes }[e.key], i = l.indexOf(document.activeElement);
	if (!sens || !l.length) return false;
	l[i < 0 ? 0 : Math.min(l.length - 1, Math.max(0, i + sens))].focus();
	return true;
}

function serie(scene, id) {
	const tete = h("section.plaque.serie-tete"), corps = h(".parties"), titre = h("h1");
	scene.append(h(".hub.serie-page", null, h("header", null, h("a.retour", { href: "#/ctf" }, icone("gauche"), t("Les CTF"))), tete, corps));
	let dessin = null, avant = null;

	function boutons(s) {
		if (!s.installe) {
			if (!prenable(s)) return h("p.bientot", null, s.manque.length ? t("Il te manque : {0}", s.manque.join(", ")) : t("Cette série n'est pas encore prête."));
			return h("button.touche.or.grande", { type: "button", disabled: enTravail(), onclick: async (e) => { e.currentTarget.classList.add("travaille"); await installerLot([s]); } }, icone("plus"), t("Installer, {0}", mo(s.taille)));
		}
		const n = prochainDe(id);
		return n ? h("a.touche.or.grande", { href: adresseDefi(n) }, n.etat === 1 ? t("Continuer") : t("Commencer"), icone("droite")) : h("p.fini-ctf", null, icone("coche"), t("Tous les drapeaux sont trouvés."));
	}

	function peindre() {
		const s = serieDe(id), p = partSerie(s), parties = partiesDe(id), toile = h("canvas.machine", { "aria-hidden": "true" });
		if (dessin) dessin.arreter();
		dessin = null;
		vider(tete, h(".serie-image", { "--c": s.couleur }, id === "ctf-machine" && s.installe ? toile : embleme(s)),
			h("div", null, titre, h("p", null, s.description),
				h("p.serie-infos", null, crans(s.niveau), h("span", null, t(NIVEAUX[s.niveau])), h("span", null, s.rayon), h("span", null, accord(s.duree, "environ {0} heure", "environ {0} heures"))),
				p.total ? h("p.fiche-avancee", null, h("span.jauge", { "--c": s.couleur }, h("i", { pose: { transform: `scaleX(${p.part})` } })), etoiles(p)) : null,
				boutons(s)));
		if (toile.isConnected) dessin = machine(toile, () => ({ parts: parties.map((x) => x.faits / x.defis.length), choisie: -1, p: etat.palette[0] }));
		if (avant === null) dechiffrer(titre, s.nom); else titre.textContent = s.nom;
		if (!s.installe) { vider(corps, h("section.plaque.apercu", null, h("h2", null, t("Ce que tu vas apprendre")), h("ul", null, s.permet.map((x) => h("li", null, x))), h("p", null, s.contient))); avant = 0; return; }
		const neuf = avant !== null && p.total && avant === 0;
		let rang = 0;
		vider(corps, parties.map((x) => h("section.partie", { "--c": s.couleur || "var(--accent)", class: "partie" + (x.faits === x.defis.length ? " faite" : "") },
			h("header", null, h("h2", null, x.nom), h("small", null, `${x.faits}/${x.defis.length}`)),
			h("ol", null, x.defis.map((d) => { rang++; return h("li", null, h("a.epreuve", { href: adresseDefi(d), class: "epreuve e" + d.etat, "--i": rang },
				h("i.medaillon", null, d.etat === 2 ? icone("coche") : rang),
				h("span", null, h("b", null, d.titre), h("small", null, d.etat === 2 ? t("drapeau trouvé") : d.etat === 1 ? t("en cours") : d.consigne.split("\n")[0])), crans(d.niveau))); })))));
		if (neuf && !calme()) corps.animate([{ opacity: 0, transform: "translateY(20px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
		avant = p.total;
	}
	peindre();
	return {
		maj: peindre,
		fermer() { if (dessin) dessin.arreter(); },
		args: () => false,
		touche(e) {
			if (e.key === "Enter" && document.activeElement.id === "scene") { tete.querySelector(".touche.or")?.click(); return true; }
			return suivreFleches(e, [...corps.querySelectorAll("a")]);
		}
	};
}

export function ouvrir(scene, [nom]) {
	if (nom === "tuto") return tutoriel(scene, () => { location.hash = "#/ctf"; });
	if (!etat.reglages.tuto) return tutoriel(scene, reprendre);
	monde.poser(document.documentElement.dataset.nuit === "non" ? "petit" : "ombre");
	const s = nom && serieDe(nom);
	if (nom && !s) setTimeout(() => { location.hash = "#/ctf"; });
	return s ? serie(scene, s.id) : accueil(scene);
}
