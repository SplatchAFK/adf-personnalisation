import { h, t, icone, langueDite } from "./outils.js";
import { etat, agir, module, installe, progres } from "./donnees.js";
import { croquis } from "./croquis.js";

export const dateDite = (d) => new Date(d + "T12:00").toLocaleDateString(langueDite(), { day: "numeric", month: "long", year: "numeric" });
export const but = (id) => etat.buts.find((b) => b.id === id);
export const poserBut = (id, date = "") => agir("but", { id, action: "poser", date });
export const retirerBut = (id) => agir("but", { id, action: "retirer" });

function reglerBut(b, i) {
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
		etat.buts.length ? h("ol", null, etat.buts.map(reglerBut)) : h("p.rien", null, t("Choisis ce que tu veux finir, et si tu veux, pour quand. Ta carte suit ton ordre, et te dit franchement si la date tient.")));
}

export function garderLaMain(zone, peindre) {
	const ici = document.activeElement, but = zone.contains(ici) ? ici.closest("[data-but]")?.dataset.but : null;
	const choix = "input, .rond", rang = but ? [...ici.closest("[data-but]").querySelectorAll(choix)].indexOf(ici) : -1;
	peindre();
	if (rang < 0) return;
	const l = zone.querySelector(`[data-but="${but}"]`)?.querySelectorAll(choix);
	(l && !l[rang].disabled ? l[rang] : l?.[rang ^ 3])?.focus({ preventScroll: true });
}
