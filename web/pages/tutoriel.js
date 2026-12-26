import { h, t, icone, vider, borne, touches } from "./outils.js";
import { api, relire } from "./donnees.js";
import { monde } from "./monde.js";
import { eclat, scribe } from "./effets.js";
import { serrure } from "./porte.js";
import { sortirDrapeau } from "./console.js";
import { mur } from "./crypte.js";

const FICHIER = "bienvenue.txt", DRAPEAU = "flag_des_fous{MonPremierFlag}";

export function tutoriel(scene, suivre) {
	monde.dormir(true);
	const toile = h("canvas.mur", { "aria-hidden": "true" }), texte = h("p.scribe.consigne"), titre = h("h2"), points = h("ol.tuto-points", { "aria-hidden": "true" }), geste = h(".rangee");
	const sortie = h(".sortie", { role: "log" }), entree = h("input", { type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-label": t("Ta commande") });
	const ecran = h(".ecran", { onclick: () => { if (!getSelection().toString()) entree.focus(); } }, sortie, h("label.ligne", null, h("span.invite", null, "~/tuto $"), entree));
	let etape = 0;
	const { porte, champ, partir } = serrure(async (reponse) => {
		if (reponse !== DRAPEAU) return t("Ce n'est pas le bon drapeau.");
		eclat(porte, null, 60);
		aller(4);
		return "";
	});
	const racine = h(".crypte.tuto", null, toile, h("header", null, h("h1", null, t("Ton premier drapeau")), h("p", null, t("Un tuto très court, une seule fois, avant les CTF."))),
		h("section.tablette", null, points, titre, texte, geste), h(".etabli", null, ecran), porte);
	scene.append(racine);
	const eteindre = mur(toile, [t("LIS TOUT"), "LS", "CAT", t("CHERCHE CE QUI CLOCHE")]);

	const ETAPES = [
		[t("Un CTF, c'est quoi ?"), t("Une chasse au trésor. Dans chaque défi, un drapeau est caché dans des fichiers. Il a toujours la même forme : flag_des_fous{ suivi de 14 signes, puis }. On en cherche un ensemble.")],
		[t("Regarde autour de toi"), t("À droite, c'est un petit terminal. Tu es dans un dossier. Écris ls, puis Entrée, pour voir ce qu'il contient.")],
		[t("Ouvre le fichier"), t("Il y a un seul fichier. Écris cat bienvenue.txt, puis Entrée, pour lire ce qu'il contient.")],
		[t("Donne le drapeau"), touches(t("Le voilà. Fais-le glisser sur la porte en bas. Ou clique dessus pour le copier, puis fais Ctrl+V n'importe où."))],
		[t("Tu sais tout"), t("Tous les CTF marchent comme ça, en plus difficile. Si tu bloques, chaque défi a un indice, un seul, et les notions qui servent. Les fichiers sont dans ton Home des fous : tu y travailles avec un vrai terminal et tes outils.")]
	];

	async function finir() {
		await api("tuto", { oui: 1 });
		await relire();
		suivre();
	}

	function aller(n) {
		etape = n;
		vider(points, ETAPES.map((_, i) => h("li", { class: i < n ? "passee" : i === n ? "ici" : null })));
		titre.textContent = ETAPES[n][0];
		scribe(texte, ETAPES[n][1], { vite: 2.2, fautes: 0 });
		const bouton = n === 0 ? h("button.touche.or", { type: "button", onclick: () => aller(1) }, t("J'ai compris"), icone("droite")) : n === 4 ? h("button.touche.or", { type: "button", onclick: finir }, t("Ouvrir les CTF"), icone("droite")) : null;
		vider(geste, bouton);
		ecran.classList.toggle("eteint", !n);
		porte.classList.toggle("eteint", n < 3);
		entree.disabled = !n;
		ecran.inert = !n;
		porte.inert = n !== 3;
		(bouton || (n === 3 ? sortie.querySelector(".drapeau-trouve") || champ : entree)).focus({ preventScroll: true });
	}

	const dire = (x, classe) => { sortie.append(h("p", { class: classe }, x)); sortie.scrollTop = sortie.scrollHeight; };
	const passe = [];
	let rang = 0;
	function lancer(ligne) {
		const [mot, ...reste] = ligne.split(/\s+/), nom = reste.join(" ").replace(/^\.\//, "").replace(/^(["'])(.*)\1$/, "$2");
		if (mot === "ls") { dire(FICHIER); if (etape === 1) aller(2); return; }
		if (mot === "cat" && !nom) { dire(t("Il manque le nom du fichier : cat bienvenue.txt"), "rouge"); return; }
		if (mot === "cat" && nom !== FICHIER) { dire(t("Je ne trouve pas « {0} ». Le fichier s'appelle bienvenue.txt.", nom), "rouge"); return; }
		if (mot === "cat") { dire(t("Bienvenue. Ce que tu cherches est juste en dessous.")); dire(sortirDrapeau(DRAPEAU)); if (etape < 3) aller(3); return; }
		dire(t("Ici, il n'y a que deux commandes : ls et cat."), "rouge");
	}
	entree.addEventListener("keydown", (e) => {
		if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); rang = borne(rang + (e.key === "ArrowUp" ? -1 : 1), 0, passe.length); entree.value = passe[rang] || ""; return; }
		if (e.key === "Tab" && !e.shiftKey && /^cat\s+\S/.test(entree.value) && FICHIER.startsWith(entree.value.replace(/^cat\s+/, ""))) { e.preventDefault(); entree.value = "cat " + FICHIER; return; }
		if (e.key !== "Enter" || !entree.value.trim()) return;
		const ligne = entree.value.trim();
		entree.value = "";
		passe.push(ligne);
		rang = passe.length;
		dire("~/tuto $ " + ligne, "tapee");
		lancer(ligne);
	});
	aller(0);
	return { fermer() { partir(); eteindre(); monde.dormir(false); } };
}
