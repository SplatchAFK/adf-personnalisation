export const borne = (v, a, b) => Math.min(b, Math.max(a, v));

export function melange(n) {
	n = Math.imul((n ^ n >>> 16) >>> 0, 0x45d9f3b);
	n = Math.imul((n ^ n >>> 16) >>> 0, 0x45d9f3b);
	return (n ^ n >>> 16) >>> 0;
}

export const graine = (texte) => [...texte].reduce((a, c) => melange(a + c.charCodeAt(0)), 7);
export const attendre = (ms) => new Promise((r) => setTimeout(r, calme() ? Math.min(ms, 30) : ms));

export const garde = {
	lire(cle, defaut = "") {
		try { return localStorage.getItem("adf-" + cle) ?? defaut; } catch { return defaut; }
	},
	ecrire(cle, valeur) {
		try { localStorage.setItem("adf-" + cle, valeur); } catch { return; }
	}
};

const systeme = matchMedia("(prefers-reduced-motion: reduce)");
const RESSENTIS = { sec: .7, souple: 1, rebondi: 1.12 };
const humeur = { calme: systeme.matches, doux: systeme.matches, facteur: 1, animations: 0 };

export function accorderHumeur(animations = humeur.animations) {
	const ressenti = garde.lire("ressenti", "souple");
	humeur.animations = animations;
	humeur.calme = animations === 2 || (systeme.matches && garde.lire("forcer") !== "1");
	humeur.doux = humeur.calme || animations === 1;
	humeur.facteur = RESSENTIS[ressenti] || 1;
	document.documentElement.dataset.mouvement = humeur.calme ? "aucun" : humeur.doux ? "doux" : "tout";
	document.documentElement.dataset.ressenti = ressenti;
}
systeme.addEventListener("change", () => accorderHumeur());

export const calme = () => humeur.calme;
export const doux = () => humeur.doux;
export const douceur = () => humeur.facteur;
export const systemeCalme = () => systeme.matches;

const DESSIN = new Set(["svg", "path", "g", "line", "circle", "rect", "text", "polyline"]);

export const coller = (x) => typeof x === "string" ? x.replace(/« /g, "«\u00a0").replace(/ ([»?!:;])/g, "\u00a0$1") : x;
const propres = (enfants) => enfants.flat(9).filter((x) => x != null && x !== false).map(coller);

export function h(quoi, props, ...enfants) {
	const [balise, ...classes] = quoi.split(".");
	const nom = balise || "div";
	const e = DESSIN.has(nom) ? document.createElementNS("http://www.w3.org/2000/svg", nom) : document.createElement(nom);
	if (classes.length) e.setAttribute("class", classes.join(" "));
	for (const [cle, v] of Object.entries(props || {})) {
		if (v == null || (v === false && !cle.startsWith("aria-"))) continue;
		if (cle.startsWith("on")) e.addEventListener(cle.slice(2), v);
		else if (cle.startsWith("--")) e.style.setProperty(cle, v);
		else if (cle === "pose") Object.assign(e.style, v);
		else e.setAttribute(cle, v === true && !cle.startsWith("aria-") ? "" : v);
	}
	e.append(...propres(enfants));
	return e;
}

export const vider = (e, ...enfants) => { e.replaceChildren(...propres(enfants)); return e; };

let mots = {};
export const langueDite = () => document.documentElement.lang === "fr" ? "fr-FR" : "en-GB";
export const poserMots = (m) => { mots = m || {}; };
export const t = (texte, ...v) => (mots[texte] || texte).replace(/\{(\d)\}/g, (_, i) => v[i]);
export const accord = (n, un, plusieurs) => t(n > 1 ? plusieurs : un, n);

export function duree(minutes) {
	const m = Math.round(minutes);
	if (m < 60) return t("{0} min", m);
	return m % 60 ? t("{0} h {1}", Math.floor(m / 60), String(m % 60).padStart(2, "0")) : t("{0} h", Math.floor(m / 60));
}

const GLYPHES = {
	eclair: ["....###.", "...###..", "..###...", ".######.", "....###.", "...###..", "..##....", ".#......"],
	sablier: ["########", ".######.", "..####..", "...##...", "...##...", "..#..#..", ".#.##.#.", "########"],
	planete: ["..####..", ".##..##.", "##.##.##", "#.####.#", "#.####.#", "##.##.##", ".##..##.", "..####.."],
	livres: ["##.##...", "##.##.##", "##.##.##", "##.##.##", "##.##.##", "##.##.##", "##.##.##", "########"],
	liste: ["........", "##.#####", "........", "##.#####", "........", "##.#####", "........", "##.#####"],
	etoile: ["...##...", "...##...", "..####..", "########", "########", "..####..", "...##...", "...##..."],
	creuse: ["...##...", "...##...", "..#..#..", "##....##", "##....##", "..#..#..", "...##...", "...##..."],
	serrure: ["..####..", ".##..##.", ".##..##.", "########", "###..###", "###..###", "########", "########"],
	courbe: ["......##", "......##", "...##.##", "...##.##", "##.##.##", "##.##.##", "##.##.##", "##.##.##"],
	trophee: ["########", "#.####.#", "#.####.#", ".######.", "..####..", "...##...", "...##...", ".######."],
	cloche: ["...##...", "..####..", ".######.", ".######.", ".######.", "########", "........", "...##..."],
	roue: ["...##...", ".######.", ".##..##.", "##....##", "##....##", ".##..##.", ".######.", "...##..."],
	loupe: [".####...", "##..##..", "#....#..", "#....#..", "##..##..", ".######.", ".....###", "......##"],
	coeur: [".##..##.", "########", "########", "########", ".######.", "..####..", "...##...", "........"],
	coche: ["........", ".......#", "......##", "#....##.", "##..##..", ".####...", "..##....", "........"],
	croix: ["##....##", "###..###", ".######.", "..####..", "..####..", ".######.", "###..###", "##....##"],
	droite: ["..##....", "...##...", "....##..", ".....##.", ".....##.", "....##..", "...##...", "..##...."],
	gauche: ["....##..", "...##...", "..##....", ".##.....", ".##.....", "..##....", "...##...", "....##.."],
	haut: ["........", "...##...", "..####..", ".##..##.", "##....##", "#......#", "........", "........"],
	bas: ["........", "........", "#......#", "##....##", ".##..##.", "..####..", "...##...", "........"],
	lien: ["........", "###..###", "#......#", "#.####.#", "#......#", "###..###", "........", "........"],
	tete: ["..####..", ".######.", ".#.##.#.", ".######.", "..####..", ".######.", "########", "########"],
	plus: ["...##...", "...##...", "...##...", "########", "########", "...##...", "...##...", "...##..."],
	plein: ["###..###", "#......#", "#......#", "........", "........", "#......#", "#......#", "###..###"],
	maison: ["...##...", "..####..", ".######.", "########", ".######.", ".##..##.", ".##..##.", ".##..##."],
	copier: [".######.", ".#....#.", "######.#", "#....#.#", "#....#.#", "#....###", "#....#..", "######.."],
	sortie: ["..######", "......##", ".....###", "....##.#", "#..##..#", "#.##....", "#.......", "######.."],
	cartes: ["..######", "..#....#", "######.#", "#....#.#", "#....#.#", "#....###", "#....#..", "######.."],
	clavier: ["........", "########", "#.#..#.#", "########", "#..##..#", "########", "#.####.#", "########"],
	memoire: ["#.#..#.#", "########", "#......#", "#.####.#", "#.####.#", "#......#", "########", "#.#..#.#"],
	moteur: ["..#..#..", ".######.", "###..###", ".#....#.", ".#....#.", "###..###", ".######.", "..#..#.."],
	radio: ["#......#", ".#....#.", "..#..#..", "########", "#......#", "#.##.#.#", "#.##...#", "########"],
	lettre: ["........", "########", "##....##", "#.#..#.#", "#..##..#", "#......#", "########", "........"],
	hasard: ["########", "#......#", "#.#..#.#", "#......#", "#..##..#", "#......#", "#.#..#.#", "########"],
	bulle: [".######.", "########", "#.#..#.#", "########", ".######.", "..##....", "..#.....", "........"],
	plume: ["......##", ".....##.", "....##..", "...##...", "..##....", ".##.....", "#.......", "########"],
	insecte: ["#..##..#", ".######.", "#.####.#", "########", "..####..", "########", "#.####.#", "#......#"],
	drapeau: ["#.......", "######..", "########", "########", "######..", "#.......", "#.......", "#......."],
	dossier: ["........", "####....", "########", "#......#", "#......#", "#......#", "########", "........"],
	disque: ["########", "#..##..#", "#.#..#.#", "#.#..#.#", "#..##..#", "#......#", "#....#.#", "########"],
	info: ["...##...", "...##...", "........", "..###...", "...##...", "...##...", "...##...", "..####.."],
	filtre: ["########", "#......#", ".#....#.", "..#..#..", "...##...", "...##...", "...##...", "...##..."],
	marteau: [".######.", "########", ".######.", "...##...", "...##...", "...##...", "...##...", "...##..."],
	aide: [".#####..", "##...##.", ".....##.", "....##..", "...##...", "...##...", "........", "...##..."]
};
export function icone(nom, titre) {
	const d = GLYPHES[nom].map((ligne, y) => [...ligne.matchAll(/#+/g)].map((m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`).join("")).join("");
	return h("svg.icone", { viewBox: "0 0 8 8", "shape-rendering": "crispEdges", ...(titre ? { role: "img", "aria-label": titre } : { "aria-hidden": "true" }) }, h("path", { d, fill: "currentColor" }));
}

export function tirer(e, { debut, bouge, fin }) {
	let d = null;
	e.addEventListener("pointerdown", (ev) => {
		if (ev.button || d) return;
		d = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, px: ev.clientX, py: ev.clientY, t: ev.timeStamp, vx: 0, vy: 0, loin: 0 };
		if (debut && debut(ev) === false) d = null;
	});
	const suivre = (ev) => {
		if (!d || ev.pointerId !== d.id) return;
		const dt = Math.max(1, ev.timeStamp - d.t), dx = ev.clientX - d.px, dy = ev.clientY - d.py;
		d.vx = d.vx * .5 + dx / dt * .5;
		d.vy = d.vy * .5 + dy / dt * .5;
		d.px = ev.clientX; d.py = ev.clientY; d.t = ev.timeStamp;
		d.loin = Math.max(d.loin, Math.hypot(ev.clientX - d.x, ev.clientY - d.y));
		if (d.loin > 5) { try { e.setPointerCapture(ev.pointerId); } catch { return; } }
		bouge(ev.clientX - d.x, ev.clientY - d.y, { dx, dy, dt: dt / 1000, loin: d.loin, ev });
	};
	const lacher = (ev) => {
		if (!d || ev.pointerId !== d.id) return;
		const q = d;
		d = null;
		if (ev.timeStamp - q.t > 90) q.vx = q.vy = 0;
		fin && fin(ev.clientX - q.x, ev.clientY - q.y, { ...q, ev, annule: ev.type === "pointercancel" });
	};
	e.addEventListener("pointermove", suivre);
	e.addEventListener("pointerup", lacher);
	e.addEventListener("pointercancel", lacher);
}

const boucles = new Set();
let avant = 0;
function tourner(ms) {
	const dt = Math.min(.05, (ms - avant) / 1000);
	avant = ms;
	boucles.forEach((f) => { if (f(dt, ms / 1000) === false) boucles.delete(f); });
	if (boucles.size) requestAnimationFrame(tourner);
}
export function boucle(f) {
	if (!boucles.size) { avant = performance.now(); requestAnimationFrame(tourner); }
	boucles.add(f);
	return () => boucles.delete(f);
}

export const MAC = /^(Mac|iP)/.test(navigator.platform);
export const touches = (x) => MAC ? x.replace(/Ctrl\+(?=[CV])/g, "Cmd+").replace(/Alt\+/g, "Ctrl+Option+").replace(/F6/g, "Fn+F6") : x;
export const chiffre = (e) => +(/^[1-9]$/.exec(e.key) || !e.shiftKey && /^Digit([1-9])$/.exec(e.code || "")?.slice(1) || [0])[0];
export const roulis = (e) => (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode === 1 ? 33 : e.deltaMode ? 400 : 1);
export function crans(pas) {
	let reste = 0, avant = -1e9;
	return (e) => {
		const d = roulis(e), neuf = e.timeStamp - avant > 180 || d * reste < 0;
		avant = e.timeStamp;
		reste = neuf ? d : reste + d;
		const n = Math.trunc(reste / pas);
		reste -= n * pas;
		return neuf && !n ? Math.sign(d) : n;
	};
}
