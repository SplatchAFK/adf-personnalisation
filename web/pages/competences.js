import { h, t, icone, vider, accord } from "./outils.js";
import { etat, api, module, installe } from "./donnees.js";
import { monde } from "./monde.js";
import { dechiffrer } from "./effets.js";
import { croquis } from "./croquis.js";
import { ouvrirQuestion, reste } from "./question.js";

const DESSINS = { estimer: "estimer", observer: "lecture-froide", situer: "numerique-monde", parier: "penser-probable", programmer: "compilateurs", outiller: "projet-carnet", web: "navigateur", systeme: "ordinateur", reseau: "ctf-ligne", securite: "ia-securite", enqueter: "ctf-photo", donnees: "visualisation", ia: "reseaux-neurones", maths: "logique", quotidien: "clavier", materiel: "electricite" };
const TEINTES = { estimer: "#ff9f6b", observer: "#c193ff", situer: "#7fd18a", parier: "#6fa8ff", programmer: "#6fa8ff", outiller: "#f1a06e", web: "#5fd0c5", systeme: "#7fd18a", reseau: "#8fd6f2", securite: "#f0708c", enqueter: "#f4bd5b", donnees: "#c193ff", ia: "#e59be0", maths: "#a9b6ff", quotidien: "#f4bd5b", materiel: "#ff9f6b" };
const PREMIERS = 5;

export function ouvrir(scene, [voulue]) {
	monde.poser("petit");
	const titre = h("h1"), corps = h(".competences-corps");
	let ouverte = voulue || "", version = 0;
	scene.append(h(".parcours.competences", null, titre, corps));
	dechiffrer(titre, t("Compétences des fous"));

	const rangs = (c) => h("span.rangs", { "aria-hidden": "true" }, [1, 2, 3, 4, 5].map((k) => h("i", { class: k <= c.niveau ? "plein" : null }, k === c.niveau + 1 ? h("b", { pose: { transform: `scaleX(${c.part / 1000})` } }) : null)));

	function savoirs(c) {
		const acquis = c.savoirs.filter((s) => s.acquis), suite = c.savoirs.filter((s) => !s.acquis), m = module(c.suivant);
		const ligne = (s) => h("li", { class: s.acquis ? "acquis" : null }, icone(s.acquis ? "coche" : "etoile"), h("span", null, s.texte), h("a", { href: "#/ciel/" + s.module }, module(s.module)?.nom));
		const bloc = (nom, l) => l.length ? h("section", null, h("h4", null, nom), h("ul", null, l.slice(0, PREMIERS).map(ligne)), l.length > PREMIERS ? h("details", null, h("summary", null, t("Voir les {0} autres", l.length - PREMIERS)), h("ul", null, l.slice(PREMIERS).map(ligne))) : null) : null;
		return h(".savoir-faire", null, bloc(t("Tu sais déjà"), acquis), bloc(t("Ce qui vient"), suite),
			c.ailleurs ? h("p.rien", null, accord(c.ailleurs, "{0} autre savoir-faire t'attend dans la librairie.", "{0} autres savoir-faire t'attendent dans la librairie.")) : null,
			m ? h("a.touche.fine", { href: installe(m) ? "#/ciel/" + m.id : "#/librairie/" + m.id }, icone(installe(m) ? "droite" : "plus"), installe(m) ? t("Avancer avec {0}", m.nom) : t("Voir {0} dans la librairie", m.nom)) : null);
	}

	function carte(c) {
		const oui = ouverte === c.id;
		return h("article", { class: "competence" + (oui ? " ouverte" : "") + (c.niveau ? "" : " neuve"), "--c": TEINTES[c.id] },
			h("button", { type: "button", "data-id": c.id, "aria-expanded": oui, onclick: () => ouvrirCarte(c.id) },
				croquis(DESSINS[c.id]), h("span.competence-tete", null, h("b", null, c.nom), h("small", null, c.mot), rangs(c), h("span.dit", null, c.dit), h("span.compte", null, c.compte || (c.reflexe ? t("Elle grandit toute seule, avec la petite question du jour.") : t("Pas encore commencée."))))),
			oui ? savoirs(c) : null);
	}

	let recu = null;
	function ouvrirCarte(id) {
		const avant = ouverte;
		ouverte = avant === id ? "" : id;
		for (const x of new Set([avant, id])) {
			const c = recu.competences.find((k) => k.id === x), ancienne = c && corps.querySelector(`[data-id="${x}"]`)?.parentElement;
			if (ancienne) ancienne.replaceWith(carte(c));
		}
		corps.querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true });
	}

	function calibre(k) {
		if (!k.pret) return h("p.rien", null, k.dit);
		const barre = (nom, n) => h("div", null, h("span", null, nom), h("span.jauge", { "aria-hidden": "true" }, h("i", { pose: { transform: `scaleX(${n / 100})` } })), h("b", null, t("{0} %", n)));
		return h(".calibre", null, barre(t("Ce que tu annonces"), k.annonce), barre(t("Quand tu as raison"), k.tenue), h("p", null, k.dit));
	}

	function peindre() {
		const l = recu.competences, tetes = l.filter((c) => c.reflexe), mains = l.filter((c) => !c.reflexe), acquis = l.reduce((a, c) => a + c.acquis, 0), q = etat.question;
		vider(corps,
			h("p.competences-mot", null, t("Personne ne te les fait réviser. Elles montent pendant que tu lis, que tu cherches et que tu réponds."), acquis ? h("b", null, accord(acquis, "{0} savoir-faire est déjà à toi.", "{0} savoir-faire sont déjà à toi.")) : null),
			h("section", null, h("header", null, h("h2", null, t("Ta façon de penser")), reste() ? h("button.touche.or", { type: "button", onclick: ouvrirQuestion }, icone("aide"), q.faites ? t("Encore une question") : t("La petite question du jour")) : null), h(".competences-grille.quatre", null, tetes.map(carte)),
				h(".plaque.connais-toi", null, h("h3", null, t("Est-ce que tu te connais bien ?")), calibre(recu.calibre))),
			h("section", null, h("header", null, h("h2", null, t("Ce que tu sais faire"))), h(".competences-grille", null, mains.map(carte))));
	}

	async function charger() {
		const moi = ++version, r = await api("competences");
		if (moi !== version || !r.bien || !scene.contains(corps)) return;
		const ici = document.activeElement?.dataset?.id;
		recu = r;
		peindre();
		if (ici) corps.querySelector(`[data-id="${ici}"]`)?.focus({ preventScroll: true });
	}
	charger();
	return { maj: charger };
}
