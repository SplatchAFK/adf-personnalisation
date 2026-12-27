import { h, t, vider, icone, garde, borne, MAC, touches, roulis, crans } from "./outils.js";
import { api, chercher, defi, relire } from "./donnees.js";
import { Emulateur } from "./emulateur.js";
import { PALETTE, tracer } from "./pixels.js";
import { extraire } from "./porte.js";
import { sortirDrapeau } from "./console.js";

const POLICE = '"Cascadia Mono","JetBrains Mono","DejaVu Sans Mono",Menlo,Consolas,monospace';
const FOND = "#0c0a10", ENCRE = "#f3e3c6", CHOIX = "#5a4586";
const FLECHES = { ArrowUp: "A", ArrowDown: "B", ArrowRight: "C", ArrowLeft: "D", Home: "H", End: "F" };
const PAGES = { Insert: 2, Delete: 3, PageUp: 5, PageDown: 6, F7: 18, F8: 19, F9: 20, F10: 21 };
const FONCTIONS = { F1: "P", F2: "Q", F3: "R", F4: "S" };
const TAILLES = [11, 12, 13, 14, 15, 16, 18, 20, 23];
const encodeur = new TextEncoder();
const onglets = [];
let vue = null, tour = 0, coupe = null, limite = 8;

const vivants = () => onglets.filter((o) => !o.fini);
const lieuDe = (o) => (o.emu.titre || "").replace(/^[^\s:@]+@[^\s:]+: ?/, "");
const nommer = (o) => lieuDe(o).replace(/^[~/].*\/(?=[^/]+$)/, "") || (o.defi ? defi(o.defi)?.titre : "") || t("Home des fous");

function ajouter(numero, sujet, debut = 0, but = 0) {
	const o = { numero, defi: sujet, vu: debut, but, fini: false, ne: performance.now(), file: [], envoie: false, rates: 0, emu: new Emulateur(80, 24), haut: 0, choix: null };
	o.emu.repondre = (texte) => { if (o.vu >= o.but) frapper(o, texte); };
	onglets.push(o);
	return o;
}

async function retrouver() {
	const avant = [...onglets], r = await api("onglets");
	if (!r.bien) return;
	limite = r.limite;
	r.onglets.forEach((x) => { if (!onglets.some((o) => o.numero === x.numero)) ajouter(x.numero, x.defi, x.debut, x.fin); });
	for (const o of avant) if (onglets.includes(o) && !r.onglets.some((x) => x.numero === o.numero)) { o.fini = true; onglets.splice(onglets.indexOf(o), 1); }
}

async function frapper(o, texte) {
	const octets = encodeur.encode(texte);
	for (let i = 0; i < octets.length; i += 3000) o.file.push(octets.slice(i, i + 3000));
	if (o.envoie) return;
	o.envoie = true;
	while (o.file.length && !o.fini) {
		let paquet = o.file.shift();
		while (o.file.length && paquet.length + o.file[0].length <= 3000) { const suite = o.file.shift(), tout = new Uint8Array(paquet.length + suite.length); tout.set(paquet); tout.set(suite, paquet.length); paquet = tout; }
		const hexa = Array.from(paquet, (x) => x.toString(16).padStart(2, "0")).join("");
		const r = await api("frappe", { numero: o.numero, octets: hexa });
		if (!r.bien) { if (r.coupe || o.fini) break; o.file.unshift(paquet); await new Promise((f) => setTimeout(f, 60)); if (++o.rates > 50) break; } else o.rates = 0;
	}
	o.envoie = false;
}

function recevoir(octets) {
	for (let p = 0; p < octets.length;) {
		const fin = octets.indexOf(10, p), [numero, depuis, taille, vivant] = String.fromCharCode(...octets.subarray(p, fin)).split(" ").map(Number);
		p = fin + 1 + taille;
		const o = onglets.find((x) => x.numero === numero);
		if (!o) continue;
		const avant = o.emu.histoire.length;
		o.emu.ecrire(octets.subarray(fin + 1, p));
		if (o.haut) o.haut = borne(o.haut + o.emu.histoire.length - avant, 0, o.emu.histoire.length);
		o.vu = depuis + taille;
		if (!vivant) { o.fini = true; finir(o); }
	}
	vue && vue.rafraichir();
}

function finir(o) {
	if (performance.now() - o.ne > 1500 || o.but) { clore(o); return; }
	o.emu.ecrire(encodeur.encode(`\r\n${t("Ce terminal s'est fermé tout de suite.")}\r\n`));
}

async function suivre() {
	const moi = ++tour;
	coupe && coupe.abort();
	while (vue && moi === tour && vivants().length) {
		coupe = new AbortController();
		try {
			const r = await chercher("flux?vus=" + vivants().map((o) => `${o.numero}:${o.vu}`).join(","), coupe.signal);
			if (moi !== tour) return;
			if (!r.ok) throw new Error(r.status);
			recevoir(new Uint8Array(await r.arrayBuffer()));
		} catch {
			if (moi !== tour || !vue) return;
			await new Promise((f) => setTimeout(f, 900));
		}
	}
}

async function clore(o) {
	const i = onglets.indexOf(o);
	if (i < 0) return;
	onglets.splice(i, 1);
	o.fini = true;
	if (vue) vue.choisir(vue.ici === o ? onglets[Math.min(i, onglets.length - 1)] || null : vue.ici);
	suivre();
	await api("clore", { numero: o.numero });
}

function traduire(e, emu) {
	const m = 1 + (e.shiftKey ? 1 : 0) + (e.altKey ? 2 : 0) + (e.ctrlKey ? 4 : 0), k = e.key;
	if (FLECHES[k]) return m > 1 ? `\x1b[1;${m}${FLECHES[k]}` : (emu.fleches ? "\x1bO" : "\x1b[") + FLECHES[k];
	if (PAGES[k]) return m > 1 ? `\x1b[${PAGES[k]};${m}~` : `\x1b[${PAGES[k]}~`;
	if (FONCTIONS[k]) return m > 1 ? `\x1b[1;${m}${FONCTIONS[k]}` : "\x1bO" + FONCTIONS[k];
	if (k === "Enter") return e.altKey ? "\x1b\r" : "\r";
	if (k === "Backspace") return (e.altKey ? "\x1b" : "") + (e.ctrlKey ? "\x08" : "\x7f");
	if (k === "Tab") return e.shiftKey ? "\x1b[Z" : "\t";
	if (k === "Escape") return "\x1b";
	if (k.length !== 1 || e.getModifierState("AltGraph")) return null;
	if (e.ctrlKey) {
		const c = k.toLowerCase(), code = c.charCodeAt(0), s = c >= "a" && c <= "z" ? code & 31 : c === " " || c === "@" ? 0 : "[\\]^_".includes(c) ? code & 31 : c === "/" ? 31 : -1;
		return s < 0 ? null : (e.altKey ? "\x1b" : "") + String.fromCharCode(s);
	}
	return e.altKey && !MAC ? "\x1b" + k : null;
}

export function terminal({ id = "", poser = null, neuf = false } = {}) {
	const toile = h("canvas"), x = toile.getContext("2d", { alpha: false });
	const saisie = h("textarea.terme-saisie", { autocomplete: "off", autocapitalize: "off", autocorrect: "off", spellcheck: "false", rows: 1, "aria-label": touches(t("Terminal. Écris ta commande, puis Entrée. F6 pour en sortir.")) });
	const lecteur = h("pre.terme-lecteur", { tabindex: "-1", "aria-label": t("Ce qui est écrit dans le terminal") });
	const vide = h(".terme-vide", { hidden: true }, h("p", null, t("Aucun terminal ouvert.")), h("button.touche.or", { type: "button", onclick: () => ouvrir() }, icone("plus"), t("Ouvrir un terminal")));
	const cadre = h(".terme-cadre", null, toile, saisie, lecteur, vide), rangs = h(".terme-onglets", { role: "tablist", "aria-label": t("Tes terminaux") }), pied = h(".terme-pied");
	const bouton = (dessin, texte, action) => h("button", { type: "button", "aria-label": texte, "data-bulle": texte, onclick: action }, typeof dessin === "string" && dessin.length < 3 ? dessin : icone(dessin));
	const agrandir = bouton("plein", t("Agrandir"), () => etendre());
	const racine = h("section.terme", { "aria-label": t("Terminal") }, h("header", null, rangs, h(".terme-outils", null, bouton("a-", t("Écrire plus petit"), () => grossir(-1)), bouton("A+", t("Écrire plus gros"), () => grossir(1)), agrandir)), cadre, pied);
	const marque = document.createComment("");
	let ici = null, l = 9, ht = 18, base = 13, dpr = 1, taille = +garde.lire("terme", "14") || 14, demande = 0, attente = 0, survol = null, note = 0, etroit = "", dernierSigne = "", tire = null;

	const police = (s) => `${s && s.penche ? "italic " : ""}${s && s.gras ? "700" : "400"} ${Math.round(taille * dpr)}px ${POLICE}`;
	function mesurer() {
		dpr = devicePixelRatio || 1;
		x.font = police();
		const m = x.measureText("MMMMMMMMMM");
		l = Math.max(4, Math.round(m.width / 10));
		ht = Math.max(8, Math.round(taille * dpr * 1.3));
		base = Math.round((ht + taille * dpr * .72) / 2);
	}
	function cadrer() {
		if (!cadre.isConnected || !cadre.clientWidth) return;
		mesurer();
		const s = getComputedStyle(cadre), lx = (cadre.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)) * dpr, hx = (cadre.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom)) * dpr;
		const large = borne(Math.floor(lx / l), 10, 500), haut = borne(Math.floor(hx / ht), 3, 300), signe = [large, haut, l, ht, dpr].join();
		if (signe !== etroit) {
			etroit = signe;
			toile.width = large * l;
			toile.height = haut * ht;
			toile.style.width = large * l / dpr + "px";
			toile.style.height = haut * ht / dpr + "px";
		}
		if (!ici) return;
		ici.emu.cadrer(large, haut);
		ici.emu.tout = true;
		rafraichir();
		const dit = large + "x" + haut;
		if (ici.cadre !== dit && !ici.fini) { ici.cadre = dit; api("cadre", { numero: ici.numero, large, haut }); }
	}

	const couleur = (c, defaut) => c === null ? defaut : typeof c === "number" ? PALETTE[c] : c;
	const ordre = (c) => c[0].i < c[1].i || (c[0].i === c[1].i && c[0].x <= c[1].x) ? c : [c[1], c[0]];
	function peindreRang(y) {
		const emu = ici.emu, i = emu.histoire.length - ici.haut + y, rang = emu.rang(i), py = y * ht;
		const [a, b] = ici.choix ? ordre(ici.choix) : [null, null], pris = (cx) => a && (i > a.i || (i === a.i && cx >= a.x)) && (i < b.i || (i === b.i && cx <= b.x));
		const curseur = emu.montre && !ici.haut && !ici.fini && y === emu.y, actif = document.activeElement === saisie;
		x.fillStyle = FOND;
		x.fillRect(0, py, toile.width, ht);
		for (let cx = 0; cx < emu.large; cx++) {
			const k = rang[cx], s = k ? k.s : null, bloque = curseur && cx === emu.x;
			if (!k && !bloque && !pris(cx)) continue;
			let encre = couleur(s ? s.gras && typeof s.encre === "number" && s.encre < 8 ? s.encre + 8 : s.encre : null, ENCRE), papier = couleur(s ? s.papier : null, FOND);
			if (s && s.inverse) [encre, papier] = [papier, encre];
			if (pris(cx)) papier = CHOIX;
			if (bloque && actif) [encre, papier] = [FOND, "#f4bd5b"];
			const c = k ? k.c : " ", grand = rang[cx + 1] && rang[cx + 1].c === "" ? 2 : 1;
			if (c === "") continue;
			if (papier !== FOND) { x.fillStyle = papier; x.fillRect(cx * l, py, l * grand, ht); }
			if (s && !s.cache && c !== " ") {
				x.fillStyle = encre;
				x.globalAlpha = s.pale ? .6 : 1;
				if (!tracer(x, c, cx * l, py, l, ht)) { x.font = police(s); x.fillText(c, cx * l, py + base); }
			}
			if (s && (s.trait || s.barre)) { x.fillStyle = encre; const e = Math.max(1, Math.round(dpr)); if (s.trait) x.fillRect(cx * l, py + ht - e * 2, l * grand, e); if (s.barre) x.fillRect(cx * l, py + Math.round(ht / 2), l * grand, e); }
			x.globalAlpha = 1;
			if (bloque && !actif) { x.strokeStyle = "#f4bd5b"; x.lineWidth = Math.max(1, Math.round(dpr)); x.strokeRect(cx * l + .5, py + .5, l * grand - 1, ht - 1); }
		}
	}
	function peindre(maintenant) {
		demande = 0;
		if (!ici || !toile.isConnected) return;
		const emu = ici.emu;
		if (emu.tient && (attente ||= maintenant) && maintenant - attente < 150) { rafraichir(); return; }
		attente = 0;
		const signe = [ici.numero, ici.haut, emu.x, emu.y, emu.montre, emu.histoire.length, document.activeElement === saisie].join();
		if (emu.tout || signe !== dernierSigne) for (let y = 0; y < emu.haut; y++) { if (emu.tout || ici.haut || emu.sales.has(y) || y === emu.y || y === survol) peindreRang(y); }
		else emu.sales.forEach((y) => y < emu.haut && peindreRang(y));
		survol = emu.y;
		dernierSigne = signe;
		emu.tout = false;
		emu.sales.clear();
		if (ici.haut) { const total = emu.total(), k = Math.max(20, toile.height * emu.haut / total); x.fillStyle = "#f4bd5b"; x.fillRect(toile.width - 4 * dpr, (toile.height - k) * (1 - ici.haut / emu.histoire.length), 4 * dpr, k); }
		saisie.style.left = toile.offsetLeft + emu.x * l / dpr + "px";
		saisie.style.top = toile.offsetTop + emu.y * ht / dpr + "px";
		clearTimeout(note);
		note = setTimeout(noter, 250);
	}
	function rafraichir() { if (!demande) demande = requestAnimationFrame(peindre); }
	function noter() {
		if (!ici) return;
		lecteur.textContent = Array.from({ length: ici.emu.haut }, (_, y) => ici.emu.lire(ici.emu.histoire.length + y).trimEnd()).join("\n").trimEnd();
		const noms = onglets.map((o) => nommer(o) + (o === ici)).join("|");
		if (rangs.dataset.noms !== noms) peindreOnglets();
	}

	function peindreOnglets() {
		rangs.dataset.noms = onglets.map((o) => nommer(o) + (o === ici)).join("|");
		vider(rangs, onglets.map((o, i) => h("span.terme-onglet", { "data-ici": o === ici || null, "data-defi": !!o.defi || null },
			h("button", { type: "button", role: "tab", "aria-selected": o === ici, title: lieuDe(o) || nommer(o), onclick: () => { choisir(o); viser(); } }, h("small", null, i + 1), h("span", null, nommer(o))),
			h("button.terme-clore", { type: "button", "aria-label": t("Fermer le terminal {0}", i + 1), onclick: () => { clore(o); viser(); } }, icone("croix")))),
		h("button.terme-neuf", { type: "button", "aria-label": t("Nouveau terminal"), "data-bulle": t("Nouveau terminal"), disabled: onglets.length >= limite || null, onclick: () => ouvrir() }, icone("plus")));
	}
	function choisir(o) {
		ici = moi.ici = o;
		vide.hidden = !!o;
		toile.hidden = !o;
		peindreOnglets();
		peindrePied();
		if (o) { o.emu.tout = true; cadrer(); }
	}
	async function ouvrir(sujet = "") {
		if (!cadre.clientWidth) await new Promise((f) => requestAnimationFrame(f));
		cadrer();
		const [large, haut] = etroit.split(","), r = await api("onglet", { large: large || 80, haut: haut || 24, ...(sujet ? { id: sujet } : {}) });
		if (!r.bien) { dire(r.message || t("Je n'arrive pas à ouvrir de terminal.")); return null; }
		const o = onglets.find((x) => x.numero === r.numero) || ajouter(r.numero, sujet);
		o.cadre = large + "x" + haut;
		choisir(o);
		suivre();
		viser();
		if (sujet) relire();
		return o;
	}
	const viser = () => { if (ici && matchMedia("(pointer: fine)").matches) saisie.focus({ preventScroll: true }); };
	const dire = (texte) => vider(pied, h("p", { role: "status" }, texte));

	function texteChoisi() {
		if (!ici || !ici.choix) return "";
		const [a, b] = ordre(ici.choix), lignes = [];
		for (let i = a.i; i <= b.i; i++) { const r = ici.emu.lire(i, i === a.i ? a.x : 0, i === b.i ? b.x + 1 : undefined); const colle = lignes.length && ici.emu.rang(i - 1).suite; colle ? lignes[lignes.length - 1] += r : lignes.push(r); }
		return lignes.map((r) => r.trimEnd()).join("\n");
	}
	function peindrePied() {
		const texte = texteChoisi(), drapeau = extraire(texte);
		if (drapeau) vider(pied, h("p.terme-drapeau", null, sortirDrapeau(`flag_des_fous{${drapeau}}`)), poser ? h("button.touche.fine", { type: "button", onclick: () => poser(drapeau) }, icone("serrure"), t("L'essayer sur la porte")) : null);
		else if (texte) vider(pied, h("button.touche.fine", { type: "button", onclick: () => copierChoix() }, icone("copier"), t("Copier")), h("p", null, touches(t("ou Ctrl+C"))));
		else vider(pied, h("p", null, touches(t("Sélectionne pour copier, Ctrl+V pour coller. Alt+N : nouveau terminal. Alt+1 à 8 : changer. F6 : sortir."))));
	}
	async function copierChoix() {
		try { await navigator.clipboard.writeText(texteChoisi()); oublier(); dire(t("Copié")); } catch { dire(t("Ton navigateur n'a pas voulu copier.")); }
		viser();
	}
	function oublier() { if (ici && ici.choix) { ici.choix = null; ici.emu.tout = true; peindrePied(); rafraichir(); } }
	function taper(texte) {
		if (!ici || !texte) return;
		if (ici.fini) { clore(ici); return; }
		oublier();
		if (ici.haut) { ici.haut = 0; ici.emu.tout = true; rafraichir(); }
		frapper(ici, texte);
	}
	function coller(texte) {
		if (!texte || !ici) return;
		texte = texte.replace(/\r?\n/g, "\r").replace(/\x1b\[20[01]~/g, "");
		taper(ici.emu.colle ? `\x1b[200~${texte}\x1b[201~` : texte);
	}
	function defiler(n) {
		if (!ici) return;
		const avant = ici.haut;
		ici.haut = borne(ici.haut + n, 0, ici.emu.histoire.length);
		if (ici.haut !== avant) { ici.emu.tout = true; rafraichir(); }
	}
	function grossir(n) {
		const i = TAILLES.findIndex((v) => v >= taille);
		taille = TAILLES[borne((i < 0 ? 3 : i) + n, 0, TAILLES.length - 1)];
		garde.ecrire("terme", taille);
		cadrer();
		viser();
	}
	function etendre(oui = !racine.classList.contains("grand")) {
		if (oui === racine.classList.contains("grand")) return;
		racine.classList.toggle("grand", oui);
		if (oui) { racine.before(marque); document.body.append(racine); } else { marque.replaceWith(racine); }
		const texte = oui ? t("Réduire") : t("Agrandir");
		agrandir.setAttribute("aria-label", texte);
		agrandir.dataset.bulle = texte;
		cadrer();
		viser();
	}

	saisie.addEventListener("keydown", (e) => {
		if (e.metaKey && e.key.toLowerCase() === "c" && ici?.choix) { e.preventDefault(); copierChoix(); return; }
		if (["F5", "F6", "F11", "F12"].includes(e.key) || e.metaKey || !ici) return;
		e.stopPropagation();
		if (e.isComposing || e.key === "Process") return;
		const k = e.key.toLowerCase();
		if (e.ctrlKey && !e.altKey && k === "c" && (e.shiftKey || ici.choix)) { e.preventDefault(); if (ici.choix) copierChoix(); return; }
		if (e.ctrlKey && !e.altKey && k === "v") return;
		if (e.shiftKey && !e.ctrlKey && (e.key === "PageUp" || e.key === "PageDown")) { e.preventDefault(); defiler((e.key === "PageUp" ? 1 : -1) * (ici.emu.haut - 1)); return; }
		const raccourci = e.altKey && e.ctrlKey === MAC;
		if (raccourci && (k === "n" || MAC && e.code === "KeyN")) { e.preventDefault(); ouvrir(); return; }
		const chiffre = /^Digit([1-8])$/.exec(e.code);
		if (raccourci && chiffre) { e.preventDefault(); if (onglets[chiffre[1] - 1]) choisir(onglets[chiffre[1] - 1]); return; }
		const suite = traduire(e, ici.emu);
		if (suite === null) return;
		e.preventDefault();
		taper(suite);
	});
	const saisir = () => { const texte = saisie.value; saisie.value = ""; taper(texte.replace(/\n/g, "\r")); };
	saisie.addEventListener("input", (e) => { if (!e.isComposing) saisir(); });
	saisie.addEventListener("compositionend", () => setTimeout(saisir));
	saisie.addEventListener("paste", (e) => { e.preventDefault(); e.stopPropagation(); coller(e.clipboardData.getData("text")); });
	["focus", "blur"].forEach((n) => saisie.addEventListener(n, () => { racine.classList.toggle("actif", n === "focus"); if (ici) { ici.emu.salir(ici.emu.y); rafraichir(); } }));

	const lieu = (e) => { const r = toile.getBoundingClientRect(), emu = ici.emu, y = borne(Math.floor((e.clientY - r.top) * dpr / ht), 0, emu.haut - 1); return { x: borne(Math.floor((e.clientX - r.left) * dpr / l), 0, emu.large - 1), y, i: emu.histoire.length - ici.haut + y }; };
	const pointer = (e, b, fin) => {
		const p = lieu(e), code = b + (e.shiftKey ? 4 : 0) + (e.altKey ? 8 : 0) + (e.ctrlKey ? 16 : 0);
		frapper(ici, ici.emu.sourisFine ? `\x1b[<${code};${p.x + 1};${p.y + 1}${fin ? "m" : "M"}` : `\x1b[M${String.fromCharCode(32 + (fin ? 3 : code), 33 + Math.min(p.x, 94), 33 + Math.min(p.y, 94))}`);
	};
	function mot(p) {
		const rang = ici.emu.rang(p.i), dedans = (i) => rang[i] && !/[\s"'`()<>|;,│]/.test(rang[i].c || "a");
		if (!dedans(p.x)) return [p, p];
		let a = p.x, b = p.x;
		while (dedans(a - 1)) a--;
		while (dedans(b + 1)) b++;
		return [{ i: p.i, x: a }, { i: p.i, x: b }];
	}
	let clics = 0, dernierClic = null;
	toile.addEventListener("mousedown", (e) => e.preventDefault());
	toile.addEventListener("pointerdown", (e) => {
		if (!ici) return;
		saisie.focus({ preventScroll: true });
		if (ici.emu.souris && !e.shiftKey) { tire = { app: e.button }; toile.setPointerCapture(e.pointerId); pointer(e, e.button); return; }
		if (e.button) return;
		const p = lieu(e);
		toile.setPointerCapture(e.pointerId);
		clics = dernierClic && e.timeStamp - dernierClic.t < 450 && dernierClic.i === p.i && Math.abs(dernierClic.x - p.x) < 2 ? clics % 3 + 1 : 1;
		dernierClic = { ...p, t: e.timeStamp };
		tire = { p, fixe: clics > 1 };
		ici.choix = clics === 2 ? mot(p) : clics === 3 ? [{ i: p.i, x: 0 }, { i: p.i, x: ici.emu.large - 1 }] : null;
		ici.emu.tout = true;
		peindrePied();
		rafraichir();
	});
	toile.addEventListener("pointermove", (e) => {
		if (!tire || !ici) return;
		if ("app" in tire) { if (ici.emu.souris >= 1002) { const p = lieu(e), signe = p.x + "," + p.y; if (signe !== tire.signe) { tire.signe = signe; pointer(e, tire.app + 32); } } return; }
		const p = lieu(e);
		if (tire.fixe || (p.i === tire.p.i && p.x === tire.p.x && !ici.choix)) return;
		ici.choix = [tire.p, p];
		ici.emu.tout = true;
		rafraichir();
	});
	const lacher = (e) => { if (tire && ici) "app" in tire ? pointer(e, tire.app, true) : peindrePied(); tire = null; };
	toile.addEventListener("pointerup", lacher);
	toile.addEventListener("pointercancel", lacher);
	toile.addEventListener("contextmenu", (e) => { if (ici && ici.emu.souris) e.preventDefault(); });
	const gros = crans(90), fin = crans(33);
	toile.addEventListener("wheel", (e) => {
		if (!ici || e.ctrlKey) return;
		const emu = ici.emu, monte = roulis(e) < 0;
		if (emu.souris && !e.shiftKey) for (let n = Math.abs(gros(e)); n > 0; n--) pointer(e, monte ? 64 : 65);
		else if (emu.autre) { const n = Math.abs(fin(e)); if (n) frapper(ici, ((emu.fleches ? "\x1bO" : "\x1b[") + (monte ? "A" : "B")).repeat(n)); }
		else { if (monte ? ici.haut >= emu.histoire.length : !ici.haut) return; defiler(-fin(e)); }
		e.preventDefault();
	}, { passive: false });

	const veille = new ResizeObserver(() => cadrer());
	veille.observe(cadre);
	const moi = { racine, ici: null, rafraichir, choisir, ouvrir, viser, etendre, taper: (texte) => { taper(texte); viser(); } };
	moi.fermer = () => { if (vue !== moi) return; vue = null; tour++; coupe && coupe.abort(); coupe = null; veille.disconnect(); clearTimeout(note); racine.remove(); marque.remove(); };
	vue && vue.fermer();
	vue = moi;
	(async () => {
		await retrouver();
		if (vue !== moi) return;
		if (neuf) for (const o of onglets.filter((o) => id && o.defi === id)) clore(o);
		const deja = onglets.find((o) => !o.fini && (id ? o.defi === id : !o.defi)) || (id ? null : onglets[0]);
		if (deja) { choisir(deja); suivre(); viser(); } else if (await ouvrir(id) === null) choisir(onglets[0] || null);
	})();
	document.fonts && document.fonts.ready.then(() => { if (vue === moi) cadrer(); });
	return moi;
}
