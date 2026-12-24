import { h, t, icone } from "./outils.js";
import { copier } from "./effets.js";
import { extraire } from "./porte.js";

export function sortirDrapeau(ligne) {
	const drapeau = `flag_des_fous{${extraire(ligne)}}`, debut = ligne.indexOf("flag_des_fous{"), fin = debut + drapeau.length;
	const objet = copier(h("button.drapeau-trouve", { type: "button", draggable: "true", "aria-label": t("Copier le drapeau"), ondragstart: (e) => { e.dataTransfer.setData("text/plain", drapeau); e.dataTransfer.effectAllowed = "copy"; } }, icone("drapeau"), h("span", null, drapeau)), drapeau);
	return [ligne.slice(0, debut), objet, ligne.slice(fin)];
}
