import { t, accord } from "./outils.js";

export const etat = { modules: [], notions: [], defis: [], avis: [], themes: [], palette: [], pieces: [], conseils: [], reglages: {}, style: {}, suite: {}, chantier: {}, juge: {} };
const ecouteurs = new Set();
let cle = "";
let perdu = false;

export function prendreCle() {
	const trouve = /^#cle=([0-9a-f]{32})/.exec(location.hash);
	try {
		if (trouve) {
			sessionStorage.setItem("adf-cle", trouve[1]);
			history.replaceState(null, "", "/#/");
		}
		cle = trouve ? trouve[1] : sessionStorage.getItem("adf-cle") || "";
	} catch {
		cle = trouve ? trouve[1] : "";
	}
	return cle !== "";
}

export const chercher = (chemin, signal) => fetch("/api/" + chemin, { headers: { "X-Cle": cle }, cache: "no-store", signal });

export async function api(chemin, corps, essais = corps ? 0 : 2) {
	try {
		const r = await fetch("/api/" + chemin, {
			method: corps ? "POST" : "GET",
			headers: corps ? { "X-Cle": cle, "Content-Type": "application/x-www-form-urlencoded" } : { "X-Cle": cle },
			body: corps ? new URLSearchParams(corps).toString() : undefined,
			cache: "no-store"
		});
		signaler(r.status === 403 ? "cle" : "");
		return r.status === 403 ? { bien: false } : await r.json();
	} catch {
		if (essais > 0) {
			await new Promise((f) => setTimeout(f, 300));
			return api(chemin, corps, essais - 1);
		}
		signaler("ferme");
		return { bien: false, coupe: true };
	}
}

let surPerte = () => {};
export const quandPerdu = (f) => { surPerte = f; };
function signaler(raison) {
	if (raison === perdu) return;
	perdu = raison;
	surPerte(raison);
}

export async function relire() {
	const neuf = await api("etat");
	if (!neuf.bien) return false;
	Object.assign(etat, neuf, { recu: performance.now() });
	ecouteurs.forEach((f) => f());
	return true;
}

export const ecouter = (f) => { ecouteurs.add(f); return () => ecouteurs.delete(f); };

export async function agir(nom, corps = {}) {
	const r = await api(nom, corps);
	if (r.bien) await relire();
	return r;
}

export async function ecarter(n) {
	const r = await agir("ecarter", { id: n.id, oui: 1 });
	if (!r.bien) return;
	const { depeche } = await import("./panneaux.js");
	depeche({ genre: "info", texte: t("« {0} » est mise de côté. Tu la retrouves dans son module.", n.titre), action: [t("Annuler"), () => agir("ecarter", { id: n.id, oui: r.avant === 1 ? 2 : 0 })] });
}

let sonde = 0;
export async function sonder(attente) {
	clearTimeout(sonde);
	if (!document.hidden) {
		const r = await api("marque");
		if (r.bien) {
			etat.chantier = r.chantier;
			if (r.marque !== etat.marque) await relire();
		}
	}
	clearTimeout(sonde);
	sonde = setTimeout(sonder, attente || (etat.chantier.numero && !etat.chantier.fini ? 250 : perdu ? 4000 : (etat.epreuves || []).some((e) => e.etat === 1) ? 900 : 2500));
}

export const module = (id) => etat.modules.find((m) => m.id === id);
export const installe = (m) => m.etat === "installe" || m.etat === "maj";
export const projets = () => etat.modules.filter((m) => m.genre === "projet");
export const notion = (id) => etat.notions.find((n) => n.id === id);
export const defi = (id) => etat.defis.find((d) => d.id === id);
export const notionsDe = (id) => etat.notions.filter((n) => n.module === id);
export const installes = () => etat.modules.filter((m) => installe(m) && notionsDe(m.id).length);

export function progres(id) {
	const liste = notionsDe(id), faits = liste.filter((n) => n.etat === 2).length;
	return { faits, total: liste.length, part: liste.length ? faits / liste.length : 0 };
}

export function constellations(id) {
	const groupes = [];
	for (const n of notionsDe(id)) {
		const g = groupes.find((x) => x.nom === n.groupe);
		g ? g.notions.push(n) : groupes.push({ nom: n.groupe, notions: [n] });
	}
	const sortie = [];
	for (const g of groupes) {
		const d = sortie[sortie.length - 1];
		if (d && d.notions.length < 4 && d.notions.length + g.notions.length <= 10) {
			d.noms.push(g.nom);
			d.notions.push(...g.notions);
		} else sortie.push({ noms: [g.nom], notions: [...g.notions] });
	}
	const fin = sortie[sortie.length - 1], avant = sortie[sortie.length - 2];
	if (avant && fin.notions.length < 3 && avant.notions.length + fin.notions.length <= 10) {
		avant.noms.push(...fin.noms);
		avant.notions.push(...fin.notions);
		sortie.pop();
	}
	return sortie.map((g) => ({ nom: g.noms.length > 1 ? t("{0} et {1}", [g.noms[0], ...g.noms.slice(1, -1).map((n) => n.toLowerCase())].join(", "), g.noms[g.noms.length - 1].toLowerCase()) : g.noms[0], notions: g.notions }));
}

export const etoiles = (p) => t("{0} sur {1}", p.faits, p.total);
export const zoneDe = (m) => { const [lon, lat] = m.repere.split(" ").map(Number); return { id: m.id, lon, lat, couleur: m.couleur || etat.palette[0].accent, part: progres(m.id).part, cache: m.cache }; };
export const adresseNotion = (n) => {
	const g = constellations(n.module).findIndex((x) => x.notions.some((y) => y.id === n.id));
	return `#/ciel/${n.module}/${g + 1}/${n.id.split("/")[1]}`;
};
export const compte = (n) => accord(n, "{0} notion", "{0} notions");
export const NIVEAUX = ["", "Facile", "Moyen", "Difficile", "Hardcore"];
export function ordonner(liens) {
	const mode = etat.reglages.liens, avant = mode === 3 ? "en" : "fr";
	if (mode === 1) return liens;
	const l = mode === 2 ? liens.filter((x) => x.langue === "fr") : [...liens].sort((a, b) => (a.langue !== avant) - (b.langue !== avant));
	return l.length ? l : liens;
}
