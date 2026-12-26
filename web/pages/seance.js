import { h, t, icone, vider, garde, accord } from "./outils.js";
import { etat, installes, module, notion, notionsDe, adresseNotion, projets, installe, api } from "./donnees.js";
import { eclat } from "./effets.js";
import { adresseDefi, defisDe, partSerie, series } from "./series.js";
import { ligneQuestion } from "./question.js";

const jour = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-"); };
const duJour = () => etat.jours.filter((d) => d.age === 0);
const defi = (id) => etat.defis.find((d) => d.id === id);
const jours = (id) => etat.jours.find((d) => d.id === id);

const GENRES = {
	module: { fait: () => installes().length > 0, dire: () => t("Installer un premier module"), mot: () => t("tout part de là"), vers: () => "#/librairie" },
	lien: { fait: (id) => (notion(id)?.etat || 0) > 0, dire: (id) => t("Ouvrir un lien sur « {0} »", notion(id).titre), mot: () => t("c'est ta prochaine notion"), vers: (id) => adresseNotion(notion(id)) },
	finir: { fait: (id) => notion(id)?.etat === 2, dire: (id) => t("Finir « {0} »", notion(id).titre), mot: () => t("tu l'as déjà commencée"), vers: (id) => adresseNotion(notion(id)) },
	allumer: { fait: (id) => notion(id)?.etat === 2, dire: (id) => t("Allumer « {0} »", notion(id).titre), mot: (id) => { const l = notionsDe(notion(id).module), reste = l.filter((n) => n.etat !== 2).length; return reste <= 5 ? accord(reste, "plus que {0} étoile dans ce module", "plus que {0} étoiles dans ce module") : t("pour avancer en {0}", module(notion(id).module).nom); }, vers: (id) => adresseNotion(notion(id)) },
	revoir: { fait: (id) => !etat.revoir.includes(id), dire: (id) => t("Revoir « {0} »", notion(id).titre), mot: () => t("juste avant de l'oublier"), vers: () => "#/tuteur" },
	jour: { fait: (id) => jours(id)?.etat === 2, dire: (id) => t("Réussir « {0} »", jours(id).titre), mot: () => t("un défi du jour, il change demain"), vers: (id) => "#/jour/" + id },
	drapeau: { fait: (id) => defi(id)?.etat === 2, dire: (id) => t("Trouver le drapeau de « {0} »", defi(id).titre), mot: (id) => defi(id).etat === 1 ? t("tu l'as laissé en route") : module(defi(id).module).nom, vers: (id) => adresseDefi(defi(id)) },
	ctf: { fait: () => etat.defis.length > 0, dire: () => t("Prendre une première série de CTF"), mot: () => t("un drapeau à trouver, tes outils à toi"), vers: () => "#/ctf" },
	projet: { fait: (id) => module(id)?.suivi === 2, dire: (id) => t("Avancer sur « {0} »", module(id).nom), mot: () => t("un projet que tu as ouvert"), vers: (id) => "#/projet/" + module(id).court }
};
const connu = ([genre, id]) => genre in GENRES && (["module", "ctf"].includes(genre) || !!(genre === "drapeau" ? defi(id) : genre === "jour" ? jours(id) : genre === "projet" ? module(id) : notion(id)));

function choisir(tour, pris) {
	const suite = notion(etat.suite.id), choix = [], prises = new Set(pris);
	const poser = (genre, id = "") => { const cle = genre + ":" + id; if (choix.length < 3 && !prises.has(cle) && !choix.some((x) => x[1] === id && id) && connu([genre, id]) && !GENRES[genre].fait(id)) { choix.push([genre, id]); return true; } return false; };
	const autres = etat.notions.filter((n) => n.etat !== 2 && n.id !== suite?.id && !prises.has("allumer:" + n.id));
	if (!installes().length) poser("module");
	if (suite) suite.etat === 1 ? poser("finir", suite.id) : poser(tour ? "allumer" : "lien", suite.id);
	etat.revoir.slice(0, 1).forEach((id) => poser("revoir", id));
	const defis = duJour().filter((d) => d.etat !== 2).sort((a, b) => b.etat - a.etat || a.niveau - b.niveau);
	const laisses = etat.defis.filter((d) => d.etat === 1).sort((a, b) => a.interne - b.interne), rangs = series().filter((s) => s.installe && partSerie(s).part < 1).sort((a, b) => partSerie(b).part - partSerie(a).part || a.niveau - b.niveau);
	const drapeaux = [...laisses, ...rangs.map((s) => defisDe(s.id).find((d) => d.etat !== 2 && !prises.has("drapeau:" + d.id)))].filter(Boolean);
	const chemins = [() => defis.some((d) => poser("jour", d.id)), () => drapeaux.some((d) => poser("drapeau", d.id)) || !etat.defis.length && poser("ctf")];
	(tour % 2 ? chemins.reverse() : chemins).forEach((f) => f());
	const proche = installes().map((m) => ({ m, reste: notionsDe(m.id).filter((n) => n.etat !== 2) })).filter((x) => x.reste.length && x.reste.length <= 5).sort((a, b) => a.reste.length - b.reste.length)[0];
	if (proche) poser("allumer", (proche.reste.find((n) => n.id !== suite?.id) || proche.reste[0]).id);
	projets().filter((m) => installe(m) && m.suivi === 1).some((m) => poser("projet", m.id));
	const ailleurs = autres.filter((n) => n.module !== suite?.module);
	[...autres.filter((n) => n.etat === 1).map((n) => ["finir", n.id]), ...(ailleurs[tour] ? [["allumer", ailleurs[tour].id]] : []), ...autres.slice(0, 4).map((n) => ["allumer", n.id])].some(([g, id]) => { poser(g, id); return choix.length === 3; });
	return choix;
}

let memoire = null;
function lire() {
	if (!memoire) try { memoire = JSON.parse(garde.lire("seance", "{}")); } catch { memoire = {}; }
	if (memoire.jour !== jour() || !Array.isArray(memoire.taches)) memoire = { jour: jour(), tour: 0, taches: [], pris: [] };
	memoire.taches = memoire.taches.filter(connu);
	const suite = notion(etat.suite.id), i = memoire.taches.findIndex((x) => x[0] === "lien" && !fait(x) && x[1] !== suite?.id);
	if (suite && i >= 0 && !memoire.taches.some((x) => x[1] === suite.id)) {
		memoire.taches[i] = [suite.etat ? "finir" : "lien", suite.id];
		garde.ecrire("seance", JSON.stringify(memoire));
	}
	if (!memoire.taches.length || memoire.vide !== undefined && memoire.vide !== installes().length) renouveler();
	return memoire;
}
function renouveler() {
	memoire.taches = choisir(memoire.tour, memoire.pris);
	memoire.vide = installes().length ? undefined : 0;
	garde.ecrire("seance", JSON.stringify(memoire));
}
const fait = ([genre, id]) => GENRES[genre].fait(id);

function demain() {
	const n = etat.serieJours, reussi = duJour().some((d) => d.etat === 2);
	return n > 1 && reussi ? t("{0} jours de suite. Demain, de nouveaux défis t'attendent.", n) : reussi ? t("Demain, de nouveaux défis t'attendent.") : "";
}

export function seance(boite) {
	let minuterie = 0, minutes = 0;
	api("stats").then((s) => { if (s.bien && !s.exemple) { minutes = s.minutes.at(-1); if (minutes >= 60 && boite.isConnected) peindre(); } });

	function peindre() {
		const m = lire(), faites = m.taches.filter(fait).length, finie = m.taches.length > 0 && faites === m.taches.length;
		const sceaux = Math.min(5, m.tour), pause = minutes >= 60 ? t("Plus d'une heure aujourd'hui. Une pause, ça fixe ce que tu viens d'apprendre.") : "";
		boite.classList.toggle("scellee", finie);
		vider(boite,
			h(".seance-tete", null, h("h2", null, m.tour ? t("Et maintenant ?") : t("Ta séance du jour")), sceaux ? h("span.cachets", { role: "img", "aria-label": accord(m.tour, "{0} séance finie aujourd'hui", "{0} séances finies aujourd'hui") }, Array.from({ length: sceaux }, () => h("i.sceau.petit"))) : null, m.taches.length ? h("small", null, `${faites}/${m.taches.length}`) : null),
			m.taches.length ? h("ul", null, m.taches.map((x, i) => { const [genre, id] = x, oui = fait(x), g = GENRES[genre]; return h("li", { class: oui ? "faite" : null, "--i": i }, h("a", { href: g.vers(id) }, h("i.case", { "aria-hidden": "true" }, oui ? icone("coche") : null), h("span.tache", null, h("span", null, g.dire(id)), oui ? null : h("small", null, g.mot(id))), oui ? h("span.pour-lecteur", null, t("fait")) : null)); })) : h("p", null, t("Tu as tout fait. Repose-toi, ou ajoute un module.")),
			ligneQuestion(),
			pause || m.tour && demain() ? h("p.demain", null, pause || demain()) : null,
			finie ? h("i", { class: "sceau tombe", role: "img", "aria-label": t("Séance scellée") }, icone("etoile")) : null);
		clearTimeout(minuterie);
		if (!finie) return;
		setTimeout(() => { const s = boite.querySelector(".sceau.tombe"); if (s) eclat(s, "#c9303a", 30); }, 620);
		m.pris.push(...m.taches.map((x) => x.join(":")));
		m.tour++;
		renouveler();
		minuterie = setTimeout(() => { if (boite.isConnected) peindre(); }, 3600);
	}
	peindre();
	return { peindre: () => { if (!boite.classList.contains("scellee")) peindre(); }, fermer: () => clearTimeout(minuterie) };
}
