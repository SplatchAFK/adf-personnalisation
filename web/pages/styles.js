import { h, t } from "./outils.js";
import { module } from "./donnees.js";
import { monde } from "./monde.js";
import { MODULE, stylesPrets } from "./style.js";
import { boutonLot } from "./installation.js";

export function ouvrir(scene, args) {
	monde.poser("atelier");
	monde.dormir(false);
	const racine = h(".atelier", null, h("header", null, h("h1", null, t("L'atelier des styles")), h("p", null, t("Change tout : la planète, les couleurs, l'écriture, les images."))));
	scene.append(racine);
	let vue = null, ouvert = false;
	const charger = async () => {
		if (ouvert) return;
		if (!stylesPrets()) {
			if (racine.querySelector(".plaque")) return;
			const m = module(MODULE);
			racine.append(h("section.plaque.atelier-vide", null, h("p", null, t("Les formes, les couleurs et les outils sont dans un petit module à part.")), m ? boutonLot([m], t("Installer l'atelier"), "or") : null));
			return;
		}
		ouvert = true;
		racine.querySelector(".plaque")?.remove();
		try { vue = (await import(`/outils/${MODULE}/atelier.js`)).atelier(racine, args); } catch (e) { console.warn(e.message); ouvert = false; }
	};
	charger();
	return { args: ([x]) => vue?.montrer ? (vue.montrer(x), true) : false, maj() { charger(); vue?.maj(); }, fermer() { vue?.fermer(); } };
}
