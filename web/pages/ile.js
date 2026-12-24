import { borne } from "./outils.js";

const SOMMETS = `#version 300 es
precision highp float;
layout(location=0) in uvec4 a_place;
layout(location=1) in uvec4 a_info;
uniform vec3 u_droite, u_haut, u_loin, u_centre;
uniform vec4 u_chute;
uniform vec4 u_choisi;
uniform vec2 u_cadre;
uniform float u_echelle, u_tour;
uniform sampler2D u_teintes;
out vec3 v_couleur;
out float v_lueur;
out float v_choix;
const vec3 SOLEIL = vec3(.52, .66, .54);
void main() {
	vec3 p = vec3(a_place.xyz);
	uint face = a_place.w;
	vec3 n = face == 0u ? vec3(1, 0, 0) : face == 1u ? vec3(-1, 0, 0) : face == 2u ? vec3(0, 1, 0) : face == 3u ? vec3(0, -1, 0) : face == 4u ? vec3(0, 0, 1) : vec3(0, 0, -1);
	vec3 dedans = p - n * .5;
	float rayon = u_choisi.w > 5. ? u_choisi.w : 3.5;
	bool tombe = abs(dedans.x - u_chute.x - .5) < rayon && abs(dedans.z - u_chute.z - .5) < rayon && dedans.y > u_chute.y && dedans.y < u_chute.y + (rayon > 5. ? 70. : 15.) && u_chute.w > 0.;
	bool vise = u_choisi.w > 0. && abs(dedans.x - u_choisi.x - .5) < u_choisi.w && abs(dedans.z - u_choisi.z - .5) < u_choisi.w && dedans.y > u_choisi.y - 2.2 && dedans.y < u_choisi.y + (u_choisi.w > 5. ? 60. : 16.);
	if (tombe) p.y += u_chute.w;
	vec3 teinte = texelFetch(u_teintes, ivec2(int(a_info.x), 0), 0).rgb;
	float creux = 1. - float(a_info.y) * .19;
	float soleil = a_info.z > 0u ? max(0., dot(n, SOLEIL)) : 0.;
	float ciel = face == 2u ? .56 : face == 3u ? .2 : .43;
	float brille = float(a_info.w);
	float eclat = fract(sin(dot(floor(dedans), vec3(12.9, 78.2, 37.7)) + floor(u_tour * 5. + float(face)) * 3.1) * 43758.5);
	float paillette = brille > 1.5 && eclat > .975 ? .9 : 0.;
	vec3 lumiere = vec3(.92, 1., 1.36) * ciel * creux + vec3(1.12, .98, .76) * soleil * (.55 + .45 * creux);
	float fond = clamp((46. - dedans.y) / 46., 0., 1.);
	vec3 c = teinte * max(lumiere, vec3(brille == 1. ? .72 : 0.)) + paillette;
	c = mix(c, vec3(.12, .13, .3), fond * .5 * (brille == 1. ? .2 : 1.));
	v_couleur = c;
	v_lueur = brille == 1. ? 1. : 0.;
	v_choix = vise ? 1. : 0.;
	vec3 q = p - u_centre;
	float d = dot(q, u_loin);
	float w = 1. + d * .0019;
	gl_Position = vec4(dot(q, u_droite) * u_echelle * 2. / u_cadre.x, dot(q, u_haut) * u_echelle * 2. / u_cadre.y, d / 500. * w, w);
}`;

const POINTS = `#version 300 es
precision mediump float;
in vec3 v_couleur;
in float v_lueur;
in float v_choix;
uniform float u_temps;
out vec4 sortie;
void main() {
	vec3 c = v_couleur * (1. + v_lueur * .16 * sin(u_temps * 2.3 + gl_FragCoord.x * .21));
	c += v_choix * (.07 + .06 * sin(u_temps * 4.)) * vec3(1., .85, .5);
	sortie = vec4(min(c, vec3(1.)), 1.);
}`;

const FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const SOLEIL = [.52, .66, .54];

const souffler = () => new Promise((r) => setTimeout(r, 0));

export async function mailler(d) {
	if (d.maille) return;
	const { l, h } = d, g = new Uint8Array(l * l * h);
	let place = 0;
	for (let i = 0; i < d.grille.length; i += 2) { if (d.grille[i + 1]) g.fill(d.grille[i + 1], place, place + d.grille[i]); place += d.grille[i]; }
	const lire = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= l || y >= h || z >= l ? 0 : g[(y * l + z) * l + x];
	const lueurs = new Set(d.lueurs);
	const abrite = (x, y, z) => {
		for (let k = 0; k < 240; k++) {
			x += SOLEIL[0]; y += SOLEIL[1]; z += SOLEIL[2];
			if (y >= h || x >= l || z >= l) return false;
			if (g[((y | 0) * l + (z | 0)) * l + (x | 0)]) return true;
		}
		return false;
	};
	let faces = 0;
	let octets = new Uint8Array(1 << 21), long = 0;
	let depart = performance.now();
	for (let y = 0; y < h; y++) for (let z = 0; z < l; z++) {
		if (performance.now() - depart > 6) { await souffler(); depart = performance.now(); }
		const ligne = (y * l + z) * l;
		for (let x = 0; x < l; x++) {
			const couleur = g[ligne + x];
			if (!couleur) continue;
			for (let f = 0; f < 6; f++) {
				const [nx, ny, nz] = FACES[f];
				if (f === 3 || lire(x + nx, y + ny, z + nz)) continue;
				const axe = f >> 1, soleil = f % 2 === 0 && !abrite(x + .5 + nx * .6, y + .5 + ny * .6, z + .5 + nz * .6) ? 1 : 0;
				const brille = lueurs.has(couleur) ? 1 : couleur >= 30 && couleur <= 37 ? 2 : 0;
				const coins = [];
				for (let k = 0; k < 4; k++) {
					const a = k === 1 || k === 2 ? 1 : 0, b = k > 1 ? 1 : 0;
					const p = [x, y, z], u = (axe + 1) % 3, v = (axe + 2) % 3, q = [x + nx, y + ny, z + nz];
					p[axe] += f % 2 ? 0 : 1; p[u] += a; p[v] += b;
					const su = [0, 0, 0], sv = [0, 0, 0];
					su[u] = a ? 1 : -1; sv[v] = b ? 1 : -1;
					const c1 = lire(q[0] + su[0], q[1] + su[1], q[2] + su[2]) ? 1 : 0, c2 = lire(q[0] + sv[0], q[1] + sv[1], q[2] + sv[2]) ? 1 : 0;
					const c3 = lire(q[0] + su[0] + sv[0], q[1] + su[1] + sv[1], q[2] + su[2] + sv[2]) ? 1 : 0;
					coins.push([p[0], p[1], p[2], f, couleur, c1 && c2 ? 3 : c1 + c2 + c3, soleil, brille]);
				}
				const tourne = coins[0][5] + coins[2][5] > coins[1][5] + coins[3][5] ? 1 : 0;
				if (long + 32 > octets.length) { const plus = new Uint8Array(octets.length * 2); plus.set(octets); octets = plus; }
				for (let k = 0; k < 4; k++, long += 8) octets.set(coins[(k + tourne) % 4], long);
				faces++;
			}
		}
	}
	const rangs = new Uint32Array(faces * 6);
	for (let i = 0; i < faces; i++) rangs.set([0, 1, 2, 0, 2, 3].map((k) => i * 4 + k), i * 6);
	await souffler();
	d.maille = { sommets: octets.slice(0, long), rangs };
}

export const axes = (r) => {
	const st = Math.sin(r.tour), ct = Math.cos(r.tour), sp = Math.sin(r.penche), cp = Math.cos(r.penche);
	return { droite: [ct, 0, -st], haut: [-st * sp, cp, -ct * sp], loin: [-st * cp, -sp, -ct * cp] };
};

export function creerIle(toile, grain = 2) {
	const gl = toile.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "low-power" });
	if (!gl) return null;
	const compiler = (genre, texte) => { const s = gl.createShader(genre); gl.shaderSource(s, texte); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
	const prog = gl.createProgram();
	gl.attachShader(prog, compiler(gl.VERTEX_SHADER, SOMMETS));
	gl.attachShader(prog, compiler(gl.FRAGMENT_SHADER, POINTS));
	gl.linkProgram(prog);
	gl.useProgram(prog);
	const u = Object.fromEntries(["droite", "haut", "loin", "centre", "chute", "choisi", "cadre", "echelle", "tour", "teintes", "temps"].map((n) => [n, gl.getUniformLocation(prog, "u_" + n)]));
	const tampon = gl.createBuffer(), rangs = gl.createBuffer(), teintes = gl.createTexture(), objet = gl.createVertexArray();
	gl.bindVertexArray(objet);
	gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
	gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rangs);
	[0, 1].forEach((i) => { gl.enableVertexAttribArray(i); gl.vertexAttribIPointer(i, 4, gl.UNSIGNED_BYTE, 8, i * 4); });
	gl.enable(gl.DEPTH_TEST);
	let nombre = 0, large = 1, haut = 1, perdue = false;
	toile.addEventListener("webglcontextlost", () => { perdue = true; });

	const ile = {
		poser(d) {
			const m = d.maille;
			gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
			gl.bufferData(gl.ARRAY_BUFFER, m.sommets, gl.STATIC_DRAW);
			gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.rangs, gl.STATIC_DRAW);
			nombre = m.rangs.length;
			const c = new Uint8Array(256 * 4).fill(255);
			d.teintes.forEach((x, i) => [1, 3, 5].forEach((k, j) => { c[i * 4 + j] = parseInt(x.slice(k, k + 2), 16); }));
			gl.bindTexture(gl.TEXTURE_2D, teintes);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, c);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
		},
		tailler() {
			const r = toile.getBoundingClientRect(), w = toile.offsetWidth || r.width, hh = toile.offsetHeight || r.height;
			const l = Math.max(1, Math.round(w / grain)), b = Math.max(1, Math.round(hh / grain));
			if (toile.width !== l || toile.height !== b) { toile.width = l; toile.height = b; }
			large = w; haut = hh;
		},
		cadre: () => [large, haut],
		peindre(r, temps, chute, choisi) {
			if (perdue || !nombre) return;
			ile.tailler();
			const a = axes(r);
			gl.viewport(0, 0, toile.width, toile.height);
			gl.clearColor(0, 0, 0, 0);
			gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
			gl.uniform3fv(u.droite, a.droite); gl.uniform3fv(u.haut, a.haut); gl.uniform3fv(u.loin, a.loin);
			gl.uniform3f(u.centre, r.x, r.y, r.z);
			gl.uniform4fv(u.chute, chute || [0, 0, 0, 0]);
			gl.uniform4fv(u.choisi, choisi || [0, 0, 0, 0]);
			gl.uniform2f(u.cadre, large, haut);
			gl.uniform1f(u.echelle, r.echelle); gl.uniform1f(u.tour, r.tour); gl.uniform1f(u.temps, temps);
			gl.drawElements(gl.TRIANGLES, nombre, gl.UNSIGNED_INT, 0);
		},
		projeter(r, x, y, z) {
			const a = axes(r), q = [x - r.x, y - r.y, z - r.z], p = (v) => q[0] * v[0] + q[1] * v[1] + q[2] * v[2], loin = p(a.loin), w = 1 + loin * .0019;
			return { x: large / 2 + p(a.droite) * r.echelle / w, y: haut / 2 - p(a.haut) * r.echelle / w, loin };
		},
		finir() { const x = gl.getExtension("WEBGL_lose_context"); x && x.loseContext(); }
	};
	return ile;
}

export const vueLarge = (d, large, haut, tour = .5) => ({ tour, penche: .36, echelle: Math.min(large / (d.rayon * 2.2), haut / (d.rayon * .8 + d.sommet - d.sol + 88)), x: d.l / 2, y: d.sol + (d.sommet - d.sol) * .6, z: d.l / 2 });
export const ecartTour = (a, b) => { const d = (a - b) % (Math.PI * 2); return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; };
export const suivreRegard = (r, but, dt, force = 5) => {
	const p = 1 - Math.exp(-Math.min(dt, .1) * force);
	r.tour += ecartTour(but.tour, r.tour) * p;
	for (const k of ["penche", "echelle", "x", "y", "z"]) r[k] += (but[k] - r[k]) * p;
	r.penche = borne(r.penche, .05, 1.3);
};
