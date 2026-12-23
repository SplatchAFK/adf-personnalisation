import { boucle, calme, melange } from "./outils.js";

const L = 176, H = 104;
export const PLACES = [[34, 76, 92, 22], [8, 26, 34, 43], [62, 14, 52, 56], [128, 8, 40, 44], [134, 62, 32, 34]];

export function machine(toile, lire) {
	const x = toile.getContext("2d");
	toile.width = L;
	toile.height = H;
	const etincelles = [];
	const r = (a, b, l, h, c) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), l, h); };
	const caisse = (a, b, l, h, c, haut, bas) => { r(a, b, l, h, c); r(a, b, l, 1, haut); r(a, b, 1, h, haut); r(a, b + h - 1, l, 1, bas); r(a + l - 1, b, 1, h, bas); };
	const disque = (a, b, n, c) => { for (let j = -n; j <= n; j++) { const d = Math.floor(Math.sqrt(n * n - j * j + n * .6)); r(a - d, b + j, d * 2 + 1, 1, c); } };
	const rayon = (a, b, n, angle, c) => { for (let k = 2; k < n; k++) r(a + Math.cos(angle) * k, b + Math.sin(angle) * k, 1, 1, c); };

	const peindre = (dt, temps) => {
		if (!toile.isConnected) return false;
		const { parts, choisie, p } = lire(), ici = calme() ? 0 : temps;
		const vie = (i) => parts[i], allume = (i) => parts[i] >= 1;
		const mort = p.bord, fer = p.choisi, ombre = p.fond, or = p.accent, clair = p.clair;
		x.clearRect(0, 0, L, H);
		r(20, 98, 138, 3, ombre);
		r(26, 72, 4, 28, fer); r(148, 72, 4, 28, fer);
		caisse(16, 66, 146, 8, fer, mort, ombre);
		for (let k = 0; k < 18; k++) r(20 + k * 8, 69, 2, 2, ombre);
		r(41, 46, 21, 3, allume(1) ? or : mort); r(114, 34, 14, 3, allume(3) ? or : mort); r(114, 76, 20, 3, allume(4) ? or : mort);
		if (!calme()) for (let k = 0; k < 3; k++) {
			if (allume(1)) r(41 + (ici * 14 + k * 7) % 20, 46, 2, 3, clair);
			if (allume(3)) r(127 - (ici * 14 + k * 5) % 13, 34, 2, 3, clair);
		}

		caisse(8, 26, 34, 43, p.panneau, mort, ombre);
		[[17, 38], [33, 38]].forEach(([a, b], k) => {
			disque(a, b, 7, fer); disque(a, b, 6, vie(1) ? "#6f86c9" : ombre);
			const v = ici * (vie(1) ? 3.2 * vie(1) : 0) * (k ? -1 : 1);
			for (let q = 0; q < 3; q++) rayon(a, b, 6, v + q * 2.094, vie(1) ? clair : fer);
			disque(a, b, 1, vie(1) ? or : mort);
		});
		for (let k = 0; k < 6; k++) { const on = vie(1) > k / 6; r(12 + k * 5, 52, 3, 4, on ? (melange(Math.floor(ici * 5) + k) % 3 || calme() ? or : p.bien) : ombre); r(12 + k * 5, 59, 3, 4, on ? p.bien : ombre); }

		caisse(62, 14, 52, 54, p.panneau, mort, ombre);
		const force = vie(2), cx = 88, cy = 38, tour = ici * force * 2.4;
		disque(cx, cy, 17, fer);
		for (let k = 0; k < 10; k++) { const a = tour + k * .6283; disque(cx + Math.cos(a) * 17, cy + Math.sin(a) * 17, 2, force ? "#b98549" : fer); }
		disque(cx, cy, 14, force ? "#b98549" : fer); disque(cx, cy, 10, ombre);
		const coeur = force ? 5 + (calme() ? 1 : Math.sin(ici * 5) * 1.4) * force : 3;
		if (force) { disque(cx, cy, Math.round(coeur) + 2, "#a2432a"); disque(cx, cy, Math.round(coeur), or); disque(cx, cy, 2, clair); } else disque(cx, cy, 3, mort);
		for (let k = 0; k < 4; k++) rayon(cx, cy, 11, tour + k * 1.5708 + .4, force ? "#b98549" : fer);
		r(66, 60, 44, 4, ombre); r(66, 60, Math.round(44 * force), 4, or);
		r(96, 4, 8, 11, fer); r(94, 3, 12, 2, mort);
		if (force && !calme()) for (let k = 0; k < 5; k++) { const age = (ici * .5 + k / 5) % 1; x.globalAlpha = (1 - age) * .5; disque(100 + Math.sin(k * 3 + ici) * 4 * age, 2 - age * 10 + 6, 1 + Math.round(age * 3), p.doux); x.globalAlpha = 1; }

		caisse(128, 24, 40, 28, p.panneau, mort, ombre);
		r(134, 8, 1, 16, mort); r(133, 7, 3, 2, vie(3) ? p.alerte : fer);
		for (let k = 0; k < 28; k++) { const on = vie(3), y = on ? Math.sin(k * .55 + ici * 6) * 4 * on * (.5 + .5 * Math.sin(ici * 1.7 + k * .2)) : 0; r(133 + k, 35 + y, 1, 2, on ? p.bien : fer); }
		r(132, 44, 18, 4, ombre); r(132 + (vie(3) ? 8 + Math.sin(ici) * 6 : 1), 43, 2, 6, or); disque(160, 45, 3, vie(3) ? or : fer);
		if (vie(3)) for (let k = 0; k < 3; k++) { const n = (ici * 9 + k * 6) % 18; x.globalAlpha = 1 - n / 18; for (let a = -4; a <= 4; a++) r(134 + Math.cos(a * .2) * n + 2, 8 + Math.sin(a * .2) * n, 1, 1, or); x.globalAlpha = 1; }

		caisse(134, 62, 32, 34, p.panneau, mort, ombre);
		const ouvert = allume(4), saut = ouvert ? 5 : 0;
		r(143, 68 - saut, 3, 10, ouvert ? or : mort); r(154, 68 - saut, 3, ouvert ? 5 : 10, ouvert ? or : mort); r(143, 66 - saut, 14, 3, ouvert ? or : mort);
		caisse(140, 76, 20, 15, vie(4) ? or : fer, vie(4) ? clair : mort, ombre); disque(150, 82, 2, ombre); r(149, 83, 3, 5, ombre);

		caisse(34, 78, 92, 20, p.panneau, mort, ombre);
		for (let j = 0; j < 3; j++) for (let k = 0; k < 14; k++) {
			const rang = (j * 14 + k) / 43, on = vie(0) > rang, frappe = on && !calme() && melange(Math.floor(ici * 7) * 31 + j * 14 + k) % 23 === 0;
			r(37 + k * 6 + j, 81 + j * 5 + (frappe ? 1 : 0), 5, 3, frappe ? clair : on ? or : ombre);
		}

		parts.forEach((v, i) => {
			if (v || calme() || Math.random() > dt * .9) return;
			const [a, b, l, h] = PLACES[i];
			for (let k = 0; k < 6; k++) etincelles.push({ x: a + l * (.3 + Math.random() * .4), y: b + h * .4, vx: (Math.random() - .5) * 46, vy: -Math.random() * 34, vie: .5 });
		});
		for (let k = etincelles.length - 1; k >= 0; k--) {
			const e = etincelles[k];
			e.vie -= dt; e.vy += 90 * dt; e.x += e.vx * dt; e.y += e.vy * dt;
			if (e.vie <= 0) etincelles.splice(k, 1); else r(e.x, e.y, 1, 1, e.vie > .25 ? clair : or);
		}
		if (choisie >= 0) {
			const [a, b, l, h] = PLACES[choisie], q = calme() ? 0 : Math.round(Math.sin(ici * 4) * .5 + .5);
			[[a - 3 - q, b - 3 - q, 1, 1], [a + l + 2 + q, b - 3 - q, -1, 1], [a - 3 - q, b + h + 2 + q, 1, -1], [a + l + 2 + q, b + h + 2 + q, -1, -1]].forEach(([c, d, s, v]) => { r(s > 0 ? c : c - 5, d, 6, 1, or); r(c, v > 0 ? d : d - 5, 1, 6, or); });
		}
		return !calme();
	};
	let arret = boucle(peindre);
	return { redessiner() { arret(); arret = boucle(peindre); }, arreter: () => arret() };
}
