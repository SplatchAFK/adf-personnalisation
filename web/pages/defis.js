import { h, t, icone, vider, tirer, ressort, borne, PIECES, calme, boucle } from "./outils.js";
import { etat, defi, module } from "./donnees.js";
import { monde } from "./monde.js";
import { machine, PLACES } from "./machine.js";
import { rouleaux } from "./effets.js";
import { volets } from "./projets.js";

let garde = null;
export const adresseDefi = (d) => `#/defi/${d.module}/${d.nom}`;
export const ordre = () => [...etat.defis].sort((a, b) => a.piece - b.piece || a.niveau - b.niveau);
const partDe = (p) => { const l = etat.defis.filter((d) => d.piece === p); return { faits: l.filter((d) => d.etat === 2).length, total: l.length }; };

export function ouvrir(scene) {
	const clair = document.documentElement.dataset.nuit === "non";
	monde.poser(clair ? "petit" : "ombre");
	if (!etat.defis.length) {
		scene.append(h(".defis.vide", null, h("h1", null, t("La machine en panne")), h("p", null, t("Chaque défi répare un bout de la machine. Ils arrivent avec les modules : installe le shell pour commencer.")), h("a.touche.or", { href: "#/librairie/shell" }, t("Ouvrir la librairie"), icone("droite")), volets("defis")));
		return {};
	}
	let liste = ordre(), ici = Math.max(0, liste.findIndex((d) => d.id === garde));
	if (!garde) ici = Math.max(0, liste.findIndex((d) => d.ouvert && d.etat !== 2));
	const toile = h("canvas.machine", { "aria-hidden": "true" });
	const nombre = rouleaux(liste.filter((d) => d.etat === 2).length, { delai: 300 });
	const pieces = h("nav.pieces", { "aria-label": t("Pièces de la machine") });
	const anneau = h(".anneau"), manege = h(".manege", { role: "listbox", "aria-label": t("Défis"), tabindex: 0 }, anneau);
	const phrase = h("p.consigne-courte"), entree = h("a.touche.or.grande");
	scene.append(h(".defis", null,
		h("header", null, h("h1", null, t("La machine en panne")), volets("defis"), h("p.repare", null, nombre, h("span", null, t("sur {0} réparés", liste.length)))),
		h(".atelier", null, toile, pieces),
		h(".piste", null, h("button.rond.tourne.a-gauche", { type: "button", "aria-label": t("Précédent"), onclick: () => viser(ici - 1) }, icone("gauche")), manege, h("button.rond.tourne.a-droite", { type: "button", "aria-label": t("Suivant"), onclick: () => viser(ici + 1) }, icone("droite"))),
		h("footer", null, phrase, entree)));

	let cartes = [], pas = 0, rayon = 0;
	const tour = ressort(-ici, rendre, { k: 90, f: 15 });

	function bati() {
		const large = borne(manege.clientWidth * .3, 190, 250);
		pas = 360 / Math.max(liste.length, 9);
		rayon = Math.max(300, large / 2 / Math.tan(pas * Math.PI / 360) + 26);
		anneau.style.setProperty("--large", large + "px");
		rendre(tour.x);
	}

	function rendre(x) {
		cartes.forEach((c, i) => {
			let a = (i + x) * pas;
			a = ((a + 180) % 360 + 360) % 360 - 180;
			const vu = Math.max(0, Math.cos(a * Math.PI / 180));
			c.style.transform = `translateZ(${-rayon}px) rotateY(${a}deg) translateZ(${rayon}px)`;
			c.style.opacity = vu > .25 ? .25 + vu * .75 : 0;
			c.style.visibility = vu > .25 ? "visible" : "hidden";
			c.style.setProperty("--ombre", 1 - vu);
			c.style.zIndex = Math.round(vu * 100);
		});
	}

	function viser(i, net) {
		const n = liste.length, autour = n >= 9, brut = autour ? i : borne(i, 0, n - 1);
		ici = (brut % n + n) % n;
		let but = -ici;
		if (autour) but += Math.round((tour.x - but) / n) * n;
		tour.vers(but, net);
		garde = liste[ici].id;
		details();
	}

	function details() {
		const d = liste[ici];
		cartes.forEach((c, i) => { c.classList.toggle("face-a-toi", i === ici); c.setAttribute("aria-selected", i === ici); });
		phrase.textContent = d.ouvert ? d.consigne : t("Encore fermé. Répare d'abord : {0}.", d.apres.map((a) => defi(a)).filter((a) => a && a.etat !== 2).map((a) => a.titre).join(", "));
		vider(entree, d.ouvert ? [d.etat === 2 ? t("Y retourner") : t("Entrer"), icone("droite")] : [icone("serrure"), t("Fermé")]);
		d.ouvert ? entree.setAttribute("href", adresseDefi(d)) : entree.removeAttribute("href");
		entree.classList.toggle("or", d.ouvert);
		[...pieces.children].forEach((b, i) => b.setAttribute("aria-current", i + 1 === d.piece));
		atelier.redessiner();
	}

	function peindre() {
		liste = ordre();
		nombre.vers(liste.filter((d) => d.etat === 2).length);
		vider(pieces, etat.pieces.map((nom, i) => { const p = partDe(i + 1); return h("button", { type: "button", class: p.total && p.faits === p.total ? "reparee" : null, disabled: !p.total, onclick: () => viser(liste.findIndex((d) => d.piece === i + 1)) }, icone(PIECES[i]), h("span", null, nom), h("small", null, `${p.faits}/${p.total}`)); }));
		cartes = liste.map((d, i) => h("article", {
			role: "option", "aria-label": `${d.titre}, ${d.etat === 2 ? t("réparé") : d.ouvert ? t("ouvert") : t("fermé")}`, class: "defi" + (d.etat === 2 ? " reussi" : d.ouvert ? "" : " clos"), "--c": module(d.module)?.couleur || "var(--accent)",
			onclick: () => { if (glisse) return; if (i === ici && d.ouvert) location.hash = adresseDefi(d); else viser(i); }
		}, h("header", null, icone(PIECES[d.piece - 1]), h("small", null, module(d.module)?.nom)), h("h2", null, d.titre), h("footer", null, h("span.crans", { role: "img", "aria-label": t("Difficulté {0} sur 4", d.niveau) }, [1, 2, 3, 4].map((k) => h("i", { class: k <= d.niveau ? "plein" : null }))), d.etat === 2 ? h("i.cachet", null, icone("coche")) : d.ouvert ? null : icone("serrure"))));
		vider(anneau, cartes);
	}

	const atelier = machine(toile, () => ({ parts: [1, 2, 3, 4, 5].map((p) => { const q = partDe(p); return q.total ? q.faits / q.total : 0; }), choisie: liste[ici] ? liste[ici].piece - 1 : -1, p: etat.palette[0] }));
	toile.addEventListener("click", (e) => {
		const r = toile.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * toile.width, y = (e.clientY - r.top) / r.height * toile.height;
		const p = PLACES.findIndex(([a, b, l, ht]) => x >= a && x <= a + l && y >= b && y <= b + ht), k = liste.findIndex((d) => d.piece === p + 1);
		if (k >= 0) viser(k);
	});

	let glisse = false, depart = 0;
	tirer(manege, {
		debut: () => { depart = tour.x; },
		bouge: (x, _y, d) => { if (d.loin > 5) { glisse = true; manege.classList.add("tenu"); tour.vers(depart + x / 190, true); } },
		fin: (_x, _y, d) => {
			manege.classList.remove("tenu");
			if (d.loin <= 5) return;
			setTimeout(() => { glisse = false; });
			let v = calme() ? 0 : d.vx * 1000 / 190;
			if (Math.abs(v) < 1) { viser(-Math.round(tour.x)); return; }
			boucle((dt) => {
				if (!manege.isConnected) return false;
				v *= Math.exp(-dt * 2.6);
				tour.vers(tour.x + v * dt, true);
				if (Math.abs(v) > 1.1) return true;
				viser(-Math.round(tour.x + v * .16));
				return false;
			});
		}
	});
	manege.addEventListener("wheel", (e) => { e.preventDefault(); if (manege.attente) return; manege.attente = setTimeout(() => { manege.attente = 0; }, 130); viser(ici + Math.sign(e.deltaY || e.deltaX)); }, { passive: false });
	const oeil = new ResizeObserver(bati);
	oeil.observe(manege);
	peindre();
	bati();
	if (!calme()) { tour.vers(-ici + 5, true); }
	viser(ici);

	return {
		maj() { peindre(); bati(); details(); },
		fermer() { oeil.disconnect(); atelier.arreter(); },
		touche(e) {
			const sens = { ArrowRight: 1, ArrowLeft: -1 }[e.key], haut = { ArrowDown: 1, ArrowUp: -1 }[e.key];
			if (sens) { viser(ici + sens); return true; }
			if (haut) {
				for (let p = liste[ici].piece + haut; p > 0 && p < 6; p += haut) { const k = liste.findIndex((d) => d.piece === p); if (k >= 0) { viser(k); return true; } }
				return true;
			}
			if (e.key === "Enter" && !/^(A|BUTTON)$/.test(document.activeElement.tagName) && liste[ici].ouvert) { location.hash = adresseDefi(liste[ici]); return true; }
			return false;
		}
	};
}

export const pieceDe = (d) => ({ ...partDe(d.piece), nom: etat.pieces[d.piece - 1] });
export const suivantDe = (d) => { const l = ordre().filter((x) => x.ouvert && x.etat !== 2 && x.id !== d.id); return l.find((x) => x.apres.includes(d.id)) || l[0]; };
