import { h, t, tirer, icone, vider, borne, attendre, calme, accord } from "./outils.js";
import { module, notionsDe, notion, agir, api } from "./donnees.js";
import { monde } from "./monde.js";
import { rouleaux, filer, eclat } from "./effets.js";

export function ouvrir(scene, [id]) {
	const m = module(id);
	const pile = notionsDe(id).filter((n) => n.etat !== 2);
	if (!m || !pile.length) { setTimeout(() => { location.hash = m ? "#/ciel/" + id : "#/librairie"; }); return {}; }
	const passe = [];
	let occupe = false;
	const paquet = h(".paquet");
	const oui = h("button.touche.or", { type: "button", onclick: () => jeter(1) }, t("Je connais"), icone("droite"));
	const non = h("button.touche", { type: "button", onclick: () => jeter(-1) }, icone("gauche"), t("À apprendre"));
	const annuler = h("button.touche.fine", { type: "button", onclick: () => reprendre() }, t("Reprendre la dernière"));
	const connues = rouleaux(0), a_voir = rouleaux(0), reste = h("p.reste");
	const corps = h(".tri", { "--c": m.couleur || "var(--accent)" },
		h("header", null, h("a.retour", { href: "#/ciel/" + id }, icone("haut"), t("Revenir au ciel")), h("h1", null, t("Trier « {0} »", m.nom)), reste),
		h(".table", null, h(".tas.gauche", null, a_voir, h("span", null, t("à apprendre"))), paquet, h(".tas.droite", null, connues, h("span", null, t("connues")))),
		h("footer", null, non, h("button.touche.fine", { type: "button", onclick: () => retourner() }, t("Retourner")), oui),
		annuler);
	scene.append(corps);
	monde.poser("horizon");

	async function dos(carte, n) {
		const r = await api("notion?id=" + encodeURIComponent(n.id));
		if (r.bien) vider(carte.querySelector(".dos"), h("p", null, t("Si tu hésites, commence par :")), r.liens.slice(0, 3).map((l) => h("a", { href: l.adresse, target: "_blank", rel: "noopener noreferrer", onpointerdown: (e) => e.stopPropagation(), onclick: () => api("lien", { id: n.id, numero: l.numero }) }, l.titre)));
	}

	function peindre() {
		connues.vers(passe.filter((x) => x.sens > 0).length);
		a_voir.vers(passe.filter((x) => x.sens < 0).length);
		reste.textContent = pile.length ? accord(pile.length, "Encore {0} carte", "Encore {0} cartes") : t("Le paquet est vide");
		annuler.disabled = !passe.length;
		oui.disabled = non.disabled = !pile.length;
		if (!pile.length) { finir(); return; }
		const visibles = pile.slice(0, 4), vieilles = new Map([...paquet.children].map((c) => [c.dataset.id, c]));
		const cartes = visibles.map((n, i) => {
			const c = vieilles.get(n.id) || h("article.carte", { "data-id": n.id }, h(".pan", null, h(".face", null, h("small", null, n.groupe), h("h2", null, n.titre), h("i.motif", { "aria-hidden": "true" }, icone("creuse"))), h(".dos", null)));
			c.style.setProperty("--rang", i);
			c.toggleAttribute("inert", i > 0);
			return c;
		});
		paquet.replaceChildren(...cartes.reverse());
		const haut = paquet.lastElementChild;
		if (!haut.dataset.pret) { haut.dataset.pret = "1"; accrocher(haut); dos(haut, pile[0]); }
	}

	function accrocher(carte) {
		tirer(carte, {
			debut: () => { if (occupe) return false; carte.classList.add("prise"); },
			bouge: (x, y) => {
				carte.style.transform = `translate(${x}px, ${y * .5}px) rotate(${x * .045}deg)`;
				carte.dataset.sens = x > 40 ? "oui" : x < -40 ? "non" : "";
				carte.style.setProperty("--force", borne(Math.abs(x) / 130, 0, 1));
			},
			fin: (x, _y, d) => {
				carte.classList.remove("prise");
				if (d.loin < 6) { retourner(); return; }
				if (Math.abs(x) > 120 || (Math.abs(d.vx) > .7 && Math.sign(d.vx) === Math.sign(x))) { jeter(Math.sign(x), d.vx); return; }
				carte.style.transform = "";
				carte.dataset.sens = "";
			}
		});
	}

	const retourner = () => paquet.lastElementChild?.classList.toggle("retournee");

	async function jeter(sens, elan = 0) {
		const carte = paquet.lastElementChild, n = pile[0];
		if (!carte || !n || occupe) return;
		occupe = true;
		carte.dataset.sens = sens > 0 ? "oui" : "non";
		carte.style.setProperty("--force", 1);
		carte.classList.add("jetee");
		carte.style.transform = `translate(${sens * (innerWidth * .52 + Math.abs(elan) * 60)}px, ${-40 - Math.random() * 80}px) rotate(${sens * (24 + Math.random() * 22)}deg)`;
		if (sens > 0) { filer(paquet, connues, m.couleur, 16); agir("vue", { id: n.id, vue: 1 }); }
		await attendre(280);
		pile.shift();
		passe.push({ n, sens });
		carte.remove();
		occupe = false;
		if (corps.isConnected) peindre();
	}

	async function reprendre() {
		const d = passe.pop();
		if (!d) return;
		pile.unshift(notion(d.n.id) || d.n);
		if (d.sens > 0) await agir("vue", { id: d.n.id, vue: 0 });
		paquet.replaceChildren();
		peindre();
		paquet.lastElementChild?.animate(calme() ? [] : [{ transform: `translate(${d.sens * 420}px, -40px) rotate(${d.sens * 20}deg)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.3,1.4,.5,1)" });
	}

	function finir() {
		const su = passe.filter((x) => x.sens > 0).length;
		vider(paquet, h(".bilan", null, h("p", null, t("Paquet trié")), h("strong", null, rouleaux(su, { delai: 250 }), h("span", null, " / " + passe.length)), h("p.bilan-suite", null, su === passe.length ? t("Tu connais tout. La zone entière s'allume.") : t("Le reste t'attend dans ton ciel, une étoile à la fois.")), h("a.touche.or", { href: "#/ciel/" + id }, t("Voir mon ciel"), icone("droite"))));
		setTimeout(() => { if (paquet.isConnected) eclat(paquet); }, 1500);
	}

	peindre();
	return {
		touche(e) {
			if (e.key === "ArrowRight") { jeter(1); return true; }
			if (e.key === "ArrowLeft") { jeter(-1); return true; }
			if (e.key === " " || e.key === "ArrowUp") { retourner(); return true; }
			if (e.key === "Backspace") { reprendre(); return true; }
			if (e.key === "Escape") { location.hash = "#/ciel/" + id; return true; }
			return false;
		}
	};
}
