import { h, t, vider, calme } from "./outils.js";
import { etat, api, installes, progres, etoiles, module, installe } from "./donnees.js";
import { monde } from "./monde.js";
import { rouleaux } from "./effets.js";

const MODULE = "stats-des-fous";

export function ouvrir(scene) {
	monde.poser("horizon");
	const corps = h(".chiffres"), bulle = h(".bulle", { role: "status" }), racine = h(".stats", null, h("header", null, h("h1", null, t("Mes stats")), h("p", null, t("Ces chiffres restent sur ton ordinateur."))), corps, bulle);
	scene.append(racine);
	let s = null, graphes = null;

	function peindre(neuf) {
		const chiffre = (n, nom, i) => h("li", null, rouleaux(n, { delai: neuf ? 150 + i * 160 : 0 }), h("span", null, nom));
		const faits = etat.defis.filter((d) => d.etat === 2).length + etat.jours.filter((d) => d.etat === 2).length;
		vider(corps,
			s.exemple && graphes ? h("p.exemple", null, t("Chiffres d'exemple, en attendant les tiens.")) : null,
			graphes ? null : h("ul.records", null, chiffre(s.exemple ? 0 : s.total, s.total > 1 ? t("étoiles allumées") : t("étoile allumée"), 0), chiffre(s.exemple ? 0 : s.serie, s.serie > 1 ? t("jours de suite") : t("jour de suite"), 1), chiffre(s.exemple ? 0 : s.ouverts, s.ouverts > 1 ? t("liens ouverts") : t("lien ouvert"), 2), chiffre(faits, faits > 1 ? t("défis réussis") : t("défi réussi"), 3)),
			graphes ? graphes(s, bulle, peindre) : null,
			!graphes && installes().length ? h("section.plaque.large", null, h("header", null, h("h2", null, t("Tes modules"))), h("ul.zones", null, installes().map((m) => { const p = progres(m.id); return h("li", null, h("a", { href: "#/ciel/" + m.id }, m.nom), h("span.jauge", { "--c": m.couleur || "var(--accent)" }, h("i", { pose: { transform: `scaleX(${p.part})` } })), h("small", null, etoiles(p))); }))) : null,
			graphes ? null : h("section.plaque.large.invite-stats", null, h("i.barres-muettes", { "aria-hidden": "true" }, [3, 5, 2, 7, 4, 8, 6, 9, 5, 7].map((v) => h("i", { "--v": v / 9 }))), h("div", null, h("h2", null, "Stats des fous"), h("p", null, t("Sept pages de chiffres : rythme, modules, CTF, liens, paliers, et le journal de tout ce que tu fais."))), h("a.touche.or", { href: "#/librairie/" + MODULE }, t("Voir dans la librairie"))));
		corps.classList.toggle("neuf", !!neuf && !calme());
	}

	const charger = async (neuf) => {
		const m = module(MODULE);
		if (m && installe(m) && !graphes) try { graphes = (await import(`/outils/${MODULE}/graphes.js`)).graphes; } catch { graphes = null; }
		if (m && !installe(m)) graphes = null;
		const r = await api("stats");
		if (r.bien && racine.isConnected) { s = r; peindre(neuf); }
	};
	charger(true);
	return { maj: () => charger(false) };
}
