import { h, calme } from "./outils.js";

export function visage(d, { taille = 6, vivant = false, nom = "" } = {}) {
	const cote = d.lignes.length, toile = h("canvas.visage", { width: cote * taille, height: cote * taille, role: nom ? "img" : null, "aria-label": nom || null, "aria-hidden": nom ? null : "true" });
	const c = toile.getContext("2d");
	const peindre = (ferme) => {
		c.clearRect(0, 0, toile.width, toile.height);
		d.lignes.forEach((ligne, y) => [...ligne].forEach((signe, x) => {
			const teinte = d.teintes[ferme && signe === "y" ? "q" : signe];
			if (!teinte) return;
			c.fillStyle = teinte;
			c.fillRect(x * taille, y * taille, taille, taille);
		}));
	};
	peindre(false);
	if (vivant) {
		const cligner = () => {
			if (!toile.isConnected) return;
			if (!calme()) { peindre(true); setTimeout(() => peindre(false), 140); }
			setTimeout(cligner, 2600 + Math.random() * 3200);
		};
		setTimeout(cligner, 1800);
	}
	return toile;
}
