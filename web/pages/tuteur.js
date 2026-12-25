import { h, t, vider, icone, accord, langueDite, garde } from "./outils.js";
import { etat, api, agir, module, notion, defi, adresseNotion, installe, ecarter, progres } from "./donnees.js";
import { monde } from "./monde.js";
import { dechiffrer, eclat } from "./effets.js";
import { croquis } from "./croquis.js";
import { adresseDefi } from "./series.js";
import { visage } from "./portrait.js";
import { depeche } from "./panneaux.js";

const TEMPS = [15, 30, 45, 60, 90];
export const dateDite = (d) => new Date(d + "T12:00").toLocaleDateString(langueDite(), { day: "numeric", month: "long", year: "numeric" });
export const but = (id) => etat.buts.find((b) => b.id === id);
export const poserBut = (id, date = "") => agir("but", { id, action: "poser", date });
export const retirerBut = (id) => agir("but", { id, action: "retirer" });

export function reglerBut(b, i) {
	const m = module(b.id), p = progres(b.id);
	const demain = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
	const date = h("input", { type: "date", value: b.date, min: demain, "aria-label": t("Date du but {0}", m.nom), onchange: (e) => { if (!e.target.value || e.target.checkValidity()) poserBut(b.id, e.target.value); } });
	const bouge = (sens, texte, dessin, non) => h("button.rond", { type: "button", disabled: non, "aria-label": texte, "data-bulle": texte, onclick: () => agir("but", { id: b.id, action: sens }) }, icone(dessin));
	return h("li.but", { "--c": m.couleur || "var(--accent)", "data-but": b.id, class: "but" + (b.etat === 3 || b.etat === 5 ? " serre" : b.etat === 1 ? " fini" : "") },
		h("b.rang", null, i + 1), croquis(m),
		h("div", null, h("a", { href: installe(m) ? "#/ciel/" + b.id : "#/librairie/" + b.id }, m.nom), h("span.jauge", { "aria-hidden": "true" }, h("i", { pose: { transform: `scaleX(${p.part || 0})` } })), h("p", null, b.dit)),
		h("label.pour-le", null, h("span", null, t("Pour le")), date),
		h(".but-ordre", null, bouge("monter", t("Passer devant"), "haut", !i), bouge("descendre", t("Passer derrière"), "bas", i === etat.buts.length - 1), h("button.rond", { type: "button", "aria-label": t("Retirer ce but"), "data-bulle": t("Retirer ce but"), onclick: () => retirerBut(b.id) }, icone("croix"))));
}

export function mesButs() {
	const pris = new Set(etat.buts.map((b) => b.id));
	const l = etat.modules.filter((m) => m.genre === "cursus" && !pris.has(m.id) && m.etat !== "bientot").sort((a, b) => installe(b) - installe(a) || a.nom.localeCompare(b.nom));
	const choix = h("select", { "aria-label": t("Module à viser"), onchange: (e) => { if (e.target.value) poserBut(e.target.value); } },
		h("option", { value: "" }, t("Ajouter un but…")),
		h("optgroup", { label: t("Déjà installés") }, l.filter(installe).map((m) => h("option", { value: m.id }, m.nom))),
		h("optgroup", { label: t("Dans la librairie") }, l.filter((m) => !installe(m)).map((m) => h("option", { value: m.id }, m.nom))));
	return h("section.mes-buts", null, h("header", null, h("h2", null, t("Mes buts, dans mon ordre")), etat.buts.length < 12 ? choix : null),
		etat.buts.length ? h("ol", null, etat.buts.map(reglerBut)) : h("p.rien", null, t("Choisis ce que tu veux finir, et si tu veux, pour quand. Le tuteur suit ton ordre, et te dit franchement si la date tient.")));
}

export function ouvrir(scene) {
	monde.poser("petit");
	let seance = null, version = 0;
	const titre = h("h1"), tete = h(".tuteur-tete"), liste = h("ol.taches"), buts = h("div"), pourquoi = h("section.pourquoi");
	scene.append(h(".parcours.tuteur", null, titre, tete, h(".tuteur-corps", null, liste, h(".tuteur-cote", null, buts, pourquoi))));
	dechiffrer(titre, t("Le tuteur"));

	const dire = async (e, su, texte, ligne) => {
		const r = await agir("su", { id: e.id, su: su ? 1 : 0, texte });
		if (!r.bien) return;
		garde.ecrire("brouillon:" + e.id, "");
		if (su) eclat(ligne, "#86c98c", 30);
		depeche({ genre: "bien", texte: r.message });
		charger();
	};

	function revoir(e, n, m) {
		const champ = h("textarea", { rows: 3, maxlength: 1500, placeholder: t("Écris avec tes mots, même en vrac. Personne d'autre ne le lit."), "aria-label": e.question, oninput: () => garde.ecrire("brouillon:" + e.id, champ.value) });
		champ.value = garde.lire("brouillon:" + e.id, "") || "";
		const ligne = h("li.tache-tuteur.revoir", { "--c": m.couleur || "var(--accent)" }, croquis(m), h("div", null,
			h("small", null, t("Revoir · {0} min", e.minutes)), h("h2", null, n.titre), h("p.raison", null, t("Pourquoi : {0}", e.raison)),
			h("p.question", null, e.question), champ,
			e.carnet ? h("details", null, h("summary", null, t("Ce que tu avais écrit la dernière fois")), h("p", null, e.carnet)) : null,
			h(".gestes", null, h("button.touche.or", { type: "button", onclick: () => dire(e, true, champ.value, ligne) }, icone("coche"), t("Je sais l'expliquer")), h("button.touche", { type: "button", onclick: () => dire(e, false, champ.value, ligne) }, t("Pas encore")), h("a.touche.fine", { href: adresseNotion(n) }, icone("livres"), t("Relire la notion")))));
		return ligne;
	}

	function decouvrir(e, n, m) {
		return h("li.tache-tuteur", { "--c": m.couleur || "var(--accent)" }, croquis(m), h("div", null,
			h("small", null, e.genre === "reprendre" ? t("Reprendre · {0} min", e.minutes) : t("Découvrir · {0} min", e.minutes)), h("h2", null, n.titre), h("p.raison", null, `${m.nom} · ` + t("Pourquoi : {0}", e.raison)),
			e.lien ? h("p.pont", null, icone("lien"), e.lien) : null,
			h("p.question", null, h("b", null, t("À la fin, demande-toi")), e.question),
			h(".gestes", null, h("a.touche.or", { href: adresseNotion(n) }, e.genre === "reprendre" ? t("Continuer") : t("Commencer"), icone("droite")), e.id === etat.suite.id ? h("button.touche.fine", { type: "button", onclick: async () => { await ecarter(n); charger(); } }, icone("hasard"), t("Une autre notion")) : null)));
	}

	function chercher(e, d, m) {
		return h("li.tache-tuteur", { "--c": m.couleur || "var(--accent)" }, croquis(m), h("div", null, h("small", null, t("Chercher · {0} min", e.minutes)), h("h2", null, d.titre), h("p.raison", null, `${m.nom} · ` + t("Pourquoi : {0}", e.raison)),
			h(".gestes", null, h("a.touche.or", { href: adresseDefi(d) }, icone("drapeau"), t("Ouvrir ce défi")))));
	}

	function tache(e) {
		const n = notion(e.id), d = defi(e.id), m = module((n || d)?.module);
		return !m ? null : e.genre === "revoir" ? revoir(e, n, m) : e.genre === "defi" ? chercher(e, d, m) : decouvrir(e, n, m);
	}

	function peindre() {
		const s = seance;
		vider(tete, visage(etat.portrait, { taille: 7, vivant: true }),
			h(".bulle-tuteur", null, h("p", null, s.mot), h(".mon-temps", { role: "group", "aria-label": t("Mon temps") }, h("span", null, t("Aujourd'hui, j'ai")), TEMPS.map((n) => h("button", { type: "button", "aria-pressed": n === s.minutes, onclick: async () => { await agir("plan", { minutes: n }); charger(); } }, t("{0} min", n))))));
		vider(liste, s.etapes.map(tache), s.etapes.length ? null : h("li.vide", null, h("a.touche.or", { href: "#/librairie" }, icone("livres"), t("Ouvrir la librairie"))));
		vider(buts, mesButs(), h("p.rythme", null, s.rythme ? accord(s.rythme, "Ton rythme des deux dernières semaines : {0} notion par semaine.", "Ton rythme des deux dernières semaines : {0} notions par semaine.") : t("Ton rythme se calcule tout seul, sur tes deux dernières semaines.")));
		const champ = h("input", { type: "text", maxlength: 140, value: s.pourquoi, placeholder: t("Par exemple : faire mon propre site"), onchange: () => agir("plan", { pourquoi: champ.value }) });
		vider(pourquoi, h("h2", null, t("Pourquoi j'apprends")), champ, h("p.rythme", null, t("Le tuteur te le rappelle quand tu reviens. Tout reste sur ton ordinateur.")));
	}

	async function charger() {
		const moi = ++version, r = await api("tuteur");
		if (moi !== version || !r.bien || !scene.contains(tete)) return;
		seance = r;
		peindre();
	}
	charger();
	return { maj: () => { if (!scene.contains(document.activeElement) || !["TEXTAREA", "INPUT"].includes(document.activeElement.tagName)) charger(); } };
}
