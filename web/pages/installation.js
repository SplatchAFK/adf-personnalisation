import { h, t, borne, accord } from "./outils.js";
import { etat, api, module, relire, sonder, installe } from "./donnees.js";
import { mo } from "./disque.js";
import { depeche } from "./panneaux.js";

const file = { reste: [], total: 0, faits: 0, rates: [], ici: "", nom: "" };
const oreilles = new Set();
const dire = () => oreilles.forEach((f) => f());

export const prenable = (m) => (m.etat === "pret" || m.etat === "maj") && !m.manque.length;
export const aPrendre = (liste) => liste.filter(prenable);
export const enTravail = () => file.ici !== "";
export const avancement = () => {
	const c = etat.chantier, dedans = c.id === file.ici && !c.fini ? borne(c.etape, 0, 3) / 3 : 0;
	return { ...file, part: file.total ? (file.faits + dedans) / file.total : 0 };
};
export const suivre = (f) => { oreilles.add(f); return () => oreilles.delete(f); };

function attendreFin(id) {
	return new Promise((fini) => {
		const voir = () => { const c = etat.chantier; dire(); c.id === id && c.fini ? fini(c) : setTimeout(voir, 90); };
		sonder(120);
		setTimeout(voir, 60);
	});
}

export async function installerLot(liste, nom) {
	const toutes = liste.length > 1 && liste.every((m) => m.etat === "maj"), neufs = aPrendre(liste).map((m) => m.id).filter((id) => id !== file.ici && !file.reste.includes(id));
	if (!neufs.length) return false;
	file.reste.push(...neufs);
	file.total += neufs.length;
	file.nom = nom || file.nom;
	if (enTravail()) { dire(); return true; }
	while (file.reste.length) {
		file.ici = file.reste.shift();
		dire();
		const r = await api("installer", { id: file.ici });
		const c = r.bien ? await attendreFin(file.ici) : { rate: true, message: r.message };
		if (c.rate) file.rates.push([file.ici, c.message]);
		file.faits++;
		await relire();
	}
	const { total, rates } = file, seul = total === 1 ? module(neufs[0]) : null;
	Object.assign(file, { reste: [], total: 0, faits: 0, rates: [], ici: "", nom: "" });
	dire();
	if (rates.length) depeche({ genre: "alerte", texte: rates.length === 1 ? rates[0][1] || t("L'installation n'a pas pu commencer.") : accord(rates.length, "{0} installation a raté.", "{0} installations ont raté.") });
	else if (!seul) depeche({ genre: "bien", texte: toutes ? t("{0} mises à jour faites.", total) : t("{0} éléments installés. Tout est prêt.", total), action: [t("Voir mon parcours"), () => { location.hash = "#/parcours"; }] });
	return !rates.length;
}

export function boutonLot(liste, texte, classe = "") {
	const restants = () => aPrendre(liste.map((m) => module(m.id) || m));
	if (!restants().length && !enTravail()) return null;
	const niveau = h("i.niveau"), mots = h("span"), b = h("button.touche.lot" + classe, { type: "button", onclick: () => { installerLot(liste, texte); peindre(); } }, niveau, mots);
	const peindre = () => {
		const a = avancement(), va = enTravail(), l = restants(), poids = l.reduce((x, m) => x + (m.taille || 0), 0);
		if (!va && !l.length) { b.remove(); return; }
		b.classList.toggle("travaille", va);
		b.disabled = va;
		b.style.setProperty("--p", a.part);
		mots.textContent = va ? `${Math.min(a.faits + 1, a.total)}/${a.total} · ${module(a.ici)?.nom || ""}` : `${texte} (${l.length}, ${mo(poids)})`;
	};
	const oublier = suivre(() => { if (b.isConnected) peindre(); else oublier(); });
	peindre();
	return b;
}

export const presents = (liste) => liste.filter(installe).length;
