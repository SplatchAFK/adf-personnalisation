import { h, t, icone, vider, garde, borne, tirer, calme } from "./outils.js";
import { etat, agir, module, notion, adresseNotion, installe, notionsDe } from "./donnees.js";
import { envoler, eclat, copier } from "./effets.js";
import { reglages } from "./reglages.js";

const voile = document.getElementById("voile");
const pile = document.getElementById("depeches");
const coin = document.getElementById("coin");
let ici = null, rappel = null, calmes = false, vues = null, retour = null;
const attente = [];
const occupe = () => calmes || document.body.classList.contains("guide-ouvert");

export const ouvert = () => !!ici;

export function fermer() {
	if (coin.classList.contains("eclos")) { coin.querySelector(".plus").click(); if (!ici) return true; }
	if (!ici) return false;
	const p = ici;
	ici = null;
	rappel = null;
	p.classList.remove("ouvert");
	voile.classList.remove("ouvert");
	setTimeout(() => { if (!ici) vider(voile); }, calme() ? 0 : 240);
	if (history.state && history.state.panneau) history.replaceState(null, "");
	if (retour && retour.isConnected) retour.focus({ preventScroll: true });
	return true;
}

export const quitter = () => { ici && history.state && history.state.panneau ? history.back() : fermer(); };
addEventListener("popstate", (e) => { if (ici && !(e.state && e.state.panneau)) fermer(); });

export function ouvrirPanneau(nom, titre, contenu, refaire) {
	if (ici && ici.dataset.nom === nom) { fermer(); return null; }
	retour = document.activeElement;
	const p = h("section.panneau", { "data-nom": nom, role: "dialog", "aria-modal": "true", "aria-label": titre }, h("header", null, h("h2", null, titre), h("button.rond", { type: "button", "aria-label": t("Fermer"), "data-touche": "Échap", onclick: quitter }, icone("croix"))), contenu);
	vider(voile, p);
	if (!ici && !(history.state && history.state.panneau)) history.pushState({ panneau: 1 }, "");
	ici = p;
	rappel = refaire || null;
	void p.offsetWidth;
	p.classList.add("ouvert");
	voile.classList.add("ouvert");
	p.addEventListener("keydown", (e) => {
		if (e.key !== "Tab") return;
		const l = [...p.querySelectorAll("a[href],button:not(:disabled),input,summary,[tabindex='0']")].filter((x) => x.offsetParent);
		const a = l[0], z = l[l.length - 1];
		if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
	});
	(p.querySelector("[autofocus]") || p.querySelector("button")).focus({ preventScroll: true });
	return p;
}
voile.addEventListener("pointerdown", (e) => { if (e.target === voile) quitter(); });

const DESSINS = { bien: "etoile", alerte: "croix", info: "lettre" };

export function depeche({ genre = "info", texte, action, cle }) {
	if (occupe() && genre !== "alerte") { attente.push({ genre, texte, action, cle }); return; }
	const partir = (sens = 1) => {
		if (!d.isConnected || d.classList.contains("part")) return;
		clearTimeout(minuteur);
		d.style.setProperty("--sens", sens);
		d.classList.add("part");
		setTimeout(() => { d.remove(); ranger(); }, calme() ? 0 : 260);
	};
	const d = h("div", { class: "depeche " + genre }, h("i.dessin", null, icone(DESSINS[genre] || "lettre")), h("p", null, texte),
		action && !document.body.classList.contains("guide-ouvert") ? h("button.touche.fine", { type: "button", onclick: () => { partir(); action[1](); } }, action[0]) : null,
		h("button.rond", { type: "button", "aria-label": t("Ranger"), onclick: () => { if (cle) agir("avis", { cle, action: "lu" }); partir(); } }, icone("croix")));
	let minuteur = setTimeout(partir, 7000);
	d.addEventListener("pointerenter", () => clearTimeout(minuteur));
	d.addEventListener("pointerleave", () => { clearTimeout(minuteur); minuteur = setTimeout(partir, 3500); });
	tirer(d, {
		bouge: (x) => { d.style.transform = `translateX(${x}px) rotate(${x * .02}deg)`; },
		fin: (x) => { if (Math.abs(x) > 90) { d.style.transform = ""; partir(Math.sign(x)); } else d.style.transform = ""; }
	});
	pile.prepend(d);
	ranger();
}

function ranger() {
	const l = [...pile.children].filter((x) => !x.classList.contains("part"));
	l.forEach((d, i) => { d.style.setProperty("--rang", i); d.toggleAttribute("inert", i > 2); });
	l.slice(5).forEach((d) => d.remove());
}

export const liberer = () => { if (!occupe()) attente.splice(0).slice(-3).forEach((d) => depeche(d)); };

export function concentrer(oui) {
	calmes = oui;
	document.body.classList.toggle("concentre", oui);
	liberer();
}

const LIEUX = { librairie: "#/librairie", modules: "#/librairie", parcours: "#/parcours", defis: "#/ctf", jour: "#/defis", projets: "#/testeur", stats: "#/stats", tuteur: "#/tuteur", competences: "#/competences", profil: "#/profil", trophees: "#/trophees", epreuves: "#/epreuves", charte: "#/charte", terminal: "#/home" };
function destination(a) {
	if (a.aller === "nouveautes") return () => lettre();
	if (a.aller === "reglages") return () => { fermer(); reglages("demarrage"); };
	const neuf = a.cle.match(/^neuf-(.+)-[\d.]+$/);
	if (neuf) return () => { fermer(); location.hash = "#/librairie/" + neuf[1]; };
	const m = a.aller.startsWith("module:") ? a.aller.slice(7) : "";
	const vers = m ? (notionsDe(m).length ? "#/ciel/" + m : "#/librairie/" + m) : LIEUX[a.aller];
	return vers ? () => { fermer(); location.hash = vers; } : null;
}

export function maj() {
	const l = etat.avis.filter((a) => !a.lu);
	if (vues) l.filter((a) => !vues.has(a.cle)).slice(0, 3).forEach((a) => { const va = destination(a); depeche({ genre: a.genre, texte: a.texte, cle: a.cle, action: va ? [t("Y aller"), () => { agir("avis", { cle: a.cle, action: "lu" }); va(); }] : null }); });
	vues = new Set(etat.avis.map((a) => a.cle));
	garde.ecrire("dites", [...vues].join(" "));
	if (rappel) rappel();
}

export function depeches() {
	const liste = h("ul.avis"), tout = h("button.touche.fine", { type: "button", onclick: () => ranger_tout() }, t("Tout ranger"));
	const age = (j) => j < 1 ? t("aujourd'hui") : j < 2 ? t("hier") : t("il y a {0} jours", j);
	const peindre = () => {
		tout.disabled = !etat.avis.length;
		vider(liste, etat.avis.length ? etat.avis.map((a) => {
			const va = destination(a);
			return h("li", { "data-cle": a.cle, class: a.genre + (a.lu ? " lu" : "") }, h("i.dessin", null, icone(DESSINS[a.genre])), h("div", null, h("p", null, a.texte), h("small", null, age(a.jours))),
				va ? h("button.touche.fine", { type: "button", onclick: () => { agir("avis", { cle: a.cle, action: "lu" }); va(); } }, t("Y aller")) : null,
				h("button.rond", { type: "button", "aria-label": t("Ranger"), onclick: (e) => envoler(e.currentTarget.closest("li"), () => agir("avis", { cle: a.cle, action: "enlever" })) }, icone("croix")));
		}) : h("li.rien", null, icone("lettre"), h("p", null, t("Aucune notification."))));
	};
	const ranger_tout = () => {
		const l = [...liste.children];
		l.slice(0, 8).forEach((e, i) => setTimeout(() => envoler(e, () => { e.classList.add("vide"); }), calme() ? 0 : i * 70));
		setTimeout(() => agir("avis", { cle: "", action: "enlever" }), calme() ? 0 : Math.min(l.length, 8) * 70 + 80);
	};
	peindre();
	ouvrirPanneau("depeches", t("Notifications"), [liste, h("footer", null, h("button.touche.fine", { type: "button", onclick: () => lettre() }, icone("lettre"), t("Relire la lettre des nouveautés")), tout)], peindre);
}

export function lettre() {
	fermer();
	const lignes = etat.nouveautes.split("\n").filter(Boolean), points = lignes.filter((l) => l.startsWith("• ")).map((l) => l.slice(2));
	const enveloppe = h("button.enveloppe", { type: "button", "aria-label": t("Briser le sceau et ouvrir la lettre") }, h("i.rabat"), h("i.sceau", null, icone("etoile")));
	const papier = h(".papier", { inert: true }, h("p.date", null, t("Version {0}", etat.version)), h("h3", null, t("Des nouvelles de l'outil")), h("ul", null, points.map((p, i) => h("li", { "--i": i }, p))), h("p.signature", null, "Splatch"));
	const boite = h(".lettre", null, enveloppe, papier);
	enveloppe.addEventListener("click", () => {
		if (boite.classList.contains("ouverte")) return;
		eclat(enveloppe.querySelector(".sceau"), "#c9303a", 34);
		boite.classList.add("ouverte");
		papier.removeAttribute("inert");
		enveloppe.setAttribute("tabindex", "-1");
		garde.ecrire("lettre", etat.version);
		peindreCoin();
	});
	ouvrirPanneau("lettre", t("Une lettre pour toi"), boite);
}

export function aide() {
	const l = [["1 2 3 4 5 6", t("changer d'écran")], ["← → ↑ ↓", t("se déplacer dans l'écran")], [t("Entrée"), t("ouvrir, valider")], [t("Échap"), t("revenir en arrière")], ["/", t("rechercher partout")], ["N", t("les notifications")], ["R", t("les réglages")], ["T", t("ouvrir ton Home, ou lancer un test")], [t("Lettres"), t("dans la librairie, chercher un livre")], ["C", t("garder le livre ouvert en favori")], ["?", t("cette aide")]];
	ouvrirPanneau("aide", t("Tout au clavier"), h("dl.raccourcis", null, l.map(([a, b]) => h("div", null, h("dt", null, a.split(" ").map((k) => h("kbd", null, k))), h("dd", null, b)))));
}

const nu = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function recherche() {
	const champ = h("input", { type: "search", placeholder: t("Une notion, un module, un projet…"), autofocus: true, autocomplete: "off", spellcheck: "false", "aria-label": t("Rechercher") });
	const liste = h("ul.trouvailles", { role: "listbox" });
	let choix = 0, resultats = [];
	const surligner = (texte, q) => {
		const i = nu(texte).indexOf(q);
		return i < 0 || !q || nu(texte).length !== texte.length ? texte : [texte.slice(0, i), h("mark", null, texte.slice(i, i + q.length)), texte.slice(i + q.length)];
	};
	const chercher = () => {
		const q = nu(champ.value.trim());
		const tout = [
			...etat.notions.map((n) => ({ dessin: n.etat === 2 ? "etoile" : "creuse", titre: n.titre, sous: `${module(n.module)?.nom} · ${n.groupe}`, vers: () => adresseNotion(n), rang: 1 })),
			...etat.modules.filter((m) => m.genre !== "interface").map((m) => ({ dessin: m.genre === "projet" ? "serrure" : "livres", titre: m.nom, sous: `${m.genre === "projet" ? t("Projet") + " · " : ""}${m.domaine} · ${m.etat === "bientot" ? t("en préparation") : m.etat === "pret" ? t("prêt à installer") : t("installé")}`, vers: () => m.genre === "projet" && installe(m) ? "#/projet/" + m.court : "#/librairie/" + m.id, rang: m.etat === "bientot" ? 2 : 0 })),
			...etat.defis.map((d) => ({ dessin: "drapeau", titre: d.titre, sous: `${t("Défi")} · ${module(d.module)?.nom}`, vers: () => `#/defi/${d.module}/${d.nom}`, rang: 1 }))
		];
		resultats = q ? tout.map((r) => ({ ...r, note: nu(r.titre).startsWith(q) ? 0 : nu(r.titre).includes(" " + q) ? 1 : nu(r.titre).includes(q) ? 2 : nu(r.sous).includes(q) ? 4 : 9 })).filter((r) => r.note < 9).sort((a, b) => a.note - b.note || a.rang - b.rang).slice(0, 40) : tout.filter((r) => r.rang === 0).slice(0, 8);
		choix = 0;
		peindre(q);
	};
	const peindre = (q) => vider(liste, resultats.length ? resultats.map((r, i) => h("li", { role: "option", "aria-selected": i === choix, onclick: () => aller(r), onpointermove: () => { if (choix !== i) { choix = i; marquer(); } } }, icone(r.dessin), h("div", null, h("strong", null, surligner(r.titre, q)), h("small", null, r.sous)))) : h("li.rien", null, icone("loupe"), h("p", null, t("Rien trouvé. Essaie un mot plus court."))));
	const marquer = () => { [...liste.children].forEach((l, i) => l.setAttribute("aria-selected", i === choix)); liste.children[choix]?.scrollIntoView({ block: "nearest" }); };
	const aller = (r) => { retour = null; fermer(); location.hash = r.vers(); };
	champ.addEventListener("input", chercher);
	champ.addEventListener("keydown", (e) => {
		const sens = { ArrowDown: 1, ArrowUp: -1 }[e.key];
		if (sens) { e.preventDefault(); choix = borne(choix + sens, 0, resultats.length - 1); marquer(); }
		if (e.key === "Enter" && resultats[choix]) aller(resultats[choix]);
	});
	chercher();
	ouvrirPanneau("recherche", t("Rechercher"), [h("label.champ-recherche", null, icone("loupe"), champ), liste]);
	champ.focus();
}

function peindreCoin() {
	const neuve = etat.nouveautes && garde.lire("lettre") !== etat.version;
	const bourgeon = (nom, dessin, texte, action, i, touche) => h("button.bourgeon", { type: "button", "--i": i, "aria-label": texte, onclick: () => { replier(); action(); } }, icone(dessin), h("span", null, texte), touche ? h("kbd", null, touche) : null);
	const replier = () => { coin.classList.remove("eclos"); plus.setAttribute("aria-expanded", false); fleurs.inert = true; };
	const auHasard = () => { const l = etat.notions.filter((n) => n.etat !== 2); const n = l[Math.floor(Math.random() * l.length)] || notion(etat.suite.id); location.hash = n ? adresseNotion(n) : "#/librairie"; };
	const fleurs = h(".fleurs", { inert: true }, [
		bourgeon("aide", "aide", t("Tout au clavier"), aide, 0, "?"),
		bourgeon("lettre", "lettre", t("La lettre des nouveautés"), lettre, 1),
		bourgeon("hasard", "hasard", t("Une notion au hasard"), auHasard, 2),
		etat.suite.id && notion(etat.suite.id) ? bourgeon("suite", "etoile", t("Reprendre où j'en étais"), () => { location.hash = adresseNotion(notion(etat.suite.id)); }, 3) : null,
		bourgeon("tuteur", "aide", t("Le tuteur"), () => { location.hash = "#/tuteur"; }, 4),
		bourgeon("charte", "plume", t("La charte des fous"), () => { location.hash = "#/charte"; }, 5),
		copier(h("button.bourgeon.contact", { type: "button", "--i": 6, "aria-label": t("Copier le pseudo Discord splatch_afk") }, icone("bulle"), h("span", null, t("Une question ? Discord :"), " ", h("b", null, "splatch_afk")), icone("copier")), "splatch_afk")
	]);
	const plus = h("button.plus", { type: "button", "aria-label": t("Actions rapides"), "aria-expanded": false, onclick: () => { const oui = coin.classList.toggle("eclos"); plus.setAttribute("aria-expanded", oui); fleurs.inert = !oui; if (oui) fleurs.lastElementChild.focus({ preventScroll: true }); } }, icone("plus"), neuve ? h("b.badge", null, "1") : null);
	coin.classList.remove("eclos");
	vider(coin, fleurs, plus);
}
document.addEventListener("pointerdown", (e) => { if (coin.classList.contains("eclos") && !coin.contains(e.target)) coin.querySelector(".plus").click(); });

export function preparer() {
	if (!vues) vues = new Set([...(garde.lire("dites") || "").split(" "), ...etat.avis.filter((a) => a.lu || a.jours > 1).map((a) => a.cle)]);
	peindreCoin();
	setTimeout(maj, 2600);
}
