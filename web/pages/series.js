import { h, t, graine } from "./outils.js";
import { etat, installe } from "./donnees.js";

export const series = () => etat.modules.filter((m) => m.genre === "ctf").map((m) => ({ ...m, installe: installe(m) }));
export const defisDe = (id) => etat.defis.filter((d) => d.module === id);
export const adresseSerie = (s) => "#/ctf/" + s.id.replace(/^ctf-/, "");
export const adresseDefi = (d) => `#/defi/${d.module}/${d.nom}`;
export const serieDe = (nom) => series().find((s) => s.id === nom || s.id === "ctf-" + nom);

export function partSerie(s) {
	const l = defisDe(s.id), faits = l.filter((d) => d.etat === 2).length;
	return { faits, total: l.length, part: l.length ? faits / l.length : 0 };
}

export function partiesDe(id) {
	const sortie = [];
	for (const d of defisDe(id)) {
		const p = sortie.find((x) => x.nom === d.partie);
		p ? p.defis.push(d) : sortie.push({ nom: d.partie, defis: [d] });
	}
	return sortie.map((p) => ({ ...p, faits: p.defis.filter((d) => d.etat === 2).length }));
}

export const prochainDe = (id) => { const l = defisDe(id); return l.find((d) => d.etat === 1) || l.find((d) => d.etat !== 2); };

export function suivantDe(d) {
	const l = defisDe(d.module), i = l.findIndex((x) => x.id === d.id);
	return [...l.slice(i + 1), ...l.slice(0, i)].find((x) => x.etat !== 2);
}

const EMBLEMES = {
	"ctf-machine": ["....####....", ".##.#oo#.##.", ".#ooooooo##.", "..#oo--oo#..", "###o-..-o###", "#oo-....-oo#", "#oo-....-oo#", "###o-..-o###", "..#oo--oo#..", ".##ooooooo#.", ".##.#oo#.##.", "....####...."],
	"ctf-phare": ["....####....", "oo.#oooo#.oo", "...#oooo#...", "oo.#oooo#.oo", "...------...", "....####....", "....####....", "....----....", "...######...", "...######...", "...------...", "..########.."],
	"ctf-lettre": ["............", "############", "#o--------o#", "#-o------o-#", "#--o----o--#", "#---o--o---#", "#-o--oo--o-#", "#o--####--o#", "#---####---#", "#----##----#", "############", "............"],
	"ctf-coffre": ["############", "#----------#", "#-########-#", "#-#oo##oo#-#", "#-#o####o#-#", "#-###oo###-#", "#-###oo###-#", "#-#o####o#-#", "#-#oo##oo#-#", "#-########-#", "############", ".##......##."],
	"ctf-photo": ["............", "...####.....", "############", "#----oo---o#", "#---o##o---#", "#--o#--#o--#", "#--o#--#o--#", "#---o##o---#", "#----oo----#", "############", "............", "............"],
	"ctf-voilier": [".....o......", ".....##.....", "....-###....", "...--####...", "...--####...", "..---#####..", ".----######.", ".....o......", "############", ".#oooooooo#.", "--########--", "..--..--..--"],
	"ctf-serveur": ["############", "#----------#", "#-oo----oo-#", "############", "............", "############", "#----------#", "#-oo----#o-#", "############", "............", "############", "#-oo----oo-#"],
	"ctf-site": ["############", "#o-o-o-----#", "############", "#----------#", "#-####-ooo-#", "#-####-----#", "#-####-ooo-#", "#----------#", "#-oooooooo-#", "#----------#", "#-ooooo----#", "############"],
	"ctf-ligne": ["............", "..oo....oo..", ".o........o.", "o..oo..oo..o", "..o..##..o..", ".....##.....", ".....##.....", "...######...", "--########--", "-#--####--#-", "#-##----##-#", "-#--####--#-"],
	"ctf-horloger": ["....####....", "..##oooo##..", ".#oooo-ooo#.", ".#oooo-ooo#.", "#ooooo-oooo#", "#ooooo-oooo#", "#ooooo---oo#", "#oooooooooo#", ".#oooooooo#.", ".#oooooooo#.", "..##oooo##..", "....####...."],
	"ctf-labyrinthe": ["############", "#oo#-----#-#", "##o#-###-#-#", "#-o---#---##", "#-o####-##-#", "#-oooo#-#--#", "#-###o#-#-##", "#-#-#o#----#", "#-#--ooooo-#", "#-#####-#o##", "#-------#oo#", "############"],
	"ctf-robot": [".....oo.....", ".....##.....", "..########..", "..#------#..", "..#-o--o-#..", "..#------#..", "..########..", "o....##....o", "############", "#..######..#", "o..######..o", "...##..##..."],
	"ctf-bibliotheque": ["............", ".##.oo.##.--", ".##.oo.##.--", ".##.oo.##.--", ".##.oo.##.--", ".##.oo.##.--", "############", "--.##.##.oo.", "--.##.##.oo.", "--.##.##.oo.", "--.##.##.oo.", "############"]
};

export function embleme(s) {
	const d = EMBLEMES[s.id] || EMBLEMES[Object.keys(EMBLEMES)[graine(s.id) % Object.keys(EMBLEMES).length]];
	const trace = (signe) => d.map((l, y) => [...l].map((c, x) => c === signe ? `M${x} ${y}h1v1h-1z` : "").join("")).join("");
	return h("svg.embleme", { viewBox: "0 0 12 12", "shape-rendering": "crispEdges", "aria-hidden": "true", "--c": s.couleur || "var(--accent)" }, h("path", { d: trace("-"), class: "creux" }), h("path", { d: trace("#"), class: "plein" }), h("path", { d: trace("o"), class: "vif" }));
}

export const crans = (n) => h("span.crans", { role: "img", "aria-label": t("Difficulté {0} sur 4", n) }, [1, 2, 3, 4].map((k) => h("i", { class: k <= n ? "plein" : null })));
