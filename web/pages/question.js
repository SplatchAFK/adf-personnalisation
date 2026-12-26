import { h, t, icone, vider } from "./outils.js";
import { etat, api, agir, module, notion, adresseNotion } from "./donnees.js";
import { ouvrirPanneau, fermer, quitter } from "./panneaux.js";
import { eclat } from "./effets.js";

const NUANCES = [[30, "Je devine"], [50, "Une chance sur deux"], [70, "Plutôt oui"], [90, "Presque certain"]];

export const reste = () => !!etat.question?.id;

export function ouvrirQuestion() {
	const corps = h(".question-corps");
	let q = etat.question, reponse = "", resultat = null, envoi = false;

	const etapes = () => h("p.question-points", { role: "img", "aria-label": t("{0} sur {1} aujourd'hui", etat.question.faites, etat.question.total) }, Array.from({ length: etat.question.total }, (_, i) => h("i", { class: i < etat.question.faites ? "faite" : null })));

	async function envoyer(sur) {
		if (envoi) return;
		envoi = true;
		const r = await agir("question", { id: q.id, reponse, sur });
		envoi = false;
		if (!r.bien) {
			if (r.coupe) return;
			q = etat.question;
			reponse = "";
			peindre(r.message);
			return;
		}
		resultat = r;
		peindre();
		if (r.note) eclat(corps.querySelector(".question-verdict"), "#86c98c", r.note === 2 ? 34 : 16);
	}

	function assurance() {
		return h("section.assurance", null, h("h3", null, t("Tu es sûr à combien ?")), h("p", null, t("Dis-le avant de voir la réponse. Avec le temps, tu sauras si tu te crois trop ou pas assez.")),
			h(".assurances", null, NUANCES.map(([n, mot]) => h("button", { type: "button", onclick: () => envoyer(n) }, h("b", null, t("{0} %", n)), h("small", null, t(mot))))));
	}

	function chiffre(erreur) {
		const lu = h("p.question-lu", { "aria-live": "polite" }, erreur || t("Un ordre de grandeur suffit. Tu peux aussi écrire ton calcul, comme 70 x 60 x 24."));
		const champ = h("input", { type: "text", maxlength: 60, autocomplete: "off", placeholder: t("Par exemple : 2 millions"), "aria-label": t("Ta réponse, en {0}", q.unite) });
		const suite = h("div");
		let tour = 0;
		champ.addEventListener("input", async () => {
			const moi = ++tour, texte = champ.value.trim();
			reponse = "";
			if (!texte) { vider(suite); return; }
			const r = await api("nombre?" + new URLSearchParams({ nombre: texte }));
			if (moi !== tour || !r.bien) return;
			reponse = r.lu ? texte : "";
			lu.textContent = r.lu ? t("Je lis : {0}", r.lu) : t("Écris un nombre, par exemple 3000 ou 2 millions.");
			if (!r.lu) vider(suite); else if (!suite.firstChild) suite.append(assurance());
		});
		champ.addEventListener("keydown", (e) => { if (e.key === "Enter" && reponse) suite.querySelector("button")?.focus(); });
		return [h("label.champ-nombre", null, champ, h("span", null, q.unite)), lu, suite];
	}

	function peindre(erreur) {
		if (resultat) {
			const r = resultat, mienne = r.mienne || (r.note ? "" : q.choix[reponse - 1]), n = r.notion && notion(r.notion), m = module(r.module.split("/")[0]);
			vider(corps, etapes(), h("p.enonce", null, q.texte),
				h("section", { class: "question-verdict note" + r.note }, h("h3", null, r.mot), mienne ? h("p", null, t("Toi : {0}", mienne)) : null, h("p.bonne", null, t("La réponse : {0}", r.bonne))),
				h("p.pourquoi-reponse", null, r.pourquoi),
				h(".gestes", null, reste() ? h("button.touche.or", { type: "button", onclick: () => { q = etat.question; resultat = null; reponse = ""; peindre(); corps.querySelector("button, input")?.focus(); } }, icone("hasard"), t("Encore une")) : h("button.touche.or", { type: "button", onclick: quitter }, icone("coche"), t("À demain")),
					n ? h("a.touche.fine", { href: adresseNotion(n), onclick: fermer }, icone("livres"), t("Lire la notion")) : m ? h("a.touche.fine", { href: "#/librairie/" + m.id, onclick: fermer }, icone("livres"), t("Le module qui en parle")) : null));
			return;
		}
		if (!q.id) {
			vider(corps, etapes(), h("p.enonce", null, t("Tu as répondu à tout pour aujourd'hui. Demain, une autre question.")));
			return;
		}
		const suite = h("div");
		vider(corps, etapes(), h("p.enonce", null, q.texte),
			q.choix.length ? [h(".propositions", { role: "group", "aria-label": q.texte }, q.choix.map((texte, i) => h("button", { type: "button", "aria-pressed": "false", onclick: (e) => {
				reponse = i + 1;
				corps.querySelectorAll(".propositions button").forEach((b) => b.setAttribute("aria-pressed", b === e.currentTarget));
				if (!suite.firstChild) suite.append(assurance());
			} }, h("i", { "aria-hidden": "true" }, i + 1), h("span", null, texte)))), suite] : chiffre(erreur));
	}
	peindre();
	ouvrirPanneau("question", t("La petite question du jour"), corps, () => {});
}

export function ligneQuestion() {
	const q = etat.question;
	if (!q) return null;
	const finie = q.faites > 0;
	return h("button", { class: "ligne-question" + (finie ? " faite" : ""), type: "button", onclick: ouvrirQuestion }, h("i.case", { "aria-hidden": "true" }, icone(finie ? "coche" : "aide")),
		h("span.tache", null, h("span", null, finie ? t("La petite question du jour") : q.texte), finie && !q.id ? null : h("small", null, finie ? t("une autre, si tu veux") : t("la petite question du jour, une minute"))));
}
