import { h, t, icone, vider } from "./outils.js";
import { agir, installes, module, progres, etoiles } from "./donnees.js";
import { depeche, ouvrirPanneau } from "./panneaux.js";

const poser = (id, cache) => agir("zone", { id, cache: cache ? 1 : 0 });

export async function enlever(id) {
	const m = module(id);
	if (!m || !(await poser(id, true)).bien) return;
	depeche({ genre: "info", texte: t("« {0} » n'est plus sur la carte. Le module reste installé.", m.nom), action: [t("Annuler"), () => poser(id, false)] });
}

export function choisirZones() {
	const corps = h(".zones-corps");
	const peindre = () => {
		const l = installes(), ici = document.activeElement?.dataset?.zone, haut = corps.scrollTop, cachees = l.filter((m) => m.cache).length;
		vider(corps,
			h("p", null, l.length ? t("Une zone cachée reste installée, et garde ta progression.") : t("Installe un module : il aura sa zone ici.")),
			l.length ? h(".rangee", null,
				h("button.touche.fine", { type: "button", "data-zone": "+", disabled: !cachees, onclick: () => poser("", false) }, t("Tout montrer")),
				h("button.touche.fine", { type: "button", "data-zone": "-", disabled: cachees === l.length, onclick: () => poser("", true) }, t("Tout cacher"))) : null,
			[...new Set(l.map((m) => m.domaine))].map((d) => h("section", null, h("h3", null, d), h("ul", null, l.filter((m) => m.domaine === d).map((m) => h("li", null,
				h("button.zone-choix", { type: "button", role: "switch", "data-zone": m.id, "aria-checked": m.cache ? "false" : "true", "--c": m.couleur || "var(--accent)", onclick: () => poser(m.id, !m.cache) },
					h("i.case", { "aria-hidden": "true" }, icone("coche")), h("span", null, m.nom), h("small", null, etoiles(progres(m.id))))))))));
		corps.scrollTop = haut;
		if (ici) corps.querySelector(`[data-zone="${ici}"]`)?.focus({ preventScroll: true });
	};
	peindre();
	ouvrirPanneau("zones", t("Les zones de la carte"), corps, peindre);
}
