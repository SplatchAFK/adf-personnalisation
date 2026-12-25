import { h, t, vider, icone, accord } from "./outils.js";
import { etat, api, agir } from "./donnees.js";
import { monde } from "./monde.js";
import { dechiffrer, eclat } from "./effets.js";
import { visage } from "./portrait.js";
import { mesButs } from "./tuteur.js";

export function ouvrir(scene) {
	monde.poser("petit");
	const titre = h("h1"), corps = h(".profil-corps");
	let version = 0;
	scene.append(h(".parcours.profil", null, titre, corps));
	dechiffrer(titre, t("Mon profil"));

	const choisir = async (cle, valeur) => {
		const r = await agir("portrait", { cle, valeur });
		if (r.bien) await charger();
		const v = corps.querySelector(".grand-visage .visage");
		if (v && r.bien) eclat(v, "#f4bd5b", 24);
	};
	const garde_robe = (cle, nom, liste) => h("section", null, h("header", null, h("h2", null, nom), h("small", null, t("{0} sur {1}", liste.filter((x) => x.ouvert).length, liste.length))),
		h("ul.garde-robe", null, liste.map((x) => h("li", null, h("button", { type: "button", class: x.ouvert ? null : "ferme", "aria-pressed": x.choisi, "aria-disabled": !x.ouvert, "aria-label": x.ouvert ? x.nom : `${x.nom}. ${x.besoin}`, onclick: () => { if (x.ouvert) choisir(cle, x.id); } }, x.lignes ? visage(x, { taille: 5 }) : icone(x.ouvert ? "etoile" : "serrure"), h("b", null, x.nom), h("small", null, x.choisi ? t("Tu le portes") : x.ouvert ? t("À toi") : x.besoin))))));
	const couleurs = (cle, nom, liste, ici) => h(".couleurs-visage", { role: "group", "aria-label": nom }, h("span", null, nom), liste.map((c, i) => h("button", { type: "button", "aria-pressed": i === ici, "aria-label": `${nom} ${i + 1}`, "--c": c, onclick: () => choisir(cle, i) })));

	function peindre(p) {
		const nom = h("input", { type: "text", maxlength: 40, value: etat.reglages.nom || "", placeholder: t("Un fou de plus"), "aria-label": t("Mon nom"), onchange: () => agir("reglage", { cle: "nom", valeur: nom.value }) });
		const chiffre = (n, un, plusieurs, vers, dessin) => h("a", { href: vers }, icone(dessin), h("b", null, n), h("small", null, accord(n, un, plusieurs)));
		vider(corps,
			h("section.plaque.carte-profil", null, h(".grand-visage", null, visage(etat.portrait, { taille: 14, vivant: true, nom: t("Ton personnage") })),
				h("div", null, nom, h("p.mon-titre", null, etat.portrait.titre),
					h(".mes-chiffres", null, chiffre(p.etoiles, "étoile", "étoiles", "#/stats", "etoile"), chiffre(p.drapeaux, "drapeau", "drapeaux", "#/ctf", "drapeau"), chiffre(p.projets, "projet", "projets", "#/testeur", "marteau"), chiffre(p.epreuves, "épreuve", "épreuves", "#/epreuves", "sablier"), chiffre(p.record, "jour de suite", "jours de suite", "#/stats", "courbe")),
					couleurs("peau", t("Peau"), p.peaux, p.peau), couleurs("cheveux", t("Cheveux"), p.meches, p.cheveux),
					h("p.rythme", null, t("Rien ne s'achète ici. Tout se gagne en apprenant, et tout reste sur ton ordinateur.")))),
			garde_robe("titre", t("Mon titre"), p.titres), garde_robe("tete", t("Sur ma tête"), p.tetes), garde_robe("tenue", t("Ma tenue"), p.tenues),
			mesButs(),
			h("a.touche.fine", { href: "#/trophees" }, icone("trophee"), t("Voir ma montagne de trophées")));
	}
	async function charger() {
		const moi = ++version, r = await api("portrait");
		if (moi === version && r.bien && scene.contains(corps)) peindre(r);
	}
	charger();
	return { maj: () => { if (!corps.contains(document.activeElement) || document.activeElement.tagName !== "INPUT") charger(); } };
}
