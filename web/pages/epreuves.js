import { h, t, icone, vider, accord, duree, langueDite } from "./outils.js";
import { etat, api, relire, installe, progres, adresseNotion, notionsDe, NIVEAUX } from "./donnees.js";
import { monde } from "./monde.js";
import { relief, eclat } from "./effets.js";
import { depeche } from "./panneaux.js";
import { suivreFleches } from "./ctf.js";
import { croquis } from "./croquis.js";

export const OUVERT = 1, REUSSI = 2;
const SOMMET = "epreuve-sommet";
const CROQUIS = ["programmation", "reseau", "cyber", "donnees", "ordinateur"];
export const adresseEpreuve = (e) => "#/epreuves/" + e.id.slice(8);
export const epreuves = () => etat.epreuves || [];
export const epreuveNommee = (nom) => epreuves().find((e) => e.id === "epreuve-" + nom);
export const rangCourant = (e) => { const i = e.parties.findIndex((p) => p.etat !== 2); return i < 0 ? e.parties.length : i; };
export const adressePassage = (e) => `#/epreuve/${e.id.slice(8)}/${rangCourant(e) + 1}`;
export const cleDomaine = (e) => e.id.split("-")[1];
export const nomEpreuve = (e) => e.id === SOMMET ? t("L'épreuve du sommet") : `${e.domaine}, ${t(NIVEAUX[e.niveau]).toLowerCase()}`;
export const croquisEpreuve = (e, classe) => croquis(e.id === SOMMET ? "sommet" : cleDomaine(e), classe);

export const resteDe = (e) => e.etat === OUVERT ? Math.max(0, e.reste - (performance.now() - etat.recu) / 1000) : 0;
export const enCours = () => epreuves().filter((e) => e.etat === OUVERT && resteDe(e) > 0);
const deux = (n) => String(n).padStart(2, "0");
export const chrono = (s) => { const n = Math.ceil(s), heures = Math.floor(n / 3600); return (heures ? heures + ":" : "") + deux(Math.floor(n / 60) % 60) + ":" + deux(n % 60); };
export const dateDite = (d) => new Date(d + "T12:00").toLocaleDateString(langueDite(), { day: "numeric", month: "long" });

export function compteur(e, fin) {
	const b = h("b.chrono", { role: "timer", "aria-label": t("Temps restant") }), total = e.minutes * 60;
	const battre = () => {
		const r = resteDe(e);
		b.textContent = chrono(r);
		b.style.setProperty("--p", r / total);
		b.classList.toggle("presse", r < Math.min(300, total / 5));
		if (!r) { clearInterval(battement); fin && fin(); }
	};
	const battement = setInterval(() => { b.isConnected ? battre() : clearInterval(battement); }, 500);
	battre();
	return { b, arreter: () => clearInterval(battement) };
}

export const coeurs = (e) => h("p.fautes", { role: "img", "aria-label": t("{0} erreurs sur {1}", e.fautes, etat.maxFautes) }, Array.from({ length: etat.maxFautes }, (_, i) => h("i", { class: i < e.fautes ? "perdue" : null }, icone("coeur"))));
export const bornes = (e) => { const ici = rangCourant(e); return h("ol.bornes", { role: "img", "aria-label": t("question {0} sur {1}", Math.min(ici + 1, e.questions), e.questions) }, Array.from({ length: e.questions }, (_, i) => h("li", { class: i < ici ? "faite" : i === ici && e.etat === OUVERT ? "ici" : null }, i < ici ? icone("coche") : i + 1))); };

export function boutonAbandon(e) {
	let sur = 0;
	const b = h("button.touche.fine", { type: "button", onclick: async () => {
		if (!sur) { vider(b, t("Clique encore pour abandonner")); sur = setTimeout(() => { sur = 0; vider(b, t("Abandonner")); }, 4000); return; }
		clearTimeout(sur);
		await api("epreuve", { id: e.id, arreter: 1 });
		await relire();
	} }, t("Abandonner"));
	return b;
}

function preparation(e) {
	const l = etat.modules.filter((m) => m.genre === "cursus" && m.etat !== "bientot" && (e.id === SOMMET || m.domaine === e.domaine));
	return l.sort((a, b) => Math.abs((a.niveau || 9) - e.niveau) - Math.abs((b.niveau || 9) - e.niveau) || installe(b) - installe(a) || progres(b.id).part - progres(a.id).part).slice(0, 4);
}

function dire(e) {
	if (e.etat === OUVERT && resteDe(e)) return t("en cours");
	if (e.reussie) return t("réussie");
	return e.permise ? duree(e.minutes) : t("fermée");
}

function tableau(scene) {
	const somme = h("p.repare"), grille = h(".tableau-epreuves", { role: "group", "aria-label": t("Les épreuves") }), sommet = h("section"), cours = h("section");
	scene.append(h(".hub.epreuves", null, h("header", null, h("h1", null, t("Les épreuves")), somme),
		h("p.phrase-epreuves", null, t("Du temps limité, des questions qui s'enchaînent dans ton terminal, de plus en plus dures. Trois épreuves réussies à un niveau valident un étage de la montagne.")), cours, grille, sommet));

	function peindre() {
		const l = epreuves(), ici = document.activeElement?.dataset?.epreuve, bons = l.filter((e) => e.reussie).length, haut = l.find((e) => e.id === SOMMET), ouvertes = enCours();
		vider(somme, h("span", null, bons), h("span", null, accord(bons, "réussie sur {0}", "réussies sur {0}").replace(/\d+/, l.length)));
		cours.hidden = !ouvertes.length;
		vider(cours, ouvertes.map((e) => h("a.plaque.reprise-epreuve", { href: adressePassage(e) }, croquisEpreuve(e), h("div", null, h("small", null, t("Une épreuve t'attend")), h("b", null, nomEpreuve(e))), h("span.touche.or", { "aria-hidden": "true" }, t("Continuer"), icone("droite")))));
		vider(grille, h("span"), [1, 2, 3, 4].map((n) => h(".tete-niveau", { class: "tete-niveau n" + n }, h("b", null, t(NIVEAUX[n])), h("small", null, etat.etages[n - 1] >= etat.parEtage ? [icone("coche"), t("étage validé")] : t("{0} sur {1}", etat.etages[n - 1], etat.parEtage)))),
			CROQUIS.map((cle, d) => { const rangee = l.filter((e) => cleDomaine(e) === cle && e.id !== SOMMET); return [h(".tete-domaine", null, croquis(cle), h("b", null, rangee[0]?.domaine)), rangee.map((e) => h("a", { href: adresseEpreuve(e), "data-epreuve": e.id, "--i": d + e.niveau, class: "case-epreuve n" + e.niveau + (e.reussie ? " reussie" : "") + (e.etat === OUVERT ? " ouverte" : ""), "aria-label": `${nomEpreuve(e)}, ${e.sujet}, ${dire(e)}` }, icone(e.reussie ? "coche" : e.etat === OUVERT ? "sablier" : "droite"), h("span", null, h("em", null, t(NIVEAUX[e.niveau])), h("b", null, e.sujet), h("small", null, dire(e)))))]; }));
		if (haut) vider(sommet, relief(h("a", { class: "sommet-epreuve" + (haut.permise ? "" : " fermee") + (haut.reussie ? " reussie" : ""), href: adresseEpreuve(haut) }, croquis("sommet"), h("div", null, h("small", null, haut.reussie ? t("Tu es au sommet") : haut.permise ? t("Elle est ouverte") : t("Elle s'ouvre quand les quatre étages sont validés")), h("h2", null, t("L'épreuve du sommet")), h("p", null, t("Cinq questions, une par domaine, toutes au niveau le plus dur. Quatre heures. C'est la dernière épreuve de l'Atlas."))), icone(haut.permise ? "droite" : "serrure")), 3));
		if (ici) grille.querySelector(`[data-epreuve="${ici}"]`)?.focus({ preventScroll: true });
	}
	peindre();
	return { maj: peindre, args: (a) => !a.length, touche: (ev) => suivreFleches(ev, [...scene.querySelectorAll(".reprise-epreuve, .case-epreuve, .sommet-epreuve")]) };
}

let aFeter = "";
export const celebrer = (id) => { aFeter = id; };
const FIN = { 3: "Le temps est écoulé.", 4: "Trois erreurs, ce passage est fini.", 5: "Tu as arrêté ce passage." };

function page(scene, id) {
	const moi = () => epreuves().find((e) => e.id === id);
	let fete = aFeter === id, occupe = false;
	aFeter = "";
	const tete = h("section.plaque.tete-epreuve"), sujets = h("section"), regles = h("section"), aide = h("section");
	scene.append(h(".hub.epreuve-page", null, h("header", null, h("a.retour", { href: "#/epreuves" }, icone("gauche"), t("Les épreuves"))), tete, sujets, regles, aide));

	async function lancer(b) {
		if (occupe) return;
		occupe = b.disabled = true;
		const r = await api("epreuve", { id });
		await relire();
		occupe = false;
		if (r.bien) { location.hash = adressePassage(moi()); return; }
		depeche({ genre: "alerte", texte: r.message || t("Je n'arrive pas à préparer les fichiers de cette épreuve.") });
		peindre();
	}

	function peindre() {
		const e = moi(), vive = e.etat === OUVERT && resteDe(e) > 0, faites = rangCourant(e);
		const dit = vive ? t("Le temps tourne") : e.etat === REUSSI ? t("Réussie en {0}", duree(Math.max(1, e.temps / 60))) : FIN[e.etat] ? `${t(FIN[e.etat])} ${accord(faites, "{0} question réussie sur {1}", "{0} questions réussies sur {1}").replace("{1}", e.questions)}` : e.reussie ? t("Réussie le {0}", dateDite(e.date)) : t("{0} questions en {1}", e.questions, duree(e.minutes));
		vider(tete, croquisEpreuve(e, "grand"), h(".mots-epreuve", null, h("small", null, dit), h("h1", null, nomEpreuve(e)), e.etat ? bornes(e) : null, e.permise ? null : h("p", null, t("Elle s'ouvre quand les quatre étages de la montagne sont validés."))),
			h(".cote-epreuve", null, h("b.chrono", null, chrono(vive ? resteDe(e) : e.minutes * 60)), vive ? h("a.touche.or.grande", { href: adressePassage(e) }, t("Reprendre"), icone("droite")) : (() => { const b = h("button.touche.or.grande", { type: "button", disabled: !e.permise, onclick: () => lancer(b) }, icone(e.permise ? "sablier" : "serrure"), e.reussie ? t("Repasser l'épreuve") : e.numero ? t("Recommencer") : t("Commencer l'épreuve")); return b; })()));
		vider(sujets, h("h2", null, t("Sur quoi ça porte")), h("ul.sujets-epreuve", null, e.contenu.map((c) => h("li", { class: "n" + c.niveau }, h("b", null, c.sujet), h("small", null, `${accord(c.questions, "{0} question", "{0} questions")} · ${e.id === SOMMET ? c.domaine : t(NIVEAUX[c.niveau]).toLowerCase()}`)))));
		vider(regles, h("h2", null, t("Comment ça se passe")), h("ul.regles-epreuve", null, [
			["sablier", t("Le temps démarre dès que tu commences et ne s'arrête plus, même si tu fermes la page.")],
			["clavier", t("Les questions s'enchaînent dans un vrai terminal. La suivante apparaît quand tu as réussi celle d'avant.")],
			["coeur", t("Trois mauvaises réponses arrêtent l'épreuve. Un programme faux coûte {0} minutes.", etat.penalite)],
			["livres", t("Tu peux chercher et lire tout ce que tu veux. La seule règle : c'est toi qui trouves.")],
			["hasard", t("Tout est tiré pour toi. Si tu recommences, les questions et les données changent.")]
		].map(([d, x]) => h("li", null, icone(d), h("span", null, x)))));
		const l = preparation(e);
		aide.hidden = !l.length;
		vider(aide, h("h2", null, t("Pour te préparer")), h(".prepare-epreuve", null, l.map((m) => { const p = progres(m.id), n = notionsDe(m.id).find((x) => x.etat !== 2); return h("a", { href: installe(m) ? n ? adresseNotion(n) : "#/ciel/" + m.id : "#/librairie/" + m.id, "--c": m.couleur || "var(--accent)" }, croquis(m), h("div", null, h("b", null, m.nom), h("small", null, installe(m) ? t("{0} sur {1}", p.faits, p.total) : t("à installer")))); })));
		if (fete && e.etat === REUSSI) { fete = false; eclat(tete, "#86c98c", 60); depeche({ genre: "bien", texte: t("Épreuve réussie : {0}.", nomEpreuve(e)) }); }
	}
	peindre();
	return {
		args: ([x]) => x && "epreuve-" + x === id,
		maj() { if (!occupe) peindre(); },
		touche: (ev) => { if (ev.key === "Escape") { location.hash = "#/epreuves"; return true; } return suivreFleches(ev, [...scene.querySelectorAll(".tete-epreuve .touche:not(:disabled), .prepare-epreuve a")]); }
	};
}

export function ouvrir(scene, [nom]) {
	monde.poser(document.documentElement.dataset.nuit === "non" ? "petit" : "ombre");
	const e = nom && epreuveNommee(nom);
	if (nom && !e) setTimeout(() => { location.hash = "#/epreuves"; });
	return e ? page(scene, e.id) : tableau(scene);
}
