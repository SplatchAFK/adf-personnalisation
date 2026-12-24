const HISTOIRE = 3000;
const LARGES = [[0x1100, 0x115f], [0x231a, 0x231b], [0x23e9, 0x23ec], [0x25fd, 0x25fe], [0x2614, 0x2615], [0x2648, 0x2653], [0x26a1, 0x26a1], [0x26bd, 0x26be], [0x26c4, 0x26c5], [0x2705, 0x2705], [0x270a, 0x270b], [0x2728, 0x2728], [0x274c, 0x274c], [0x2753, 0x2755], [0x2757, 0x2757], [0x2795, 0x2797], [0x2b1b, 0x2b1c], [0x2b50, 0x2b50], [0x2e80, 0x303e], [0x3041, 0x33ff], [0x3400, 0x4dbf], [0x4e00, 0x9fff], [0xa000, 0xa4cf], [0xac00, 0xd7a3], [0xf900, 0xfaff], [0xfe30, 0xfe6f], [0xff00, 0xff60], [0xffe0, 0xffe6], [0x1f300, 0x1f64f], [0x1f680, 0x1f6ff], [0x1f900, 0x1f9ff], [0x1fa70, 0x1faff], [0x20000, 0x3fffd]];
const LIGNES = { j: "┘", k: "┐", l: "┌", m: "└", n: "┼", q: "─", t: "├", u: "┤", v: "┴", w: "┬", x: "│", a: "▒", f: "°", g: "±", o: "⎺", s: "⎽", "`": "◆", "~": "·", y: "≤", z: "≥" };

export function largeur(code) {
	if (code < 0x300) return 1;
	if (code <= 0x36f || (code >= 0x200b && code <= 0x200f) || (code >= 0x20d0 && code <= 0x20ff) || (code >= 0xfe00 && code <= 0xfe0f)) return 0;
	return code >= 0x1100 && LARGES.some(([a, b]) => code >= a && code <= b) ? 2 : 1;
}

const NU = { encre: null, papier: null, gras: 0, pale: 0, penche: 0, trait: 0, barre: 0, inverse: 0, cache: 0 };
const VIDE = { c: " ", s: NU };

export class Emulateur {
	constructor(large, haut) {
		this.large = large;
		this.haut = haut;
		this.repondre = () => {};
		this.sonner = () => {};
		this.decodeur = new TextDecoder("utf-8");
		this.histoire = [];
		this.sales = new Set();
		this.tout = true;
		this.titre = "";
		this.remettre();
	}

	remettre() {
		this.lignes = Array.from({ length: this.haut }, () => []);
		this.autre = null;
		this.x = this.y = 0;
		this.s = NU;
		this.garde = null;
		this.debut = 0;
		this.fin = this.haut - 1;
		this.attend = false;
		this.montre = true;
		this.replie = true;
		this.insere = false;
		this.origine = false;
		this.fleches = false;
		this.pave = false;
		this.colle = this.tient = false;
		this.souris = 0;
		this.sourisFine = false;
		this.tables = ["B", "B"];
		this.table = 0;
		this.etat = "texte";
		this.suite = "";
		this.dernier = " ";
		this.tabs = null;
		this.tout = true;
	}

	salir(y) { this.sales.add(y); }
	ligne(y) { return this.lignes[y]; }

	ecrire(octets) {
		const texte = this.decodeur.decode(octets, { stream: true });
		for (const c of texte) this[this.etat](c, c.codePointAt(0));
	}

	texte(c, n) {
		if (n === 0x1b) { this.etat = "echappe"; this.suite = ""; return; }
		if (n < 0x20 || n === 0x7f) { this.controle(n); return; }
		if (n >= 0x80 && n < 0xa0) return;
		this.poser(this.tables[this.table] === "0" && LIGNES[c] ? LIGNES[c] : c, n);
	}

	controle(n) {
		if (n === 7) this.sonner();
		else if (n === 8) { this.x = Math.max(0, this.x - 1); this.attend = false; }
		else if (n === 9) this.tabuler(1);
		else if (n === 10 || n === 11 || n === 12) this.descendre();
		else if (n === 13) { this.x = 0; this.attend = false; }
		else if (n === 14) this.table = 1;
		else if (n === 15) this.table = 0;
	}

	tabuler(n) {
		this.attend = false;
		const pose = (x) => this.tabs ? this.tabs.has(x) : x % 8 === 0;
		n = Math.max(-this.large, Math.min(this.large, n));
		for (; n > 0; n--) do this.x++; while (this.x < this.large - 1 && !pose(this.x));
		for (; n < 0; n++) do this.x--; while (this.x > 0 && !pose(this.x));
		this.x = Math.min(this.large - 1, Math.max(0, this.x));
	}

	poser(c, n) {
		const l = largeur(n);
		if (!l) {
			const cible = this.ligne(this.y)[this.attend ? this.x : this.x - 1];
			if (cible) { this.ligne(this.y)[this.attend ? this.x : this.x - 1] = { ...cible, c: cible.c + c }; this.salir(this.y); }
			return;
		}
		if (this.attend || (l === 2 && this.x === this.large - 1 && this.replie)) {
			this.ligne(this.y).suite = true;
			this.x = 0;
			this.attend = false;
			this.descendre();
		}
		const rang = this.ligne(this.y);
		for (let i = rang.length; i < this.x; i++) rang[i] = VIDE;
		if (this.insere) { rang.splice(this.x, 0, ...Array(l).fill(VIDE)); rang.length = Math.min(rang.length, this.large); }
		if (rang[this.x] && rang[this.x].c === "" && this.x) rang[this.x - 1] = { c: " ", s: rang[this.x - 1].s };
		if (rang[this.x + l] && rang[this.x + l].c === "") rang[this.x + l] = { c: " ", s: rang[this.x + l].s };
		rang[this.x] = { c, s: this.s };
		if (l === 2 && this.x + 1 < this.large) rang[this.x + 1] = { c: "", s: this.s };
		this.dernier = c;
		this.salir(this.y);
		this.x += l;
		if (this.x >= this.large) { this.x = this.large - 1; this.attend = this.replie; }
	}

	descendre() {
		if (this.y === this.fin) this.monter(1);
		else if (this.y < this.haut - 1) this.y++;
	}

	vide() { return this.s.papier === null ? [] : Array.from({ length: this.large }, () => ({ c: " ", s: { ...NU, papier: this.s.papier } })); }

	monter(n, haut = this.debut) {
		for (n = Math.min(n, this.fin - haut + 1); n > 0; n--) {
			const [partie] = this.lignes.splice(haut, 1);
			this.lignes.splice(this.fin, 0, this.vide());
			if (!haut && !this.autre) { this.histoire.push(partie); if (this.histoire.length > HISTOIRE) this.histoire.shift(); }
		}
		this.tout = true;
	}

	baisser(n, haut = this.debut) {
		for (n = Math.min(n, this.fin - haut + 1); n > 0; n--) { this.lignes.splice(this.fin, 1); this.lignes.splice(haut, 0, this.vide()); }
		this.tout = true;
	}

	echappe(c) {
		this.etat = "texte";
		if (c === "[") { this.etat = "sequence"; this.suite = ""; }
		else if (c === "]") { this.etat = "ordre"; this.suite = ""; }
		else if (c === "P" || c === "X" || c === "^" || c === "_") { this.etat = "avale"; this.suite = ""; }
		else if (c === "(" || c === ")") { this.etat = "tableDe"; this.suite = c; }
		else if (c === "*" || c === "+" || c === "#" || c === "%" || c === " ") this.etat = "saute";
		else if (c === "7") this.garder();
		else if (c === "8") this.rendre();
		else if (c === "D") this.descendre();
		else if (c === "E") { this.x = 0; this.attend = false; this.descendre(); }
		else if (c === "M") { this.attend = false; if (this.y === this.debut) this.baisser(1); else if (this.y) this.y--; }
		else if (c === "H") { this.poserTabs(); this.tabs.add(this.x); }
		else if (c === "c") { this.histoire = []; this.remettre(); }
		else if (c === "=") this.pave = true;
		else if (c === ">") this.pave = false;
		else if (c === "\x1b") this.etat = "echappe";
	}

	saute() { this.etat = "texte"; }
	tableDe(c) { this.tables[this.suite === ")" ? 1 : 0] = c; this.etat = "texte"; }
	poserTabs() { this.tabs ||= new Set(Array.from({ length: 80 }, (_, i) => i * 8)); }

	avale(c, n) {
		if (n === 0x1b) this.suite = "\x1b";
		else if (n === 0x9c || n === 0x18 || (this.suite === "\x1b" && c === "\\")) this.etat = "texte";
		else this.suite = "";
	}

	ordre(c, n) {
		const coupe = this.suite.endsWith("\x1b"), fini = n === 7 || n === 0x9c || (coupe && c === "\\");
		if (coupe && !fini) { this.echappe(c); return; }
		if (!fini) { if (n === 0x18) this.etat = "texte"; else if (this.suite.length < 4096 || n === 0x1b) this.suite += c; return; }
		this.etat = "texte";
		const [, quoi, reste] = /^(\d+);([^]*)$/.exec(this.suite.replace(/\x1b$/, "")) || [];
		if (quoi === "0" || quoi === "2") this.titre = reste.replace(/[\0-\x1f]/g, "").slice(0, 120);
	}

	sequence(c, n) {
		if (n === 0x1b) { this.etat = "echappe"; return; }
		if (n < 0x20) { this.controle(n); return; }
		if (n < 0x40) { if (this.suite.length < 256) this.suite += c; return; }
		this.etat = "texte";
		const [, avant, nombres, entre] = /^([<=>?]?)([\d;:]*)([ -/]*)/.exec(this.suite);
		const v = nombres.split(";").map((x) => x === "" ? 0 : parseInt(x, 10) || 0);
		if (avant === "?") { if (c === "h" || c === "l") v.forEach((m) => this.mode(m, c === "h")); else if (c === "J" || c === "K") this.effacer(c, v[0]); return; }
		if (avant === ">") { if (c === "c") this.repondre("\x1b[>0;1;0c"); return; }
		if (avant) return;
		if (entre) { if (entre === "!" && c === "p") this.adoucir(); return; }
		this.agir(c, v, nombres);
	}

	agir(c, v, nombres) {
		const n = Math.max(1, v[0]), haut = this.origine ? this.debut : 0, bas = this.origine ? this.fin : this.haut - 1;
		const aller = (x, y) => { this.x = Math.min(this.large - 1, Math.max(0, x)); this.y = y; this.attend = false; };
		const limiteHaut = this.y >= this.debut ? this.debut : 0, limiteBas = this.y <= this.fin ? this.fin : this.haut - 1;
		switch (c) {
		case "A": aller(this.x, Math.max(limiteHaut, this.y - n)); break;
		case "B": case "e": aller(this.x, Math.min(limiteBas, this.y + n)); break;
		case "C": case "a": aller(this.x + n, this.y); break;
		case "D": aller(this.x - n, this.y); break;
		case "E": aller(0, Math.min(limiteBas, this.y + n)); break;
		case "F": aller(0, Math.max(limiteHaut, this.y - n)); break;
		case "G": case "`": aller(n - 1, this.y); break;
		case "H": case "f": aller(Math.max(1, v[1] || 1) - 1, Math.min(bas, haut + n - 1)); break;
		case "d": aller(this.x, Math.min(bas, haut + n - 1)); break;
		case "I": this.tabuler(n); break;
		case "Z": this.tabuler(-n); break;
		case "J": case "K": this.effacer(c, v[0]); break;
		case "L": if (this.y >= this.debut && this.y <= this.fin) this.baisser(n, this.y); break;
		case "M": if (this.y >= this.debut && this.y <= this.fin) this.oter(n); break;
		case "P": { const l = this.ligne(this.y); l.splice(this.x, n); this.attend = false; this.salir(this.y); break; }
		case "@": { const l = this.ligne(this.y); if (this.x < l.length) l.splice(this.x, 0, ...Array(Math.min(n, this.large)).fill(VIDE)); l.length = Math.min(l.length, this.large); this.salir(this.y); break; }
		case "X": this.blanchir(this.y, this.x, this.x + n); break;
		case "S": this.monter(n); break;
		case "T": this.baisser(n); break;
		case "b": for (let i = 0; i < Math.min(n, this.large * this.haut); i++) this.poser(this.dernier, this.dernier.codePointAt(0)); break;
		case "g": if (v[0] === 3) this.tabs = new Set(); else { this.poserTabs(); this.tabs.delete(this.x); } break;
		case "h": case "l": if (v.includes(4)) this.insere = c === "h"; break;
		case "m": this.colorer(nombres); break;
		case "n": if (v[0] === 5) this.repondre("\x1b[0n"); else if (v[0] === 6) this.repondre(`\x1b[${this.y - haut + 1};${this.x + 1}R`); break;
		case "c": this.repondre("\x1b[?62;22c"); break;
		case "r": {
			const a = n - 1, b = Math.min(this.haut, v[1] || this.haut) - 1;
			if (a < b) { this.debut = a; this.fin = b; aller(0, this.origine ? a : 0); }
			break;
		}
		case "s": this.garder(); break;
		case "u": this.rendre(); break;
		}
	}

	oter(n) {
		for (n = Math.min(n, this.fin - this.y + 1); n > 0; n--) { this.lignes.splice(this.y, 1); this.lignes.splice(this.fin, 0, this.vide()); }
		this.tout = true;
	}

	blanchir(y, a, b) {
		const l = this.ligne(y), s = this.s.papier === null ? NU : { ...NU, papier: this.s.papier };
		b = Math.min(b, this.large);
		if (s === NU && b >= l.length) l.length = Math.min(l.length, a);
		else for (let i = Math.min(a, l.length); i < b; i++) l[i] = i < a || s === NU ? VIDE : { c: " ", s };
		if (b === this.large) l.suite = false;
		this.salir(y);
	}

	effacer(c, n) {
		this.attend = false;
		if (c === "K") { this.blanchir(this.y, n ? 0 : this.x, n === 1 ? this.x + 1 : this.large); return; }
		if (n === 3) { this.histoire = []; this.tout = true; return; }
		if (n !== 1) { if (n === 0) this.blanchir(this.y, this.x, this.large); for (let y = n === 0 ? this.y + 1 : 0; y < this.haut; y++) this.blanchir(y, 0, this.large); }
		else { for (let y = 0; y < this.y; y++) this.blanchir(y, 0, this.large); this.blanchir(this.y, 0, this.x + 1); }
	}

	garder() { this.garde = { x: this.x, y: this.y, s: this.s, tables: [...this.tables], table: this.table, origine: this.origine, attend: this.attend }; }
	rendre() {
		const g = this.garde || { x: 0, y: 0, s: NU, tables: ["B", "B"], table: 0, origine: false, attend: false };
		Object.assign(this, g, { tables: [...g.tables], x: Math.min(g.x, this.large - 1), y: Math.min(g.y, this.haut - 1) });
	}

	adoucir() {
		Object.assign(this, { montre: true, insere: false, origine: false, fleches: false, pave: false, replie: true, s: NU, debut: 0, fin: this.haut - 1, tables: ["B", "B"], table: 0, garde: null });
	}

	mode(m, oui) {
		if (m === 1) this.fleches = oui;
		else if (m === 6) { this.origine = oui; this.x = 0; this.y = oui ? this.debut : 0; this.attend = false; }
		else if (m === 7) this.replie = oui;
		else if (m === 25) this.montre = oui;
		else if (m === 1000 || m === 1002 || m === 1003) this.souris = oui ? m : 0;
		else if (m === 1006) this.sourisFine = oui;
		else if (m === 2004) this.colle = oui;
		else if (m === 2026) this.tient = oui;
		else if (m === 47 || m === 1047 || m === 1049) {
			if (oui === !!this.autre) return;
			if (oui) {
				if (m === 1049) this.garder();
				this.autre = { lignes: this.lignes, garde: this.garde };
				this.lignes = Array.from({ length: this.haut }, () => []);
				this.garde = null;
			} else {
				this.lignes = this.autre.lignes;
				this.garde = this.autre.garde;
				this.autre = null;
				if (m === 1049) this.rendre();
			}
			this.debut = 0;
			this.fin = this.haut - 1;
			this.tout = true;
		}
	}

	colorer(nombres) {
		const v = nombres.replace(/:(\d*):(\d+):(\d+):(\d+)/g, (_, a, r, g, b) => `;${r};${g};${b}`).split(/[;:]/).map((x) => x === "" ? 0 : +x);
		let s = { ...this.s };
		for (let i = 0; i < v.length; i++) {
			const n = v[i];
			if (!n) s = { ...NU };
			else if (n === 1) s.gras = 1;
			else if (n === 2) s.pale = 1;
			else if (n === 3) s.penche = 1;
			else if (n === 4 || n === 21) s.trait = 1;
			else if (n === 7) s.inverse = 1;
			else if (n === 8) s.cache = 1;
			else if (n === 9) s.barre = 1;
			else if (n === 22) s.gras = s.pale = 0;
			else if (n === 23) s.penche = 0;
			else if (n === 24) s.trait = 0;
			else if (n === 27) s.inverse = 0;
			else if (n === 28) s.cache = 0;
			else if (n === 29) s.barre = 0;
			else if (n >= 30 && n <= 37) s.encre = n - 30;
			else if (n >= 40 && n <= 47) s.papier = n - 40;
			else if (n >= 90 && n <= 97) s.encre = n - 82;
			else if (n >= 100 && n <= 107) s.papier = n - 92;
			else if (n === 39) s.encre = null;
			else if (n === 49) s.papier = null;
			else if (n === 38 || n === 48) {
				let couleur = null;
				if (v[i + 1] === 5) { couleur = v[i + 2] & 255; i += 2; }
				else if (v[i + 1] === 2) { couleur = "#" + [2, 3, 4].map((k) => Math.min(255, v[i + k] || 0).toString(16).padStart(2, "0")).join(""); i += 4; }
				s[n === 38 ? "encre" : "papier"] = couleur;
			}
		}
		this.s = Object.keys(NU).every((k) => s[k] === NU[k]) ? NU : s;
	}

	cadrer(large, haut) {
		if (large === this.large && haut === this.haut) return;
		const ranger = (lignes, garder, y) => {
			while (lignes.length > haut && lignes.length - 1 > y && !lignes[lignes.length - 1].length) lignes.pop();
			let ote = 0;
			while (lignes.length > haut) { const l = lignes.shift(); ote++; if (garder) this.histoire.push(l); }
			while (garder && lignes.length < haut && this.histoire.length) { lignes.unshift(this.histoire.pop()); ote--; }
			while (lignes.length < haut) lignes.push([]);
			return ote;
		};
		if (this.autre) {
			const y = this.autre.garde ? this.autre.garde.y : 0, ote = ranger(this.autre.lignes, true, y);
			if (this.autre.garde) this.autre.garde.y = Math.min(haut - 1, Math.max(0, y - ote));
		}
		this.y = Math.min(haut - 1, Math.max(0, this.y - ranger(this.lignes, !this.autre, this.y)));
		this.large = large;
		this.haut = haut;
		this.x = Math.min(this.x, large - 1);
		this.debut = 0;
		this.fin = haut - 1;
		this.attend = false;
		this.tout = true;
	}

	total() { return this.histoire.length + this.haut; }
	rang(i) { return i < this.histoire.length ? this.histoire[i] : this.lignes[i - this.histoire.length] || []; }
	lire(i, a = 0, b = Infinity) { return this.rang(i).slice(a, b).map((k) => k.c).join(""); }
}
