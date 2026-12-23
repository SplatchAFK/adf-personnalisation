import { calme, doux, boucle } from "./outils.js";

const TAU = Math.PI * 2, FIN = 5.5, GRAS = 17;
const ORS = ["#4a2208", "#7d3f0f", "#a9641c", "#cf8d2c", "#ecb84c", "#fbdc84", "#fff3c4", "#ffffff"].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
const TRAME = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function pinceau(p, points, gros = GRAS, fin = FIN, penche = 0) {
	points.forEach(([x, y], i) => {
		const [a, b] = points[Math.max(0, i - 1)], [c, d] = points[Math.min(points.length - 1, i + 1)], angle = Math.atan2(d - b, c - a);
		const r = (fin + (gros - fin) * Math.pow(Math.abs(Math.sin(angle + penche)), 1.4)) / 2;
		p.moveTo(x + r, y);
		p.arc(x, y, r, 0, TAU);
	});
}
const arc = (cx, cy, rx, ry, de, a, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const v = de + (a - de) * i / n; return [cx + Math.cos(v) * rx, cy + Math.sin(v) * ry]; });
function courbe(p0, p1, p2, p3, n = 44) {
	return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]); });
}
const forme = (p, points) => {
	const aire = points.reduce((a, [x, y], i) => { const [u, v] = points[(i + 1) % points.length]; return a + x * v - u * y; }, 0);
	(aire < 0 ? [...points].reverse() : points).forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y));
	p.closePath();
};
function patte(p, x, l, y, sens, bord = 9) {
	const m = (u) => sens < 0 ? u : 2 * x + l - u, s = sens;
	p.moveTo(m(x - bord), y);
	p.lineTo(m(x + l + bord), y);
	p.lineTo(m(x + l + bord), y - 3.5 * s);
	p.quadraticCurveTo(m(x + l + 1), y - 4.5 * s, m(x + l), y - 13 * s);
	p.lineTo(m(x), y - 13 * s);
	p.quadraticCurveTo(m(x - 1), y - 4.5 * s, m(x - bord), y - 3.5 * s);
	p.closePath();
}
function fut(p, x, l = GRAS, haut = true, bas = true) {
	p.rect(x, 0, l, 100);
	if (haut) patte(p, x, l, 0, -1);
	if (bas) patte(p, x, l, 100, 1);
}
const bras = (p, x, a, y, sens, bec) => forme(p, [[x, y], [a, y], [a, y + bec * sens], [a - 4, y + bec * sens], [a - 13, y + 6 * sens], [x, y + 6 * sens]]);

const LETTRES = {
	A: [96, (p) => { forme(p, [[44, 0], [51, 0], [22, 93], [15, 93]]); forme(p, [[43, -2], [51, -2], [87, 93], [68, 93], [40, 16]]); p.rect(27, 59, 43, 6); patte(p, 15, 6, 100, 1, 10); patte(p, 68, 18, 100, 1, 9); p.rect(15, 88, 7, 8); p.rect(69, 88, 17, 8); }],
	B: [74, (p) => { fut(p, 10); pinceau(p, [[20, 3], [38, 3], ...arc(38, 25, 20, 22, -TAU / 4, TAU / 4), [20, 47]], GRAS, 6); pinceau(p, [[20, 49], [40, 49], ...arc(41, 73, 25, 24, -TAU / 4, TAU / 4), [20, 97]], GRAS + 1, 6); }],
	D: [90, (p) => { fut(p, 10); pinceau(p, [[20, 3], [40, 3], ...arc(40, 50, 40, 47, -TAU / 4, TAU / 4), [20, 97]], GRAS + 1, 6); }],
	E: [70, (p) => { fut(p, 10); bras(p, 20, 62, 0, 1, 22); bras(p, 20, 66, 100, -1, 26); p.rect(20, 46, 30, 6); forme(p, [[50, 36], [54, 36], [54, 62], [50, 62], [44, 52], [44, 46]]); }],
	F: [66, (p) => { fut(p, 10); bras(p, 20, 62, 0, 1, 24); p.rect(20, 48, 28, 6); forme(p, [[48, 38], [52, 38], [52, 64], [48, 64], [43, 54], [43, 48]]); }],
	I: [38, (p) => fut(p, 10)],
	L: [68, (p) => { fut(p, 10); bras(p, 20, 65, 100, -1, 28); }],
	O: [98, (p) => pinceau(p, arc(49, 50, 38, 47, 0, TAU, 110), GRAS + 2, 6, .22)],
	R: [86, (p) => { fut(p, 10); pinceau(p, [[20, 3], [38, 3], ...arc(38, 28, 23, 25, -TAU / 4, TAU / 4), [20, 53]], GRAS, 6); forme(p, [[36, 52], [52, 50], [84, 96], [90, 97], [90, 100], [67, 100]]); }],
	S: [66, (p) => { pinceau(p, [...courbe([53, 20], [49, 7], [40, 2], [31, 3]), ...courbe([31, 3], [6, 5], [4, 32], [28, 43]), ...courbe([28, 43], [44, 51], [59, 57], [56, 77]), ...courbe([56, 77], [53, 96], [25, 104], [11, 82])], GRAS + 1, 6, -.5); forme(p, [[52, 2], [56, 2], [56, 27], [52, 27], [47, 14]]); forme(p, [[8, 98], [12, 98], [18, 86], [12, 72], [8, 72]]); }],
	T: [82, (p) => { p.rect(33, 0, GRAS, 100); patte(p, 33, GRAS, 100, 1, 10); p.rect(8, 0, 66, 6); forme(p, [[4, 0], [22, 0], [22, 6], [9, 26], [4, 26]]); forme(p, [[78, 0], [60, 0], [60, 6], [73, 26], [78, 26]]); }],
	U: [90, (p) => { p.rect(10, 0, GRAS, 66); patte(p, 10, GRAS, 0, -1); p.rect(70, 0, 7, 68); patte(p, 70, 7, 0, -1, 10); pinceau(p, [...arc(46, 64, 27, 32, TAU / 2, 0)], GRAS + 1, 7); }],
	" ": [30, () => {}]
};

function rose(p, cx, cy, r) {
	for (let k = 0; k < 8; k++) {
		const a = k * TAU / 8, long = k % 2 ? r * .5 : r, l = r * .2;
		forme(p, [[cx + Math.sin(a) * long, cy - Math.cos(a) * long], [cx + Math.sin(a + TAU / 8) * l, cy - Math.cos(a + TAU / 8) * l], [cx, cy], [cx + Math.sin(a - TAU / 8) * l, cy - Math.cos(a - TAU / 8) * l]]);
	}
}

function coins(p, l, h, m, t) {
	for (const [x, y, a, b] of [[m, m, 1, 1], [l - m, m, -1, 1], [m, h - m, 1, -1], [l - m, h - m, -1, -1]]) {
		const r = (u, v, w, z) => p.rect(Math.min(x + u * a, x + (u + w) * a), Math.min(y + v * b, y + (v + z) * b), w, z);
		r(0, 0, t * 5, 1); r(0, 0, 1, t * 5); r(2, 2, t * 3.4, 1); r(2, 2, 1, t * 3.4);
		r(t * 5, -1, 3, 3); r(-1, t * 5, 3, 3); r(5, 5, 3, 3);
	}
}

const large = (texte) => [...texte].reduce((a, c) => a + LETTRES[c][0], 0);

function tracer(lignes, colonnes, { ornements, ecart = .3 }) {
	const plus = Math.max(...lignes.map((l) => large(l.texte) * (l.part || 1) / (l.remplit || 1)));
	const marge = ornements ? 12 : 2, e = (colonnes - marge * 2) / plus;
	const hauts = lignes.map((l) => 100 * e * (l.part || 1)), h = Math.ceil(hauts.reduce((a, b) => a + b, 0) + (lignes.length - 1) * 100 * e * ecart + marge * 2 + 6);
	const c = document.createElement("canvas");
	c.width = colonnes;
	c.height = h;
	const x = c.getContext("2d", { willReadFrequently: true }), p = new Path2D(), deco = new Path2D(), pierres = [];
	let y = marge + 2;
	lignes.forEach((l, k) => {
		const f = e * (l.part || 1), w = large(l.texte) * f;
		let px = (colonnes - w) / 2;
		if (l.filets) for (const s of [-1, 1]) {
			const bord = s < 0 ? marge : colonnes - marge, fin = colonnes / 2 + s * (w / 2 + 4), a = Math.min(bord, fin), b = Math.max(bord, fin), milieu = Math.round(y + hauts[k] / 2);
			if (b - a > 14) { deco.rect(a + 6, milieu, b - a - 6, 1); deco.rect(a + 10, milieu + 2, b - a - 14, 1); rose(deco, s < 0 ? a + 3 : b - 3, milieu + 1, 6); }
		}
		for (const lettre of l.texte) {
			const [large_, dessin] = LETTRES[lettre], un = new Path2D();
			dessin(un);
			p.addPath(un, new DOMMatrix([f, 0, 0, f, px, y]));
			if (lettre === "O" && f * 100 > 30) { rose(deco, px + 49 * f, y + 50 * f, 19 * f); pierres.push([px + 49 * f, y + 50 * f]); }
			px += large_ * f;
		}
		y += hauts[k] + 100 * e * ecart;
	});
	if (ornements) coins(deco, colonnes, h, 1, 5);
	const lire = (chemin, seuil) => { x.clearRect(0, 0, colonnes, h); x.fillStyle = "#fff"; x.fill(chemin, "nonzero"); const d = x.getImageData(0, 0, colonnes, h).data; return Uint8Array.from({ length: colonnes * h }, (_, i) => d[i * 4 + 3] > seuil ? 1 : 0); };
	return { h, plein: lire(p, 120), fin: lire(deco, 105) };
}

function sculpter({ h, plein, fin }, l) {
	const loin = new Float32Array(l * h), pris = (x, y) => x >= 0 && y >= 0 && x < l && y < h && plein[y * l + x];
	for (let i = 0; i < loin.length; i++) loin[i] = plein[i] ? 99 : 0;
	const voir = (i, j, d) => { if (loin[j] + d < loin[i]) loin[i] = loin[j] + d; };
	for (let y = 1; y < h - 1; y++) for (let x = 1; x < l - 1; x++) { const i = y * l + x; if (loin[i]) { voir(i, i - 1, 1); voir(i, i - l, 1); voir(i, i - l - 1, 1.4); voir(i, i - l + 1, 1.4); } }
	for (let y = h - 2; y > 0; y--) for (let x = l - 2; x > 0; x--) { const i = y * l + x; if (loin[i]) { voir(i, i + 1, 1); voir(i, i + l, 1); voir(i, i + l + 1, 1.4); voir(i, i + l - 1, 1.4); } }
	const grains = [];
	for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) {
		const i = y * l + x;
		if (plein[i]) {
			const dx = (loin[i + 1] || 0) - (loin[i - 1] || 0), dy = (loin[i + l] || 0) - (loin[i - l] || 0), pente = loin[i] < 3.2 ? 1 : .25;
			grains.push({ x, y, ton: 3.7 + (dx * .62 + dy * .95) * pente - (y / h - .5) * .9 + Math.min(loin[i], 4) * .12, s: 1 });
		} else if (fin[i]) grains.push({ x, y, ton: 3.4, s: 1 });
		else if (pris(x - 1, y) || pris(x + 1, y) || pris(x, y - 1) || pris(x, y + 1)) grains.push({ x, y, ton: -1, s: 0 });
		else if (pris(x - 1, y - 2) || pris(x, y - 2) || pris(x - 1, y - 1) || pris(x, y - 3)) grains.push({ x, y, ton: -2, s: 0 });
	}
	return grains;
}

export function grandTitre(toile, lignes, { pas = 2, ornements = true, ecart, vole = true } = {}) {
	const c = toile.getContext("2d"), souris = { x: -999, y: -999 };
	let grains = [], l = 0, h = 0, image = null, vue = null, arret = null, debut = 0, pose = false, repos = 0;
	const caler = () => {
		const w = Math.floor(toile.clientWidth / pas);
		if (!w || w === l) return;
		l = w;
		const plan = tracer(lignes, l, { ornements, ecart });
		h = plan.h;
		toile.width = l;
		toile.height = h;
		toile.style.height = h * pas + "px";
		image = c.createImageData(l, h);
		vue = new Uint32Array(image.data.buffer);
		grains = sculpter(plan, l).map((g) => ({ ...g, a: pose || !vole ? g.x : l * (.6 + Math.random()), b: pose || !vole ? g.y : h * (Math.random() * 3 - 1), va: 0, vb: 0, d: g.x * 2.4 + Math.random() * 240, r: TRAME[(g.y & 3) * 4 + (g.x & 3)] / 16 }));
		if (!pose) debut = performance.now();
		relancer();
	};
	const teintes = ORS.map(([r, v, b]) => (255 << 24 | b << 16 | v << 8 | r) >>> 0), encre = (255 << 24 | 6 << 16 | 14 << 8 | 30) >>> 0, ombre = (150 << 24 | 4 << 16 | 3 << 8 | 8) >>> 0;
	const rendre = (dt, temps) => {
		if (!toile.isConnected) return false;
		const net = calme(), age = performance.now() - debut;
		if (pose && !net && (repos += dt) < .032) return true;
		const pasTemps = Math.min(.05, Math.max(dt, repos));
		repos = 0;
		vue.fill(0);
		const passage = ((temps * 95) % (l * 2.6)) - l * .3, second = ((temps * 95 + l * 1.3) % (l * 2.6)) - l * .3;
		let bouge = false;
		for (const g of grains) {
			if (net || !vole) { g.a = g.x; g.b = g.y; } else if (pose || age > g.d) {
				const ex = g.a - souris.x, ey = g.b - souris.y, e2 = ex * ex + ey * ey;
				if (e2 < 190 && !doux()) { const e = Math.sqrt(e2) || 1, f = (13.8 - e) * 46 * pasTemps; g.va += ex / e * f; g.vb += ey / e * f; }
				if (g.va || g.vb || g.a !== g.x || g.b !== g.y) {
					g.va += (g.x - g.a) * 46 * pasTemps; g.vb += (g.y - g.b) * 46 * pasTemps;
					const frein = Math.max(0, 1 - 8.2 * pasTemps);
					g.va *= frein; g.vb *= frein;
					g.a += g.va * pasTemps * 6; g.b += g.vb * pasTemps * 6;
					if (Math.abs(g.x - g.a) + Math.abs(g.y - g.b) < .3 && Math.abs(g.va) + Math.abs(g.vb) < .6) { g.a = g.x; g.b = g.y; g.va = g.vb = 0; } else bouge = true;
				}
			} else bouge = true;
			const x = Math.round(g.a), y = Math.round(g.b);
			if (x < 0 || y < 0 || x >= l || y >= h) continue;
			if (!g.s) { if (!vue[y * l + x]) vue[y * l + x] = g.ton === -1 ? encre : ombre; continue; }
			let ton = g.ton;
			if (!net) { const q = g.x + g.y * .55, k = Math.min(Math.abs(q - passage), Math.abs(q - second) + 6); if (k < 13) ton += (13 - k) * .24; }
			const n = Math.max(0, Math.min(7, Math.floor(ton + g.r)));
			vue[y * l + x] = teintes[n];
		}
		c.putImageData(image, 0, 0);
		if (!bouge && !pose) pose = true;
		return !net;
	};
	const relancer = () => { if (!vue) return; if (arret) arret(); arret = boucle(rendre); };
	const oeil = new ResizeObserver(caler);
	oeil.observe(toile);
	document.addEventListener("teinte", relancer);
	const bouger = (e) => { const r = toile.getBoundingClientRect(); souris.x = (e.clientX - r.left) / pas; souris.y = (e.clientY - r.top) / pas; };
	addEventListener("pointermove", bouger, { passive: true });
	return () => { oeil.disconnect(); document.removeEventListener("teinte", relancer); removeEventListener("pointermove", bouger); if (arret) arret(); };
}
