import { h, borne, calme, doux, boucle, icone, t, douceur, coller } from "./outils.js";

const SIGNES = "▖▗▘▙▚▛▜▝▞▟#/\\<>*+=";

export function dechiffrer(e, texte, delai = 0) {
	const propre = [...texte];
	e.setAttribute("aria-label", texte);
	if (e.tagName !== "H1" && e.tagName !== "H2" && e.tagName !== "H3") e.setAttribute("role", "text");
	clearTimeout(e.minuteur);
	if (calme()) { e.textContent = texte; return; }
	const pas = borne(620 / propre.length, 14, 46);
	const depart = performance.now() + delai;
	const tour = () => {
		const age = performance.now() - depart, vus = Math.floor(age / pas);
		if (!e.isConnected && age > 400) return;
		e.textContent = propre.map((c, i) => i < vus || c === " " ? c : i < vus + 7 ? SIGNES[Math.floor(Math.random() * SIGNES.length)] : "\u2007").join("");
		if (vus < propre.length) e.minuteur = setTimeout(tour, 34);
		else e.textContent = texte;
	};
	tour();
}

const VOISINES = { a: "z", e: "r", i: "o", o: "p", u: "i", s: "d", t: "y", n: "b", r: "t", l: "m", m: "l", d: "f", c: "v", p: "o" };

export function scribe(e, texte, { vite = 1, fautes = 2 } = {}) {
	clearTimeout(e.minuteur);
	texte = coller(texte);
	const net = h("span.pour-lecteur", null, texte), vu = h("span", { "aria-hidden": "true" }), plume = h("i.plume", { "aria-hidden": "true" });
	e.replaceChildren(net, vu, plume);
	const finir = () => { clearTimeout(e.minuteur); vu.textContent = texte; plume.classList.add("pose"); };
	if (calme()) { finir(); return finir; }
	const lettres = [...texte], pieges = new Set();
	const possibles = lettres.map((c, i) => VOISINES[c] && i > 4 && i < lettres.length - 3 ? i : -1).filter((i) => i >= 0);
	for (let k = 0; k < Math.min(fautes, possibles.length / 9); k++) pieges.add(possibles[Math.floor((k + Math.random()) * possibles.length / fautes)]);
	let i = 0, erreur = 0;
	const frapper = () => {
		if (!e.isConnected) return;
		if (erreur === 1) { vu.textContent = lettres.slice(0, i).join(""); erreur = 0; pieges.delete(i); e.minuteur = setTimeout(frapper, 90 / vite); return; }
		if (pieges.has(i)) { vu.textContent = lettres.slice(0, i).join("") + VOISINES[lettres[i]]; erreur = 1; e.minuteur = setTimeout(frapper, 260 / vite); return; }
		i++;
		vu.textContent = lettres.slice(0, i).join("");
		if (i >= lettres.length) return finir();
		const c = lettres[i - 1];
		e.minuteur = setTimeout(frapper, (/[.,:;!?]/.test(c) ? 190 : 17 + Math.random() * 24) / vite);
	};
	e.minuteur = setTimeout(frapper, 220);
	return finir;
}

export function rouleaux(valeur, { delai = 0, large = 0 } = {}) {
	const e = h("span.rouleaux", { role: "text" });
	let vu = -1;
	e.vers = (n, attente = 0) => {
		if (n === vu) return;
		vu = n;
		const texte = String(n).padStart(large, "0");
		e.setAttribute("aria-label", n);
		while (e.children.length < texte.length) e.prepend(h("span.rouleau", { "aria-hidden": "true" }, h("span.bande", null, [..."01234567890123456789"].map((c) => h("span", null, c)))));
		while (e.children.length > texte.length) e.firstChild.remove();
		[...texte].forEach((c, i) => {
			const bande = e.children[i].firstChild;
			bande.style.transitionDelay = attente + i * 90 + "ms";
			bande.style.transitionDuration = 900 + i * 260 + "ms";
			const poser = () => { bande.style.transform = `translateY(-${(+c + 10) * 5}%)`; };
			if (calme()) poser(); else requestAnimationFrame(() => requestAnimationFrame(poser));
		});
	};
	e.vers(valeur, delai);
	return e;
}

export function copier(bouton, texte) {
	bouton.addEventListener("click", async (ev) => {
		ev.stopPropagation();
		ev.preventDefault();
		let bon = true;
		try { await navigator.clipboard.writeText(typeof texte === "function" ? texte() : texte); } catch { bon = false; }
		bouton.classList.remove("copie", "rate");
		void bouton.offsetWidth;
		bouton.classList.add(bon ? "copie" : "rate");
		if (bon) eclat(bouton, null, 9);
		clearTimeout(bouton.retour);
		bouton.retour = setTimeout(() => bouton.classList.remove("copie", "rate"), 1500);
	});
	bouton.append(h("span.fait", { "aria-hidden": "true" }, icone("coche"), t("Copié")));
	return bouton;
}

export function maintenir(bouton, fini, ms = 900) {
	let depart = 0, arret = null;
	bouton.classList.add("charge");
	const lacher = () => { if (arret) arret(); arret = null; depart = 0; bouton.style.setProperty("--charge", 0); bouton.classList.remove("tenu"); };
	const tenir = () => {
		if (depart || bouton.disabled) return;
		depart = performance.now();
		bouton.classList.add("tenu");
		arret = boucle(() => {
			const p = borne((performance.now() - depart) / ms, 0, 1);
			bouton.style.setProperty("--charge", p);
			if (p < 1) return true;
			lacher();
			eclat(bouton);
			fini();
			return false;
		});
	};
	bouton.addEventListener("pointerdown", (e) => { if (!e.button) tenir(); });
	["pointerup", "pointerleave", "pointercancel", "blur"].forEach((n) => bouton.addEventListener(n, lacher));
	bouton.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); if (!e.repeat) tenir(); } });
	bouton.addEventListener("keyup", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); lacher(); } });
	return bouton;
}

export function relief(e, force = 9) {
	e.classList.add("relief");
	e.addEventListener("pointermove", (ev) => {
		if (doux() || ev.pointerType === "touch") return;
		const r = e.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width - .5, y = (ev.clientY - r.top) / r.height - .5;
		e.style.setProperty("--ry", x * force + "deg");
		e.style.setProperty("--rx", -y * force + "deg");
		e.style.setProperty("--lx", (x + .5) * 100 + "%");
		e.style.setProperty("--ly", (y + .5) * 100 + "%");
	});
	e.addEventListener("pointerleave", () => { e.style.setProperty("--rx", "0deg"); e.style.setProperty("--ry", "0deg"); });
	return e;
}

export function lueurs(zone) {
	zone.addEventListener("pointermove", (ev) => {
		if (calme() || ev.pointerType === "touch") return;
		zone.querySelectorAll(".lueur").forEach((e) => {
			const r = e.getBoundingClientRect();
			e.style.setProperty("--mx", ev.clientX - r.left + "px");
			e.style.setProperty("--my", ev.clientY - r.top + "px");
		});
	}, { passive: true });
	return zone;
}

let toile, x;
const grains = [];
const couleur = (nom) => getComputedStyle(document.documentElement).getPropertyValue("--" + nom).trim();
const PAS = 3;

function dessiner(dt) {
	x.clearRect(0, 0, toile.width, toile.height);
	for (let i = grains.length - 1; i >= 0; i--) {
		const g = grains[i];
		g.vie -= dt * g.usure;
		if (g.vie <= 0) { grains.splice(i, 1); continue; }
		if (g.vers) {
			const p = 1 - g.vie, e = p * p * (3 - 2 * p);
			g.x = g.dx + (g.vers.x - g.dx) * e + Math.sin(p * Math.PI) * g.vx * .6;
			g.y = g.dy + (g.vers.y - g.dy) * e + Math.sin(p * Math.PI) * g.vy * .6;
		} else {
			g.vy += g.poids * dt;
			g.vx *= 1 - 1.6 * dt;
			g.x += g.vx * dt;
			g.y += g.vy * dt;
		}
		x.globalAlpha = Math.min(1, g.vie * 2.2);
		x.fillStyle = g.couleur;
		x.fillRect(Math.round(g.x / PAS), Math.round(g.y / PAS), g.taille, g.taille);
	}
	x.globalAlpha = 1;
	return grains.length > 0;
}

function semer(liste) {
	if (!toile) { toile = document.getElementById("poudre"); x = toile.getContext("2d"); }
	if (toile.width !== Math.ceil(innerWidth / PAS) || toile.height !== Math.ceil(innerHeight / PAS)) { toile.width = Math.ceil(innerWidth / PAS); toile.height = Math.ceil(innerHeight / PAS); }
	const vide = !grains.length;
	grains.push(...liste);
	if (vide) boucle(dessiner);
}

const centre = (ou) => {
	if (!(ou instanceof Element)) return ou;
	const r = ou.getBoundingClientRect();
	return { x: r.left + r.width / 2, y: r.top + r.height / 2, l: r.width, h: r.height };
};

export function eclat(ou, teinte, nombre = 26) {
	if (doux()) return;
	const c = centre(ou), tons = teinte ? [teinte, couleur("clair")] : [couleur("accent"), couleur("clair"), "#d9662f"];
	semer(Array.from({ length: nombre }, () => {
		const a = Math.random() * Math.PI * 2, v = 90 + Math.random() * 330;
		return { x: c.x + (Math.random() - .5) * (c.l || 0) * .8, y: c.y + (Math.random() - .5) * (c.h || 0) * .6, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 110, poids: 620, vie: 1, usure: 1.1 + Math.random() * .9, taille: 1 + (Math.random() < .4), couleur: tons[Math.floor(Math.random() * tons.length)] };
	}));
}

export function filer(de, vers, teinte, nombre = 34) {
	if (doux()) return;
	const a = centre(de), b = centre(vers), ton = teinte || couleur("accent");
	semer(Array.from({ length: nombre }, () => {
		const dx = a.x + (Math.random() - .5) * (a.l || 10) * .7, dy = a.y + (Math.random() - .5) * (a.h || 10) * .7;
		return { x: dx, y: dy, dx, dy, vers: b, vx: (Math.random() - .5) * 340, vy: (Math.random() - .5) * 260 - 80, vie: 1, usure: .9 + Math.random() * .7, taille: 1 + (Math.random() < .35), couleur: Math.random() < .3 ? couleur("clair") : ton };
	}));
}

export function envoler(e, fini) {
	const r = e.getBoundingClientRect();
	if (calme() || !r.width) { fini(); return; }
	const l = e.cloneNode(true);
	l.removeAttribute("id");
	l.classList.add("envol");
	Object.assign(l.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
	document.body.append(l);
	const cote = Math.random() < .5 ? -1 : 1;
	l.animate([
		{ transform: "none", opacity: 1 },
		{ transform: `translate(${-30 * cote}px, 14px) scale(.7, .5) rotate(${4 * cote}deg)`, opacity: 1, offset: .28 },
		{ transform: `translate(${90 * cote}px, -${r.top * .5}px) scale(.3) rotate(${-16 * cote}deg)`, opacity: 1, offset: .66 },
		{ transform: `translate(${innerWidth * .32 * cote}px, -${r.top + 160}px) scale(.12) rotate(${20 * cote}deg)`, opacity: 0 }
	], { duration: 820 * douceur(), easing: "cubic-bezier(.5,0,.7,.6)" }).onfinish = () => l.remove();
	fini();
}

export function secouer(e) {
	if (doux()) { e.classList.add("refus"); setTimeout(() => e.classList.remove("refus"), 700); return; }
	e.classList.remove("refus");
	void e.offsetWidth;
	e.classList.add("refus");
	setTimeout(() => e.classList.remove("refus"), 700);
}

const POLICE = {
	l: ["##..###", "##..###", "##...##", "##..##.", "##.....", "##.....", "##.....", "#######", "#######"],
	L: ["##.....", "##.....", "##.....", "##.....", "##.....", "##.....", "##.....", "#######", "#######"],
	A: [".#####.", "#######", "##...##", "##...##", "#######", "#######", "##...##", "##...##", "##...##"],
	T: ["#######", "#######", "..###..", "..###..", "..###..", "..###..", "..###..", "..###..", "..###.."],
	E: ["#######", "#######", "##.....", "##.....", "#####..", "#####..", "##.....", "#######", "#######"],
	S: [".######", "#######", "##.....", "###....", ".#####.", "....###", ".....##", "#######", "######."],
	U: ["##...##", "##...##", "##...##", "##...##", "##...##", "##...##", "##...##", "#######", ".#####."],
	R: ["######.", "#######", "##...##", "##...##", "######.", "#####..", "##.###.", "##..###", "##...##"],
	D: ["#####..", "######.", "##..###", "##...##", "##...##", "##...##", "##..###", "######.", "#####.."],
	F: ["#######", "#######", "##.....", "##.....", "#####..", "#####..", "##.....", "##.....", "##....."],
	O: [".#####.", "#######", "##...##", "##...##", "##...##", "##...##", "##...##", "#######", ".#####."],
	" ": ["....", "....", "....", "....", "....", "....", "....", "....", "...."]
};

export function poussiere(toileTitre, lignes) {
	const c = toileTitre.getContext("2d");
	const souris = { x: -999, y: -999 };
	let grille = [], pas = 1, arret = null, l = 0, ht = 0, clair = "", or = "", arrive = false;
	let bas = "", brille = "";
	const teindre = () => {
		const nuit = document.documentElement.dataset.nuit !== "non";
		clair = couleur("clair"); or = couleur("accent");
		bas = nuit ? "#d08a3c" : "#b3242f";
		brille = nuit ? "#ffffff" : "#d98a35";
	};
	const caler = () => {
		const large = toileTitre.clientWidth;
		if (!large) return;
		const colonnes = Math.max(...lignes.map((s) => [...s].reduce((a, k) => a + POLICE[k][0].length + 1, -1)));
		const point = Math.max(2, Math.floor(large / colonnes / 1.02));
		pas = Math.max(1, Math.round(point / 3));
		const n = Math.max(1, Math.floor(point / pas));
		l = Math.ceil(large / pas);
		ht = Math.ceil(lignes.length * 11.5 * n) + 6;
		toileTitre.width = l;
		toileTitre.height = ht;
		toileTitre.style.height = ht * pas + "px";
		teindre();
		const vieux = grille;
		grille = [];
		lignes.forEach((texte, k) => {
			let px = 1;
			for (const lettre of texte) {
				POLICE[lettre].forEach((rang, y) => [...rang].forEach((s, i) => {
					if (s !== "#") return;
					for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
						const bx = (px + i) * n + a, by = 3 + Math.round(k * 11.5 * n) + y * n + b, v = vieux[grille.length];
						grille.push({ bx, by, x: v ? v.x : l * (.7 + Math.random() * .9), y: v ? v.y : ht * (Math.random() * 3 - 1), vx: 0, vy: 0, d: px * 6 + Math.random() * 260, haut: y / 9, bord: a === 0 || b === 0, r: Math.random() });
					}
				}));
				px += POLICE[lettre][0].length + 1;
			}
		});
		relancer();
	};
	let debut = performance.now();
	const rendre = (dt, temps) => {
		const age = performance.now() - debut, net = calme();
		let bouge = false;
		c.clearRect(0, 0, l, ht);
		const rayon = 13;
		for (const g of grille) {
			if (net) { g.x = g.bx; g.y = g.by; } else if (age > g.d || arrive) {
				const ex = g.x - souris.x, ey = g.y - souris.y, e2 = ex * ex + ey * ey;
				g.vx += (g.bx - g.x) * 46 * dt;
				g.vy += (g.by - g.y) * 46 * dt;
				if (e2 < rayon * rayon) { const e = Math.sqrt(e2) || 1, f = (rayon - e) * 60 * dt; g.vx += ex / e * f; g.vy += ey / e * f; }
				g.vx *= 1 - 8.2 * dt;
				g.vy *= 1 - 8.2 * dt;
				g.x += g.vx * dt * 6;
				g.y += g.vy * dt * 6;
			}
			if (Math.abs(g.x - g.bx) + Math.abs(g.y - g.by) > .3) bouge = true;
			const eclaire = !net && Math.sin(temps * 1.1 - g.bx * .035 + g.by * .02) > .985 && g.r > .35;
			c.fillStyle = eclaire ? brille : g.haut < .34 ? clair : g.haut < .67 ? or : bas;
			c.globalAlpha = g.bord ? .84 : 1;
			c.fillRect(Math.round(g.x), Math.round(g.y), 1, 1);
		}
		if (!bouge && age > 1400) arrive = true;
		if (!toileTitre.isConnected) return false;
		return !net;
	};
	const relancer = () => { if (arret) arret(); arret = boucle(rendre); };
	const oeil = new ResizeObserver(caler);
	oeil.observe(toileTitre);
	const repeindre = () => { teindre(); relancer(); };
	document.addEventListener("teinte", repeindre);
	const bouger = (e) => { const r = toileTitre.getBoundingClientRect(); souris.x = (e.clientX - r.left) / pas; souris.y = (e.clientY - r.top) / pas; };
	addEventListener("pointermove", bouger, { passive: true });
	return () => { oeil.disconnect(); document.removeEventListener("teinte", repeindre); removeEventListener("pointermove", bouger); if (arret) arret(); };
}
