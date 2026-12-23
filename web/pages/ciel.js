import { h, t, borne, graine, vider, attendre, calme, icone, douceur } from "./outils.js";
import { etat, module, notion, notionsDe, installes, progres, constellations, etoiles, api, agir, ordonner } from "./donnees.js";
import { monde } from "./monde.js";
import { dechiffrer, lueurs, relief, filer, eclat, copier } from "./effets.js";
import { depeche } from "./panneaux.js";

const decalage = (k) => k ? { x: Math.cos(k * 2.399) * .1, y: Math.sin(k * 2.399) * .075, loin: 1.27 + (k % 3) * .02 } : { x: 0, y: 0, loin: 1.31 };

function disposition(liste, l, ht) {
	const n = liste.length, etroit = l < 620;
	const cols = etroit ? 2 : borne(Math.round(Math.sqrt(n * l / ht * .72)), Math.min(n, 3), 5), rangs = Math.ceil(n / cols);
	const pasX = l / cols, pasY = ht / rangs;
	return liste.map((x, i) => {
		const r = Math.floor(i / cols), dans = Math.min(cols, n - r * cols), c0 = i % cols, c = r % 2 ? dans - 1 - c0 : c0, g = graine(x.id);
		const marge = (cols - dans) / 2 * pasX;
		const jx = ((g & 255) / 255 - .5) * (etroit ? .12 : .34), jy = ((g >> 8 & 255) / 255 - .5) * .34 + (c % 2 ? .12 : -.12);
		return { x: borne(marge + (c + .5 + jx) * pasX, 80, l - 80), y: borne((r + .43 + jy) * pasY, 26, ht - 74) };
	});
}

export function ouvrir(scene, depart) {
	let [id, rang, choisie] = depart;
	let m = module(id);
	if (!m || !notionsDe(id).length) { setTimeout(() => { location.hash = "#/librairie/" + (m ? m.id : ""); }); return {}; }
	let groupes = constellations(id), g = 0, positions = [], astres = [], traits = [], page = null, ferme = false, ouverte = null, naissance = 0;
	const premiere = () => {
		const s = etat.suite.id && etat.suite.id.startsWith(id + "/") ? etat.suite.id : (notionsDe(id).find((n) => n.etat !== 2) || {}).id;
		return Math.max(0, groupes.findIndex((x) => x.notions.some((n) => n.id === s)));
	};
	g = rang ? borne(rang - 1, 0, groupes.length - 1) : premiere();

	const nom = h("h1"), somme = h("span.somme"), jauge = h("i"), liste = h("nav.groupes", { "aria-label": t("Constellations") }), rail = h("nav.rail", { "aria-label": t("Mes modules") });
	const dessin = h("svg.traits", { "aria-hidden": "true" }), voute = h(".voute", { role: "group" }, dessin), titreGroupe = h("h2.nom-constellation");
	const reste = h("a.touche", { href: "#/cartes/" + id }, icone("cartes"), t("Trier en cartes"));
	const suite = h("button.touche.or", { type: "button", onclick: () => allerSuite() });
	const racine = h(".ciel", { "--c": m.couleur || "var(--accent)" },
		h("header.ciel-tete", null, h("a.retour", { href: "#/parcours" }, icone("haut"), t("Mon parcours")), nom, h(".avancee", null, h("span.jauge", null, jauge), somme), rail),
		liste, h(".firmament", null, titreGroupe, voute),
		h("footer.ciel-pied", null, h("p", { "aria-hidden": "true" }, t("← → d'une étoile à l'autre   ↑ ↓ de constellation en constellation")), reste, suite));
	scene.append(racine);

	const allerSuite = () => {
		const n = notionsDe(id).find((x) => x.etat !== 2);
		if (!n) { location.hash = "#/librairie"; return; }
		const k = groupes.findIndex((x) => x.notions.some((y) => y.id === n.id));
		location.hash = `#/ciel/${id}/${k + 1}/${n.id.split("/")[1]}`;
	};

	function tete() {
		const p = progres(id);
		somme.textContent = etoiles(p);
		jauge.style.transform = `scaleX(${p.part})`;
		vider(suite, p.faits === p.total ? t("Ouvrir une nouvelle zone") : t("Étoile suivante"), icone("droite"));
		reste.hidden = p.faits === p.total;
		vider(rail, installes().length > 1 ? installes().map((x) => h("a", { href: "#/ciel/" + x.id, "--c": x.couleur || "var(--accent)", "aria-current": x.id === id ? "page" : null }, h("i"), x.nom)) : []);
		rail.classList.toggle("longue", installes().length > 5);
		const la = rail.querySelector("[aria-current]");
		if (la) rail.scrollLeft = la.offsetLeft + la.offsetWidth / 2 - rail.clientWidth / 2;
		vider(liste, groupes.map((x, k) => {
			const faits = x.notions.filter((n) => n.etat === 2).length;
			return h("a", { href: `#/ciel/${id}/${k + 1}`, "aria-current": k === g ? "true" : null, class: faits === x.notions.length ? "pleine" : null },
				h("span", null, x.nom), h("span.grains", { role: "img", "aria-label": t("{0} sur {1}", faits, x.notions.length) }, x.notions.map((n) => h("i", { class: "e" + n.etat }))));
		}));
	}

	function relier() {
		traits.forEach((tr, i) => {
			const a = positions[i], b = positions[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, r = 20;
			tr.setAttribute("d", `M${a.x + dx / d * r} ${a.y + dy / d * r}L${b.x - dx / d * r} ${b.y - dy / d * r}`);
			const l = Math.max(0, d - 2 * r);
			tr.style.setProperty("--l", l);
		});
	}

	function mesurer() {
		const l = voute.clientWidth, ht = voute.clientHeight;
		if (!l || !ht) return;
		dessin.setAttribute("viewBox", `0 0 ${l} ${ht}`);
		positions = disposition(groupes[g].notions, l, ht);
		astres.forEach((a, i) => { a.style.left = positions[i].x + "px"; a.style.top = positions[i].y + "px"; });
		relier();
	}

	function eclairer(jusque) {
		traits.forEach((tr, i) => { tr.classList.toggle("vise", i < jusque); tr.style.setProperty("--v", i); });
		astres.forEach((a, i) => a.classList.toggle("avant", i < jusque));
	}

	function etats() {
		const notions = groupes[g].notions;
		astres.forEach((a, i) => {
			const n = notions[i];
			a.dataset.etat = n.etat;
			a.classList.toggle("prochaine", n.id === etat.suite.id);
			vider(a.firstChild, icone(n.etat === 2 ? "etoile" : "creuse"));
			a.setAttribute("aria-label", `${n.titre}, ${n.etat === 2 ? t("allumée") : n.etat === 1 ? t("commencée") : t("éteinte")}`);
		});
		traits.forEach((tr, i) => tr.classList.toggle("lit", notions[i].etat === 2 && notions[i + 1].etat === 2));
		racine.classList.toggle("complete", notions.every((n) => n.etat === 2));
	}

	async function lever(delai) {
		const moi = ++naissance, vieux = [...voute.querySelectorAll(".astre")];
		if (vieux.length) {
			voute.classList.add("file");
			await attendre(240);
			if (moi !== naissance) return;
		}
		voute.classList.remove("file");
		const x = groupes[g];
		astres = x.notions.map((n, i) => h("button.astre", {
			type: "button", "--i": i, "--retard": delai + i * 55 + "ms", "--phase": (graine(n.id) % 4000) + "ms",
			onclick: () => { location.hash = `#/ciel/${id}/${g + 1}/${n.id.split("/")[1]}`; },
			onpointerenter: () => eclairer(i), onpointerleave: () => eclairer(-1), onfocus: () => eclairer(i), onblur: () => eclairer(-1)
		}, h("i.point"), h("span", null, n.titre)));
		traits = x.notions.slice(1).map((_, i) => h("path", { "--retard": delai + 260 + i * 70 + "ms" }));
		vider(dessin, traits);
		voute.replaceChildren(dessin, ...astres);
		voute.setAttribute("aria-label", x.nom);
		dechiffrer(titreGroupe, x.nom, delai);
		etats();
		mesurer();
		astres.forEach((a) => a.classList.add("nait"));
		traits.forEach((a) => a.classList.add("nait"));
	}

	async function refermer(rapide) {
		if (!page) return;
		const p = page;
		page = null;
		ouverte = null;
		p.classList.remove("ouverte");
		racine.classList.remove("lit-page");
		p.setAttribute("aria-hidden", "true");
		setTimeout(() => p.remove(), calme() || rapide ? 0 : 520);
	}

	async function lirePage(n, i) {
		const pos = positions[i] || { x: innerWidth / 2, y: innerHeight / 2 }, r = voute.getBoundingClientRect();
		if (page) await refermer(true);
		ouverte = n.id;
		const titre = h("h2"), corps = h(".page-corps"), conseil = h("p", null, t("Commence par celui-ci"));
		const voisins = groupes[g].notions, suivante = voisins[i + 1] || (groupes[g + 1] && groupes[g + 1].notions[0]);
		const vu = h("button.touche.vu", { type: "button" });
		const peindreVu = () => { const fait = notion(n.id).etat === 2; vu.classList.toggle("or", !fait); vu.classList.toggle("faite", fait); vider(vu, icone(fait ? "etoile" : "creuse"), fait ? t("Étoile allumée") : t("C'est compris, allumer l'étoile")); vu.setAttribute("aria-pressed", fait); };
		page = h("article.page", { "--x": r.left + pos.x + "px", "--y": r.top + pos.y + "px", role: "dialog", "aria-modal": "true", "aria-label": n.titre },
			h("header.page-tete", null, h("p", null, `${m.nom} · ${n.groupe}`), titre, h("button.rond.ferme", { type: "button", "aria-label": t("Revenir au ciel"), "data-touche": "Échap", onclick: () => revenir() }, icone("croix"))),
			corps,
			h("footer.page-pied", null, vu, suivante ? h("a.touche", { href: `#/ciel/${id}/${voisins[i + 1] ? g + 1 : g + 2}/${suivante.id.split("/")[1]}` }, t("Suivante"), icone("droite")) : null));
		peindreVu();
		vu.addEventListener("click", async () => {
			const allumer = notion(n.id).etat !== 2;
			vu.disabled = true;
			const rep = await agir("vue", { id: n.id, vue: allumer ? 1 : 0 });
			vu.disabled = false;
			if (!rep.bien) { depeche({ genre: "alerte", texte: rep.message || t("Je n'ai pas pu l'enregistrer.") }); return; }
			peindreVu();
			if (!allumer) return;
			eclat(vu);
			await attendre(420);
			if (ouverte !== n.id) return;
			revenir();
			await attendre(330);
			if (astres[i]) {
				filer({ x: innerWidth / 2, y: innerHeight - 90, l: 260, h: 20 }, astres[i].firstChild, m.couleur);
				await attendre(560);
				astres[i]?.classList.add("allume");
				if (astres[i]) eclat(astres[i].firstChild, null, 22);
				setTimeout(() => astres[i]?.classList.remove("allume"), 1200);
			}
			if (progres(id).faits === progres(id).total) fete();
		});
		document.body.append(page);
		racine.classList.add("lit-page");
		void page.offsetWidth;
		page.classList.add("ouverte");
		page.querySelector(".ferme").focus({ preventScroll: true });
		dechiffrer(titre, n.titre, 260);
		const p = await api("notion?id=" + encodeURIComponent(n.id));
		if (!p.bien || ouverte !== n.id) return;
		const parRubrique = new Map(), choisis = ordonner(p.liens);
		choisis.forEach((l) => { if (!parRubrique.has(l.rubrique)) parRubrique.set(l.rubrique, []); parRubrique.get(l.rubrique).push(l); });
		const noter = (l) => (e) => {
			api("lien", { id: n.id, numero: l.numero });
			if (!etat.reglages.ouverture || e.type === "auxclick") return;
			e.preventDefault();
			navigator.clipboard?.writeText(l.adresse).then(() => depeche({ genre: "bien", texte: t("Adresse copiée.") }), () => open(l.adresse, "_blank", "noopener"));
		};
		const lien = (l, classe, k) => {
			const coupe = l.titre.indexOf(", "), site = coupe > 0 ? l.titre.slice(0, coupe) : new URL(l.adresse).hostname, quoi = coupe > 0 ? l.titre.slice(coupe + 2) : l.titre;
			return h("div." + classe, { "--i": k }, h("a", { href: l.adresse, target: "_blank", rel: "noopener noreferrer", onclick: noter(l), onauxclick: noter(l) }, h("small", null, site), h("strong", null, quoi), h("span.detail", null, h("b", { lang: l.langue }, l.langue === "fr" ? "FR" : "EN"), l.licence)),
				copier(h("button.copie-lien", { type: "button", "aria-label": t("Copier l'adresse"), "data-bulle": t("Copier l'adresse") }, icone("copier")), l.adresse));
		};
		let k = 0;
		vider(corps,
			h("section.depart", null, conseil, relief(lien(choisis[0], "premier", 0), 8)),
			h(".parchemin", null, h("i.baton", { "aria-hidden": "true" }), h(".feuille", null, [...parRubrique].map(([rubrique, liens]) => h("section", null, h("h3", null, rubrique, h("small", null, liens.length)), h(".liens", null, liens.map((l) => lien(l, "lien.lueur", k++))))))));
		lueurs(corps);
	}

	const revenir = () => { location.hash = `#/ciel/${id}/${g + 1}`; };

	async function fete() {
		racine.classList.add("fete");
		for (let k = 0; k < 7; k++) { eclat({ x: innerWidth * (.3 + Math.random() * .6), y: innerHeight * (.25 + Math.random() * .4) }, k % 2 ? m.couleur : null, 34); await attendre(170); }
		depeche({ genre: "bien", texte: t("Toutes les étoiles de « {0} » brillent. Bravo.", m.nom), action: [t("Voir la planète"), () => { location.hash = "#/"; }] });
		setTimeout(() => racine.classList.remove("fete"), 3000);
	}

	function appliquer(args, premier) {
		const [, r, tete_] = args;
		const voulu = r ? borne(r - 1, 0, groupes.length - 1) : premier ? g : premiere();
		const change = voulu !== g;
		g = voulu;
		if (change && !premier) {
			const d = decalage(g);
			monde.survoler(id, d.x, d.y, d.loin, 1.15);
			lever(260);
			tete();
		}
		const i = tete_ ? groupes[g].notions.findIndex((n) => n.id === `${id}/${tete_}`) : -1;
		if (i >= 0) {
			const n = groupes[g].notions[i];
			if (ouverte !== n.id) setTimeout(() => { if (!ferme) lirePage(n, i); }, calme() ? 0 : premier ? 1500 : change ? 700 : 0);
		} else if (page) {
			const avant = astres.findIndex((_, k) => groupes[g].notions[k].id === ouverte);
			refermer();
			if (astres[avant]) astres[avant].focus({ preventScroll: true });
		}
	}

	tete();
	monde.dormir(false);
	const sol = monde.auSol(), d = decalage(g);
	if (sol) monde.survoler(id, d.x, d.y, d.loin, 1.2);
	else {
		if (!monde.plongeVers(id)) monde.plonger(id);
		monde.arrive(() => { if (!ferme && g) monde.survoler(id, d.x, d.y, d.loin, .8); });
	}
	const attente = sol ? 200 : 1000 * douceur();
	dechiffrer(nom, m.nom, sol ? 0 : 500);
	racine.classList.add("arrive");
	setTimeout(() => { if (!ferme) lever(0); }, calme() ? 0 : attente);
	const oeil = new ResizeObserver(mesurer);
	oeil.observe(voute);
	appliquer(depart, true);

	return {
		args(args) {
			if (args[0] !== id) return false;
			appliquer(args);
			return true;
		},
		maj() {
			m = module(id);
			if (!m || !notionsDe(id).length) { location.hash = "#/librairie"; return; }
			groupes = constellations(id);
			g = Math.min(g, groupes.length - 1);
			tete();
			if (astres.length === groupes[g].notions.length) etats();
			else if (astres.length) lever(0);
		},
		fermer() { ferme = true; oeil.disconnect(); refermer(); },
		touche(e) {
			if (page) {
				if (e.key === "Escape") { revenir(); return true; }
				if (e.key === "Enter" && e.target === document.body) { page.querySelector(".vu").click(); return true; }
				return false;
			}
			const ici = astres.indexOf(document.activeElement), sens = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
			if (sens) {
				const vers = ici < 0 ? (sens > 0 ? 0 : astres.length - 1) : ici + sens;
				if (astres[vers]) astres[vers].focus();
				else if (groupes[g + sens]) location.hash = `#/ciel/${id}/${g + sens + 1}`;
				return true;
			}
			const haut = { ArrowDown: 1, ArrowUp: -1 }[e.key];
			if (haut) { if (groupes[g + haut]) location.hash = `#/ciel/${id}/${g + haut + 1}`; return true; }
			return false;
		}
	};
}
