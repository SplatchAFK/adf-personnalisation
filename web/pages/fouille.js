export const plat = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’\-]/g, " ");

function proche(a, b) {
	if (Math.abs(a.length - b.length) > 1) return false;
	let i = 0;
	while (i < a.length && a[i] === b[i]) i++;
	return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) || a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}

function dansLeNom(l, x) {
	if (l.mots.includes(x)) return 100;
	if (l.nom.startsWith(x)) return 92;
	if (l.mots.some((y) => y.startsWith(x))) return 80;
	if (x.length > 1 && l.nom.includes(x)) return 60;
	return x.length > 2 && l.colle.includes(x) ? 58 : 0;
}

export function noterLivre(l, mots, flou) {
	let total = 0, raison = -1;
	for (const x of mots) {
		let n = dansLeNom(l, x);
		if (!n && flou && x.length > 3 && l.mots.some((y) => y.length > 3 && (proche(x, y) || y.length > x.length && proche(x, y.slice(0, x.length))))) n = 50;
		if (!n && x.length > 1 && l.autour.includes(x)) n = 45;
		if (x.length > 1 || mots.length > 1) {
			const debut = new RegExp("(^|[^a-z0-9])" + x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), k = n < 60 ? l.notions.findIndex((y) => debut.test(y)) : -1;
			if (k >= 0) { raison = k; n = Math.max(n, 36); }
			if (!n && x.length > 2 && debut.test(l.texte)) n = 22;
			if (!n && x.length > 2) {
				const vus = l.liens.flatMap((y, j) => y.includes(" " + x) ? [j] : []);
				if (vus.length) { raison = vus[0]; n = 8 + Math.min(10, vus.length); }
			}
		}
		if (!n) return null;
		total += n;
	}
	return { total: total / mots.length + (mots.length > 1 && l.nom.includes(mots.join(" ")) ? 30 : 0) - l.nom.length * .05, raison };
}
