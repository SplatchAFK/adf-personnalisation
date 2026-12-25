import { h, t, attendre, calme, borne } from "./outils.js";
import { etat } from "./donnees.js";
import { eclat } from "./effets.js";

const LARGE = 180, HAUT = 94, ENCRE = "#2b1b33", FRAICHE = "#7a4bb0", PANACHE = "#c2342b", VIVE = "#f0663f";
const TRAITS = [
	["M45 80C46 66 43 54 45 43C47 30 55 22 65 18C75 22 82 30 84 43C86 54 83 66 84 80", ENCRE, 1],
	["M45 80C52 77 58 77 65 85C71 77 78 77 85 79", ENCRE, 1],
	["M42 47C52 44 60 45 65 49C70 45 78 44 88 46", ENCRE, 1.1],
	["M43 57C51 58 58 61 65 66C72 61 79 58 87 56", ENCRE, 1.1],
	["M47 50L62 53M47 51L62 54M47 52L61 55M83 50L68 53M83 51L68 54M83 52L69 55", ENCRE, 1.3],
	["M65 18C64 30 65 40 65 49M65 66L65 85", ENCRE, 1],
	["M51 65L51 72M55 67L55 74M59 69L59 75M79 65L79 72M75 67L75 74M71 69L71 75", ENCRE, .9],
	["M64 19C68 10 60 3 46 3C30 3 17 12 9 27C19 18 27 16 34 17C30 19 27 22 25 27C32 20 39 17 46 17C43 19 41 21 39 25C47 18 56 15 64 19", PANACHE, 1.2],
	["M85 79C96 73 103 55 110 57C116 60 105 76 112 75C120 74 122 58 129 60C135 62 125 75 133 74C144 72 153 63 168 59C174 58 176 61 170 65C146 85 96 93 32 89", ENCRE, 1.6]
];
const PLUME = ["......##", ".....###", "....###.", "...###..", "..###...", ".##.....", "#......."];

let mesures = null;

function points() {
	if (mesures) return mesures;
	mesures = TRAITS.map(([d, teinte, vitesse]) => d.split(/(?=M)/).map((bout) => {
		const chemin = document.createElementNS("http://www.w3.org/2000/svg", "path"), l = [];
		chemin.setAttribute("d", bout);
		const total = chemin.getTotalLength();
		for (let k = 0; k <= total; k += .6) { const p = chemin.getPointAtLength(k), apres = chemin.getPointAtLength(k + 1); l.push({ x: p.x, y: p.y, gras: apres.y - p.y > Math.abs(apres.x - p.x) * .6 }); }
		return { l, teinte, vitesse };
	})).flat();
	return mesures;
}

function peindre(c, fait, plume) {
	let reste = fait, bout = null;
	c.clearRect(0, 0, LARGE, HAUT);
	for (const { l, teinte } of points()) {
		const n = Math.min(l.length, Math.floor(reste));
		for (let i = 0; i < n; i++) {
			const frais = plume && reste - i < 34, x = Math.round(l[i].x), y = Math.round(l[i].y);
			c.fillStyle = frais ? teinte === PANACHE ? VIVE : FRAICHE : teinte;
			c.fillRect(x, y, l[i].gras ? 2 : 1, 1);
		}
		if (n) bout = l[n - 1];
		reste -= l.length;
		if (reste <= 0) break;
	}
	if (!plume || !bout) return;
	PLUME.forEach((ligne, y) => [...ligne].forEach((signe, x) => { if (signe === "#") { c.fillStyle = y > 4 ? "#3a2638" : x + y > 7 ? "#fffaf0" : "#d9a441"; c.fillRect(Math.round(bout.x) + x, Math.round(bout.y) - 6 + y, 1, 1); } }));
}

const longueur = () => points().reduce((n, p) => n + p.l.length, 0);

function dessiner(toile) {
	const c = toile.getContext("2d"), morceaux = points();
	const durees = morceaux.map((m) => m.l.length / m.vitesse), somme = durees.reduce((a, b) => a + b, 0) + morceaux.length * 10, duree = 2700;
	return new Promise((fini) => {
		const debut = performance.now();
		const battre = (maintenant) => {
			let temps = borne((maintenant - debut) / duree, 0, 1) * somme, fait = 0;
			for (let i = 0; i < morceaux.length && temps > 0; i++) {
				const part = borne(temps / durees[i], 0, 1);
				fait += morceaux[i].l.length * (part < 1 ? part * part * (3 - 2 * part) : 1);
				temps -= durees[i] + 10;
			}
			const reste = maintenant - debut < duree && toile.isConnected;
			peindre(c, reste ? fait : longueur(), reste);
			reste ? requestAnimationFrame(battre) : fini();
		};
		requestAnimationFrame(battre);
	});
}

export function parchemin(date) {
	const toile = h("canvas", { width: LARGE, height: HAUT, "aria-hidden": "true" }), cire = h("i.cire", { "aria-hidden": "true" }, "ADF");
	const feuille = h("button.charte-signee", { type: "button", "aria-label": t("La signature du chevalier des fous. Clique pour la revoir."), onclick: () => signer() }, toile, h("span.au-nom", null, h("b", null, etat.reglages.nom || t("Un fou de plus")), h("small", null, date)), h("small.delire", null, t("Une fausse signature, juste pour le délire : elle ne t'engage à rien.")), cire);
	let occupe = false;
	peindre(toile.getContext("2d"), longueur(), false);
	async function signer() {
		if (occupe || calme()) return;
		occupe = true;
		feuille.classList.add("ecrit");
		await dessiner(toile);
		feuille.classList.remove("ecrit");
		feuille.classList.add("scelle");
		await attendre(260);
		eclat(cire, "#d6404b", 34);
		await attendre(420);
		feuille.classList.remove("scelle");
		occupe = false;
	}
	return { feuille, signer };
}
