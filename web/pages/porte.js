import { h, t, icone, touches } from "./outils.js";
import { secouer } from "./effets.js";

export const CASES = 14;
const FORME = /flag_des_fous\{([^{}\s]*)\}?/;
const MAX = 1 << 20;

export const extraire = (texte) => (FORME.exec(texte) || [])[1] || "";

export function accueillirDrapeau(zone, recevoir) {
	const ecrit = () => { const ici = document.activeElement; return /^(INPUT|TEXTAREA)$/.test(ici?.tagName || "") && !!ici.value && !zone.contains(ici); };
	const coller = (e) => {
		const recu = extraire(e.clipboardData?.getData("text") || "");
		if (!recu || zone.inert || ecrit()) return;
		e.preventDefault();
		recevoir(recu);
	};
	const porte = (e) => [...e.dataTransfer.types].some((x) => x === "text/plain" || x === "Files");
	const survoler = (e) => {
		if (!porte(e) || zone.inert) return;
		e.preventDefault();
		e.dataTransfer.dropEffect = "copy";
		zone.classList.add("attend");
	};
	const partir = (e) => { if (!e.relatedTarget) zone.classList.remove("attend"); };
	const lacher = async (e) => {
		if (!porte(e) || zone.inert) return;
		e.preventDefault();
		zone.classList.remove("attend");
		const fichier = e.dataTransfer.files[0];
		const texte = fichier ? fichier.size < MAX ? await fichier.text() : "" : e.dataTransfer.getData("text");
		recevoir(fichier ? extraire(texte) : extraire(texte) || texte.trim());
	};
	const ecoutes = [["paste", coller], ["dragover", survoler], ["dragleave", partir], ["drop", lacher]];
	ecoutes.forEach(([nom, f]) => document.addEventListener(nom, f));
	return () => ecoutes.forEach(([nom, f]) => document.removeEventListener(nom, f));
}

export function serrure(donner) {
	const champ = h("input.drapeau-saisie", { type: "text", maxlength: 400, autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-label": t("Le drapeau, {0} signes entre les accolades", CASES) });
	const cases = h(".cases", { "aria-hidden": "true" }, Array.from({ length: CASES }, () => h("b"))), verdict = h("p.verdict", { role: "status" });
	const peindre = () => {
		champ.value = (extraire(champ.value) || champ.value).replace(/\s/g, "").slice(0, CASES);
		const ici = Math.min(champ.value.length, CASES - 1);
		[...cases.children].forEach((c, i) => {
			const s = champ.value[i] || "";
			if (c.textContent !== s) { c.textContent = s; c.classList.toggle("pleine", !!s); }
			c.classList.toggle("ici", document.activeElement === champ && i === ici);
		});
	};
	const essayer = async () => {
		if (!champ.value) { champ.focus(); verdict.textContent = t("Écris d'abord ce que tu as trouvé."); return; }
		const erreur = await donner(`flag_des_fous{${champ.value}}`);
		if (!erreur) return;
		secouer(porte);
		verdict.textContent = erreur;
		champ.select();
	};
	const recevoir = (texte) => {
		if (!texte) { verdict.textContent = t("Je n'ai pas trouvé de drapeau là-dedans."); return; }
		champ.value = texte;
		champ.focus({ preventScroll: true });
		peindre();
		verdict.textContent = "";
		if (champ.value.length === CASES) essayer();
	};
	const coller = async () => {
		try { recevoir(await navigator.clipboard.readText().then((x) => extraire(x) || x.trim())); } catch { champ.focus(); verdict.textContent = touches(t("Ton navigateur ne me laisse pas lire ce que tu as copié. Fais Ctrl+V.")); }
	};
	["input", "focus", "blur"].forEach((n) => champ.addEventListener(n, peindre));
	champ.addEventListener("keydown", (e) => { if (e.key === "Enter") essayer(); });
	champ.addEventListener("paste", (e) => { e.preventDefault(); const texte = e.clipboardData.getData("text"); recevoir(extraire(texte) || texte.trim()); });
	const porte = h(".porte", null, h("i.battant.a-gauche"), h("i.battant.a-droite"),
		h("label.drapeau", null, h("span", null, "flag_des_fous{"), h(".champ", null, champ, cases), h("span", null, "}")),
		h("button.touche.fine", { type: "button", onclick: coller }, icone("copier"), t("Coller")),
		h("button.touche.or", { type: "button", onclick: essayer }, t("Pousser la porte")), verdict);
	const partir = accueillirDrapeau(porte, recevoir);
	peindre();
	return { porte, champ, partir, recevoir };
}
