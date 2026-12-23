import { h, t, icone, vider, boucle, calme, doux, melange, borne, attendre, PIECES } from "./outils.js";
import { etat, defi, notion, adresseNotion, api, relire } from "./donnees.js";
import { monde } from "./monde.js";
import { scribe, secouer, eclat, copier, maintenir, rouleaux } from "./effets.js";
import { depeche } from "./panneaux.js";
import { pieceDe, suivantDe, adresseDefi } from "./defis.js";

const CASES = 14, PAS = 4;

function mur(toile, gravures) {
	const x = toile.getContext("2d");
	const fond = document.createElement("canvas"), pierre = fond.getContext("2d");
	const lampe = { x: .5, y: .35, vx: .5, vy: .35 };
	let l = 0, ht = 0;
	const batir = () => {
		l = toile.width = fond.width = Math.ceil(innerWidth / PAS);
		ht = toile.height = fond.height = Math.ceil(innerHeight / PAS);
		const image = pierre.createImageData(l, ht), d = image.data, bl = 30, bh = 15;
		for (let j = 0; j < ht; j++) for (let i = 0; i < l; i++) {
			const r = Math.floor(j / bh), u = i + (r % 2) * bl / 2, c = Math.floor(u / bl), a = u - c * bl, b = j - r * bh, s = melange(c * 7919 + r * 104729);
			const grain = (melange(i * 374761 + j * 668265) & 255) / 255, creux = a < 1 || b < 1, haut = b < 2 || a < 2, bas = b > bh - 2 || a > bl - 2;
			const v = creux ? 18 : 62 + (s & 31) + grain * 15 + (haut ? 26 : 0) - (bas ? 24 : 0) - (grain > .965 ? 30 : 0), k = (j * l + i) * 4;
			d[k] = v * 1.02; d[k + 1] = v * .88; d[k + 2] = v * .98; d[k + 3] = 255;
		}
		pierre.putImageData(image, 0, 0);
		pierre.textAlign = "center";
		gravures.forEach((g, i) => {
			const s = melange(i * 977 + 5), gx = l * (.16 + (i % 3) * .34) + (s % 14) - 7, gy = ht * (.2 + Math.floor(i / 3) * .3 % .7) + (s >> 8) % 14;
			pierre.font = '700 9px "Cascadia Mono",Consolas,monospace';
			pierre.fillStyle = "rgba(0,0,0,.75)"; pierre.fillText(g, gx, gy);
			pierre.fillStyle = "rgba(255,214,150,.6)"; pierre.fillText(g, gx + 1, gy + 1);
		});
	};
	const bouger = (e) => { lampe.x = e.clientX / innerWidth; lampe.y = e.clientY / innerHeight; };
	const peindre = (dt, temps) => {
		if (!toile.isConnected) return false;
		const s = 1 - Math.exp(-dt * 11), vacille = calme() ? 1 : 1 + Math.sin(temps * 11) * .018 + Math.sin(temps * 23.7) * .014 + (melange(Math.floor(temps * 12)) % 100) / 2600;
		lampe.vx += (lampe.x - lampe.vx) * s; lampe.vy += (lampe.y - lampe.vy) * s;
		const px = lampe.vx * l, py = lampe.vy * ht, r = Math.min(l, ht) * .62 * vacille;
		x.globalCompositeOperation = "source-over";
		x.drawImage(fond, 0, 0);
		x.globalCompositeOperation = "multiply";
		const g = x.createRadialGradient(px, py, 0, px, py, r);
		[[0, "#ffe2ac"], [.18, "#ffcf8a"], [.181, "#e9ac66"], [.36, "#d18f4c"], [.361, "#9c6238"], [.56, "#774628"], [.561, "#46291f"], [.78, "#2c1a19"], [.781, "#17101a"], [1, "#0b0810"]].forEach(([p, c]) => g.addColorStop(p, c));
		x.fillStyle = g;
		x.fillRect(0, 0, l, ht);
		return true;
	};
	batir();
	addEventListener("resize", batir);
	addEventListener("pointermove", bouger, { passive: true });
	const arret = boucle(peindre);
	return () => { arret(); removeEventListener("resize", batir); removeEventListener("pointermove", bouger); };
}

export function ouvrir(scene, [mod, nom]) {
	const id = `${mod}/defi-${nom}`;
	let d = defi(id);
	if (!d || !d.ouvert) { setTimeout(() => { location.hash = "#/defis"; }); return {}; }
	monde.dormir(true);
	const toile = h("canvas.mur", { "aria-hidden": "true" });
	const consigne = h("p.scribe.consigne"), cote = h(".etabli"), porte = h(".porte");
	const aides = d.notions.map((n) => notion(n)).filter(Boolean);
	const racine = h(".crypte", null, toile,
		h("header", null, h("a.retour", { href: "#/defis" }, icone("gauche"), t("Sortir")), h("h1", null, d.titre), h("p", null, icone(PIECES[d.piece - 1]), etat.pieces[d.piece - 1])),
		h("section.tablette", null, consigne, aides.length ? h("details.coup-de-pouce", null, h("summary", null, t("Un coup de pouce ?")), h("p", null, t("Tout ce qu'il faut savoir est dans ces notions :")), h("ul", null, aides.map((n) => h("li", null, h("a", { href: adresseNotion(n) }, n.titre))))) : null),
		cote, porte);
	scene.append(racine);
	const eteindre = mur(toile, [...aides.map((n) => n.titre.toUpperCase()), "LA PORTE N'AIME PAS LES DEVINETTES", "LIS TOUT", "CHERCHE CE QUI CLOCHE"].map((g) => t(g)).slice(0, 6));
	scribe(consigne, d.consigne, { vite: 1.3, fautes: 1 });

	const champ = h("input.drapeau-saisie", { type: "text", maxlength: 60, autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-label": t("Le drapeau, {0} signes entre les accolades", CASES) });
	const cases = h(".cases", { "aria-hidden": "true" }, Array.from({ length: CASES }, () => h("b")));
	const verdict = h("p.verdict", { role: "status" });
	const pousser = h("button.touche.or", { type: "button", onclick: () => essayer() }, t("Pousser la porte"));
	const nettoyer = () => {
		const q = /flag_des_fous\{([^}]*)\}?/.exec(champ.value);
		champ.value = (q ? q[1] : champ.value).replace(/\s/g, "").slice(0, CASES);
		[...cases.children].forEach((c, i) => { const s = champ.value[i] || ""; if (c.textContent !== s) { c.textContent = s; c.classList.toggle("pleine", !!s); } });
		cases.dataset.ici = Math.min(champ.value.length, CASES - 1);
		[...cases.children].forEach((c, i) => c.classList.toggle("ici", document.activeElement === champ && i === Math.min(champ.value.length, CASES - 1)));
	};
	["input", "focus", "blur"].forEach((n) => champ.addEventListener(n, nettoyer));
	champ.addEventListener("keydown", (e) => { if (e.key === "Enter") essayer(); });
	porte.append(h("i.battant.a-gauche"), h("i.battant.a-droite"), h("label.drapeau", null, h("span", null, "flag_des_fous{"), h(".champ", null, champ, cases), h("span", null, "}")), pousser, verdict);

	async function essayer() {
		if (!champ.value) { champ.focus(); verdict.textContent = t("Écris d'abord ce que tu as trouvé."); return; }
		const r = await api("drapeau", { id, reponse: `flag_des_fous{${champ.value}}` });
		if (r.bon) { gagner(); return; }
		secouer(porte);
		verdict.textContent = r.bien ? t("La porte ne bouge pas. Ce n'est pas le bon drapeau.") : t("La porte n'a pas entendu. Essaie encore.");
		champ.select();
	}

	let gagne = false;
	async function gagner() {
		if (gagne) return;
		gagne = true;
		await relire();
		d = defi(id);
		const p = pieceDe(d), s = suivantDe(d), total = etat.defis.filter((x) => x.etat === 2).length;
		racine.classList.add("ouverte");
		if (!doux()) for (let k = 0; k < 4; k++) { eclat({ x: innerWidth / 2 + (k - 1.5) * 130, y: innerHeight * .5 }, null, 40); await attendre(110); }
		await attendre(700);
		if (!racine.isConnected) return;
		const compteur = rouleaux(total, { delai: 200, large: 2 });
		const but = h(".victoire", { role: "dialog", "aria-label": t("Défi réussi") }, h("p", null, t("La porte s'ouvre")), h("strong", null, compteur, h("span", null, "/" + etat.defis.length)),
			h("p.piece-gagnee", null, icone(PIECES[d.piece - 1]), p.faits === p.total ? t("{0} : entièrement réparé", p.nom) : t("{0} : {1} sur {2}", p.nom, p.faits, p.total)),
			h(".rangee", null, h("a.touche", { href: "#/defis" }, t("Voir la machine")), s ? h("a.touche.or", { href: adresseDefi(s) }, t("Suivant : {0}", s.titre), icone("droite")) : null));
		racine.append(but);
		but.querySelector(".touche.or, .touche").focus({ preventScroll: true });
	}

	async function preparer(neuf) {
		const r = await api("defi", { id, ...(neuf ? { neuf: 1 } : {}) });
		if (!racine.isConnected) return;
		if (!r.bien) { vider(cote, h("p.verdict", null, r.message || t("Je n'arrive pas à préparer ce défi."))); return; }
		if (neuf) depeche({ genre: "info", texte: t("Les fichiers du défi sont comme au premier jour.") });
		const refaire = () => maintenir(h("button.touche.fine", { type: "button" }, h("i.niveau"), h("span", null, t("Maintiens pour tout remettre à neuf"))), () => preparer(true));
		if (d.interne) { console_(r.dossier, refaire()); return; }
		vider(cote, h(".vrai-terminal", null, h("h2", null, t("Celui-ci se passe dans ton vrai terminal")), h("p", null, t("Les fichiers sont prêts. Colle cette ligne, travaille, puis rapporte le drapeau ici.")),
			copier(h("button.commande", { type: "button", "aria-label": t("Copier la commande") }, h("code", null, `cd "${r.dossier}" && ls`), icone("copier")), `cd "${r.dossier}" && ls`), refaire()));
	}

	function console_(dossier, refaire) {
		const sortie = h(".sortie", { role: "log" }), entree = h("input", { type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-label": t("Ta commande") }), invite = h("span.invite");
		const passe = [];
		let ici = "", rang = 0, occupe = false;
		const signe = () => { invite.textContent = `~/${nom}${ici ? "/" + ici : ""} $`; };
		const dire = (texte, classe) => { sortie.append(h("p", { class: classe }, texte)); sortie.scrollTop = sortie.scrollHeight; };
		signe();
		dire(t("Un petit terminal, rien que pour ce défi. Commence par « ls » pour voir ce qu'il y a ici, ou « aide »."), "doux");
		vider(cote, h(".ecran", { onclick: () => { if (!getSelection().toString()) entree.focus(); } }, sortie, h("label.ligne", null, invite, entree)), refaire);
		if (matchMedia("(pointer: fine)").matches && !/^(INPUT|A|BUTTON)$/.test(document.activeElement.tagName)) entree.focus({ preventScroll: true });
		entree.addEventListener("keydown", async (e) => {
			if (e.key === "ArrowUp" || e.key === "ArrowDown") {
				e.preventDefault();
				rang = borne(rang + (e.key === "ArrowUp" ? -1 : 1), 0, passe.length);
				entree.value = passe[rang] || "";
				return;
			}
			if (e.key === "Tab" && entree.value && !e.shiftKey) {
				e.preventDefault();
				const r = await api("console", { id, ici, ligne: entree.value, completer: 1 });
				if (r.bien) entree.value = r.ligne;
				return;
			}
			if (e.key !== "Enter" || occupe) return;
			const ligne = entree.value.trim();
			entree.value = "";
			dire(`${invite.textContent} ${ligne}`, "tapee");
			if (!ligne) return;
			passe.push(ligne);
			rang = passe.length;
			if (ligne === "clear") { sortie.replaceChildren(); return; }
			occupe = true;
			const r = await api("console", { id, ici, ligne });
			occupe = false;
			if (!r.bien) { dire(t("Le terminal ne répond pas."), "rouge"); return; }
			ici = r.ici;
			signe();
			for (const x of r.lignes) { dire(x); if (r.lignes.length < 24) await attendre(18); }
			const trouve = /flag_des_fous\{([^}]+)\}/.exec(r.lignes.join("\n"));
			if (trouve && !gagne) dire(t("Ça, ça ressemble à un drapeau. Copie-le dans la porte."), "or");
			if (r.bon) gagner(); else if (r.sortir) location.hash = "#/defis";
		});
		if (innerWidth > 820) entree.focus({ preventScroll: true });
	}

	nettoyer();
	preparer(false);
	return {
		fermer() { eteindre(); monde.dormir(false); },
		maj() { const neuf = defi(id); if (neuf && neuf.etat === 2 && d.etat !== 2) gagner(); d = neuf || d; }
	};
}
