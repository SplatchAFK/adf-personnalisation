import { etat, module, installe } from "./donnees.js";

export const MODULE = "styles";
let fait = "", outils = null;

export const stylesPrets = () => { const m = module(MODULE); return !!m && installe(m); };

export async function styler() {
	const pret = stylesPrets(), cle = JSON.stringify([pret, etat.style, etat.tourStyle]);
	if (cle === fait) return;
	fait = cle;
	if (!pret) { outils?.defaire(); outils = null; document.dispatchEvent(new Event("style")); return; }
	try {
		outils ||= await import(`/outils/${MODULE}/appliquer.js`);
		await outils.appliquer(etat.style, etat.tourStyle);
	} catch (e) { console.warn(e.message); }
	document.dispatchEvent(new Event("style"));
}

export const titrePerso = async () => outils && stylesPrets() ? outils.titre(etat.style) : null;
