import { boucle, calme, langueDite, t } from "./outils.js";

const TOUR = Math.PI * 2;

export const mo = (n) => n >= 1024 ? t("{0} Mo", (n / 1024).toFixed(n >= 102400 ? 0 : 1).replace(".", langueDite() === "fr-FR" ? "," : ".")) : t("{0} Ko", n);

export function disque(toile, { part, tranches = [], cote = 48 }) {
	toile.width = cote;
	toile.height = Math.round(cote * 1.18);
	const c = toile.getContext("2d"), l = toile.width, ht = toile.height, m = l / 2, r = l * .41, style = getComputedStyle(document.documentElement);
	const teinte = (nom) => style.getPropertyValue("--" + nom).trim();
	let monte = calme() ? 1 : 0, tour = 0;

	function peindre() {
		const couleurs = { fond: teinte("fond"), bord: teinte("bord"), choisi: teinte("choisi"), accent: teinte("accent"), clair: teinte("clair"), bien: teinte("bien") };
		c.clearRect(0, 0, l, ht);
		c.fillStyle = couleurs.bord;
		c.fillRect(1, 0, l - 2, ht);
		c.fillRect(0, 1, l, ht - 2);
		c.fillStyle = couleurs.choisi;
		c.fillRect(2, 2, l - 4, ht - 4);
		c.fillStyle = couleurs.bord;
		[[3, 3], [l - 5, 3], [3, ht - 5], [l - 5, ht - 5]].forEach(([x, y]) => c.fillRect(x, y, 2, 2));
		const vu = Math.max(part ? .028 : 0, Math.min(1, part)) * monte, somme = tranches.reduce((a, x) => a + x.poids, 0) || 1;
		for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
			const d = Math.hypot(x, y);
			if (d > r) continue;
			const a = ((Math.atan2(y, x) + TOUR / 4) % TOUR + TOUR) % TOUR / TOUR;
			let ton = d > r - 1.2 ? couleurs.bord : couleurs.fond;
			if (d < r - 1.2 && d > r * .3 && a < vu) {
				let q = a / vu * somme, i = 0;
				while (i < tranches.length - 1 && q > tranches[i].poids) q -= tranches[i++].poids;
				ton = tranches[i]?.couleur || couleurs.accent;
			} else if (d < r - 1.2 && d > r * .3) {
				const reflet = Math.cos((a - .12 - tour) * TOUR * 2);
				if (Math.round(d) % 4 === 0) ton = `color-mix(in srgb, ${couleurs.bord} ${reflet > .7 ? 70 : 34}%, ${couleurs.fond})`;
				else if (reflet > .9) ton = `color-mix(in srgb, ${couleurs.clair} 22%, ${couleurs.fond})`;
			} else if (d <= r * .3) ton = d < r * .12 ? couleurs.fond : d < r * .24 ? couleurs.clair : couleurs.bord;
			c.fillStyle = ton;
			c.fillRect(Math.round(m + x - .5), Math.round(m + 1 + y - .5), 1, 1);
		}
		const ax = l - 6, ay = ht - 6, angle = -2.05 - .3 * monte, long_ = l * .5;
		c.fillStyle = couleurs.clair;
		for (let k = 0; k < long_; k++) c.fillRect(Math.round(ax + Math.cos(angle) * k), Math.round(ay + Math.sin(angle) * k), k < long_ * .3 ? 3 : 2, 2);
		c.fillStyle = couleurs.bord;
		c.fillRect(ax - 2, ay - 2, 5, 5);
		c.fillStyle = Math.sin(tour * 40) > -.4 ? couleurs.bien : couleurs.fond;
		c.fillRect(5, ht - 7, 2, 2);
	}

	peindre();
	if (calme()) return () => {};
	let attente = 0;
	return boucle((dt) => {
		if (!toile.isConnected) return false;
		monte = Math.min(1, monte + dt * 1.1);
		tour += dt * .12;
		if ((attente += dt) < .06) return true;
		attente = 0;
		peindre();
		return true;
	});
}
