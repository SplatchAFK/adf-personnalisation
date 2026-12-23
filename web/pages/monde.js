import { borne, melange, calme, douceur } from "./outils.js";
import { SALLE, DEHORS } from "./salle.js";

const TAU = Math.PI * 2;
const LARGE = 256, HAUT = 128, ZONES = 16, FOCALE = 2.4;

const SOMMET = `attribute vec2 coin; void main(){ gl_Position = vec4(coin, 0., 1.); }`;

const PEINTURE = `
precision highp float;
uniform vec2 taille, decal, souris, filante, elan;
uniform float temps, loin, nuit, voile, roulis, densite, derive, passage, vitesse, vie, clarte, monde;
uniform vec4 lune, comete;
uniform vec3 engins[3];
uniform mat3 tourne;
uniform mat3 lent;
uniform sampler2D carte;
uniform vec3 sols[8];
uniform vec3 fond, clair, accent;
uniform vec4 zones[${ZONES}];
uniform vec4 teintes[${ZONES}];
uniform int nombre;

float hacher(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float bruit(vec3 x){
	vec3 i = floor(x), f = fract(x);
	f = f * f * (3. - 2. * f);
	return mix(mix(mix(hacher(i), hacher(i + vec3(1,0,0)), f.x), mix(hacher(i + vec3(0,1,0)), hacher(i + vec3(1,1,0)), f.x), f.y),
		mix(mix(hacher(i + vec3(0,0,1)), hacher(i + vec3(1,0,1)), f.x), mix(hacher(i + vec3(0,1,1)), hacher(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float couches(vec3 x){
	float s = 0., a = .5;
	for (int i = 0; i < 4; i++) { s += bruit(x) * a; x = x * 2.03 + 11.3; a *= .5; }
	return s;
}
vec2 lire(vec3 n, float glisse){
	float lon = atan(n.x, n.z) + glisse, lat = -asin(clamp(n.y, -1., 1.));
	return texture2D(carte, vec2(lon / 6.2831853, (lat + 1.5707963) / 3.1415927)).ra * 255.;
}
float relief(vec3 n, float pas){
	float h = lire(n, 0.).x, f = 17., a = 30.;
	for (int i = 0; i < 7; i++) {
		float place = 1. - f * pas * 1.4;
		if (place <= 0.) break;
		h += (bruit(n * f + 40.) - .5) * a * min(1., place * 2.);
		f *= 2.1; a *= .56;
	}
	return h;
}
vec3 rampe(float h){
	vec3 c = sols[0];
	c = mix(c, sols[1], clamp((h - 40.) / 64., 0., 1.));
	c = mix(c, sols[2], clamp((h - 104.) / 22., 0., 1.));
	c = mix(c, sols[3], clamp((h - 126.) / 5., 0., 1.));
	c = mix(c, sols[4], clamp((h - 134.) / 20., 0., 1.));
	c = mix(c, sols[5], clamp((h - 156.) / 28., 0., 1.));
	c = mix(c, sols[6], clamp((h - 184.) / 32., 0., 1.));
	return mix(c, sols[7], clamp((h - 216.) / 30., 0., 1.));
}
float trame(vec2 p){
	vec2 a = mod(floor(p), 2.), b = mod(floor(p / 2.), 2.);
	return (mod(a.x * 2. + a.y * 3., 4.) * 4. + mod(b.x * 2. + b.y * 3., 4.) + .5) / 16.;
}
void astre(inout vec3 c, vec3 d, vec3 a, float r, vec3 t1, vec3 t2, float anneau){
	float k = dot(d, a);
	if (k < .97) return;
	vec3 u = normalize(cross(vec3(.25, 1., .1), a)), v = cross(a, u);
	vec2 e = vec2(dot(d, u), dot(d, v)) / k / r;
	vec2 q = vec2(e.x * .94 + e.y * .34, e.y * .94 - e.x * .34);
	float l = length(e), rr = length(vec2(q.x, q.y * 3.4));
	float bande = anneau * step(1.32, rr) * step(rr, 2.3) * step(.16, abs(rr - 1.86) * 2.) * (.62 + .38 * step(.4, fract(rr * 4.)));
	if (l < 1. && !(bande > 0. && q.y < 0.)) {
		vec3 n = vec3(e, sqrt(1. - l * l));
		float clair_ = clamp(dot(n, normalize(vec3(-.6, .5, .62))) * 1.05 + .16, .04, 1.);
		vec3 t = mix(t1, t2, smoothstep(.3, .7, bruit(vec3(q.x * 1.3 + 5., q.y * (anneau > 0. ? 7. : 3.), a.x * 9.))));
		c = mix(c, t * clair_, .94 * monde + .1);
	} else if (bande > 0.) c = mix(c, mix(t2, vec3(1., .93, .8), .55), bande * .82 * monde);
}
vec3 ciel(vec3 d, float pas){
	float brume = couches(d * 2.1 + 3.), fil = couches(d * 5.1 + brume * 2.6 + 40.);
	float axe = d.y * .8 + d.x * .5 + (brume - .5) * .7, ruban = exp(-axe * axe * 6.8), coeur = exp(-axe * axe * 34.);
	vec3 c = fond;
	c += mix(vec3(.3, .25, .44), vec3(.66, .5, .38), coeur) * ruban * (.05 + .36 * brume * brume * 1.6) * (1. - smoothstep(.4, .58, fil) * .78 * coeur) * monde;
	float rose = smoothstep(.5, .74, fil * .62 + brume * .5 - .04), bleu = smoothstep(.46, .74, couches(d * 3.3 + 19.) + (fil - .5) * .55);
	c += vec3(.5, .13, .36) * rose * rose * .52 * monde;
	c += vec3(.1, .27, .56) * bleu * .44 * monde;
	c += mix(accent, vec3(.4, .8, .9), bleu) * smoothstep(0., .22, rose) * smoothstep(.55, .22, rose) * .12 * monde;
	vec2 t = vec2(atan(d.x, -d.z) / 3.1415927, asin(clamp(d.y, -1., 1.)) / 1.5707963);
	float large_ = sqrt(max(.05, 1. - d.y * d.y));
	for (int k = 0; k < 3; k++) {
		float n = k == 0 ? 34. : k == 1 ? 78. : 150.;
		vec2 g = t * n, cote = floor(g);
		float r = hacher(vec3(cote, 7. + float(k)));
		if (r > densite - ruban * (k == 2 ? .2 : .05) + (k == 2 ? .06 : 0.)) {
			vec2 centre = cote + .2 + .6 * vec2(hacher(vec3(cote, 3.)), hacher(vec3(cote, 5.)));
			vec2 e = abs(g - centre) * vec2(3.1415927 * large_, 1.5707963) / n / pas;
			float sort = hacher(vec3(cote, 11.));
			float bat = .62 + .38 * sin(temps * (.6 + sort * 2.4) + sort * 40.);
			float point_ = step(max(e.x, e.y), .62);
			float croix = k == 0 && sort > .82 ? step(min(e.x, e.y), .55) * step(max(e.x, e.y), sort > .94 ? 2.7 : 1.7) * .5 : 0.;
			vec3 ton = sort < .16 ? vec3(.6, .76, 1.) : sort < .3 ? vec3(1., .8, .56) : clair;
			c = mix(c, mix(clair, ton, monde), (point_ * (k == 0 ? .95 : k == 1 ? .5 : .34) + croix) * bat);
		}
	}
	float plan = dot(d, normalize(vec3(.32, .9, -.22)));
	if (abs(plan) < .034 && densite < 1.5) {
		vec2 g = vec2(t.x * 118. + temps * .16, plan * 74.), cote = floor(g);
		float r = hacher(vec3(cote, 23.));
		if (r > .8) {
			vec2 e = abs(g - cote - .5) * vec2(3.1415927 * large_ / 118., 1. / 74.) / pas;
			if (e.x * .8 + e.y < .35 + (r - .8) * 7.5) c = mix(c, vec3(.52, .45, .43) * (.55 + r * .4), monde * .85);
		}
	}
	if (densite < 1.5) {
		astre(c, d, normalize(vec3(-.36, .2, -1.)), .058, vec3(.86, .64, .4), vec3(.62, .4, .28), 1.);
		astre(c, d, normalize(vec3(.98, .3, -.43)), .036, vec3(.76, .32, .22), vec3(.5, .18, .16), 0.);
		astre(c, d, normalize(vec3(.7, -.17, .8)), .066, vec3(.43, .62, .86), vec3(.26, .38, .7), 1.);
		astre(c, d, normalize(vec3(-.5, .26, .9)), .046, vec3(.5, .74, .56), vec3(.86, .86, .66), 0.);
		astre(c, d, normalize(vec3(-1., -.12, .08)), .04, vec3(.72, .48, .82), vec3(.44, .26, .6), 0.);
	}
	return c;
}
void poserLune(inout vec3 col, vec2 p){
	vec2 e = (p - lune.xy) / lune.z;
	float l = dot(e, e);
	if (l > 1.) return;
	vec3 n = vec3(e, sqrt(1. - l));
	float creux = bruit(n * 3.1 + 8.) * .6 + bruit(n * 7.3) * .4, trou = smoothstep(.62, .7, bruit(n * 5.2 + 30.));
	vec3 t = mix(vec3(.5, .48, .52), vec3(.92, .9, .86), smoothstep(.34, .6, creux)) * (1. - trou * .3);
	col = mix(col, t * clamp(dot(n, normalize(vec3(-.6, .5, .62))) * 1.15 + .1, .05, 1.1) + vec3(.01, .02, .05), .25 + .75 * monde);
}
void main(){
	float pas = 2. / taille.y;
	vec2 p = (gl_FragCoord.xy - .5 * taille) * pas;
	vec2 q = p - decal;
	float cr = cos(roulis), sr = sin(roulis);
	vec3 d = normalize(vec3(mat2(cr, sr, -sr, cr) * q, -${FOCALE.toFixed(1)}));
	vec2 fuite = p - souris;
	float pousse = exp(-dot(fuite, fuite) * 26.) * .085;
	vec3 vers = normalize(vec3(p + normalize(fuite + .0001) * pousse + elan, -${FOCALE.toFixed(1)}));
	vec3 col = ciel(normalize(lent * vers), pas / ${FOCALE.toFixed(1)});
	if (vie > 0.) {
		vec2 sens = normalize(vec2(-.92, -.39)), w = p - filante;
		float long_ = dot(w, -sens), cote = abs(dot(w, vec2(sens.y, -sens.x)));
		if (long_ > 0. && long_ < .5) col = mix(col, vec3(1., .96, .86), step(cote, pas * .7) * (1. - long_ * 2.) * vie);
	}
	if (comete.z > 0.) {
		vec2 sens = normalize(vec2(.9, -.28)), w = p - comete.xy;
		float long_ = dot(w, -sens), cote = abs(dot(w, vec2(sens.y, -sens.x)));
		float queue = step(0., long_) * exp(-long_ * 3.4) * smoothstep(.012 + long_ * .16, 0., cote) * (.55 + .7 * bruit(vec3(long_ * 26. - temps * 5., cote * 60., 2.)));
		col += mix(vec3(.55, .85, 1.), vec3(1., .86, .6), smoothstep(0., .3, long_)) * queue * comete.z * .75 * (.3 + .7 * monde);
		col = mix(col, vec3(1., .98, .9), step(length(w), pas * 1.9) * comete.z);
	}
	if (lune.z > 0. && lune.w < .5) poserLune(col, p);
	vec3 oeil = vec3(0., 0., loin);
	float b = dot(oeil, d), disc = b * b - loin * loin + 1.;
	vec3 soleil = normalize(vec3(-.6, .5, .62));
	float bordure = length(oeil - d * b);
	vec3 air = mix(vec3(.38, .66, 1.), sols[2], .35);
	if (disc <= 0.) {
		vec3 cote = normalize(oeil - d * b);
		float jour = clamp(dot(cote, soleil) * .75 + .43, 0., 1.);
		float halo = exp(-(bordure - 1.) * 15.) * .85 + exp(-(bordure - 1.) * 4.) * .16;
		col = mix(col, air, clamp(halo * jour * (1. - nuit * .5), 0., .92));
	} else {
		float t = -b - sqrt(disc);
		vec3 n = normalize(oeil + d * t);
		vec3 m = n * tourne;
		float grain = t * pas / ${FOCALE.toFixed(1)};
		float h = relief(m, grain);
		float ecart_ = mix(.012, .05, clamp((loin - 1.1) * .7, 0., 1.));
		vec3 cote = normalize(m + (soleil * tourne) * ecart_);
		bool mer = h < 126.;
		float glace = abs(asin(clamp(m.y, -1., 1.))) * 100. + (h - 128.) * .16;
		vec3 sol = rampe(h);
		if (glace > 126.) { sol = sols[7]; mer = false; }
		float pente = mer ? (bruit(vec3(m * 160.) + temps * .5) - .5) * 4. * step(loin, 1.6) : h - relief(cote, grain);
		float face = dot(n, soleil);
		float jour = smoothstep(-.12, .75, face);
		float force = jour * (1.02 + pente * mix(.03, .018, clamp(loin - 1.2, 0., 1.))) + .035;
		vec3 vu = sol * force;
		if (mer) { float miroir = max(0., dot(reflect(-soleil, n), -d)); vu += vec3(1., .94, .78) * (pow(miroir, 34.) * .62 + pow(miroir, 7.) * .13); }
		float tard = smoothstep(.2, -.1, face) * smoothstep(1.4, 1.9, loin);
		if (tard > 0. && !mer && h > 131. && glace < 118.) {
			vec3 rue = m * 44., ilot = abs(fract(rue) - .5);
			float amas = smoothstep(.46, .7, bruit(m * 5.6 + 70.)), feu = step(.87 - .43 * amas, hacher(floor(rue) + 5.)) * step(max(ilot.x, max(ilot.y, ilot.z)), .34);
			vu += vec3(1., .72, .34) * (feu * (.5 + .4 * amas) + amas * .05) * tard;
		}
		float pole = abs(m.y), tour_ = atan(m.x, m.z);
		float voilette = exp(-pow((pole - .9 - .025 * sin(tour_ * 5. + temps * .22)) * 24., 2.)) * (.3 + .9 * bruit(vec3(tour_ * 13., temps * .3, 3.)));
		vu += mix(vec3(.12, .95, .55), vec3(.6, .3, 1.), smoothstep(.89, .95, pole)) * voilette * (.1 + .62 * smoothstep(.55, -.1, face)) * smoothstep(1.4, 1.9, loin) * monde;
		float sombre = smoothstep(1.75, 1.32, loin);
		vec3 lune = mix(vec3(.2, .26, .5), fond * 2.4, .3);
		for (int i = 0; i < ${ZONES}; i++) {
			if (i >= nombre) break;
			float a = acos(clamp(dot(m, zones[i].xyz), -1., 1.));
			if (a > .43) continue;
			a += (bruit(m * 20. + float(i) * 9.) - .5) * .045;
			float dedans = 1. - smoothstep(.186, .186 + max(grain * 1.5, .002), a);
			float trait = 1. - smoothstep(0., max(grain * 1.6, .0035), abs(a - .19));
			float onde = fract(temps * .43 + float(i) * .37);
			float cercle = (1. - smoothstep(0., max(grain * 1.5, .006), abs(a - .19 - onde * .15))) * (1. - onde);
			float vise = teintes[i].a;
			vec3 teinte = teintes[i].rgb;
			lune = mix(lune, teinte, dedans * .62);
			float lumiere = max(jour, .62);
			float gris = dot(vu, vec3(.3, .5, .2));
			vu = mix(vu, teinte * (gris * 1.5 + .13), dedans * (.46 + .24 * zones[i].w + .2 * vise));
			vu += teinte * dedans * (.07 + .1 * vise) * lumiere;
			vec3 grille = m * 58.;
			vec3 lieu = floor(grille), coin = abs(fract(grille) - .5);
			float ville = step(.93 - .3 * zones[i].w, hacher(lieu)) * step(max(coin.x, max(coin.y, coin.z)), .3) * step(a, .17);
			vu += mix(teinte, vec3(1., .93, .74), .7) * ville * (.4 + .25 * sin(temps * 1.7 + hacher(lieu + 3.) * 40.)) * mix(.3, 1., smoothstep(1.4, 2.2, loin));
			vu = mix(vu, mix(teinte, vec3(1.), .35 + .4 * vise), trait * (.55 + .45 * vise) * lumiere);
			vu = mix(vu, teinte, cercle * (.45 + .4 * vise) * lumiere * vitesse);
		}
		float relief_ = dot(vu, vec3(.3, .5, .2));
		vec3 nocturne = lune * (relief_ * 1.02 + .075) * (1.16 - .38 * length(p));
		if (mer) nocturne = lune * (.2 + relief_ * .5 + pente * .06) * (1.16 - .38 * length(p));
		vu = mix(vu, nocturne, sombre * .93);
		float haut_ = smoothstep(1.28, 1.95, loin);
		if (haut_ > 0.) {
			vec3 plus = normalize(m + (vec3(0., 0., 1.) * tourne) * .02);
			float nuee = lire(plus, -derive).y + (couches(plus * 21. + derive * 3.) - .47) * 150.;
			float ombre = lire(normalize(m + (soleil * tourne) * .03), -derive).y;
			vu *= 1. - clamp(ombre / 255., 0., 1.) * .34 * haut_;
			vu = mix(vu, vec3(.96, .96, 1.) * (jour * 1.02 + .045), clamp(nuee * .0058, 0., .92) * haut_);
		}
		float bord = pow(clamp(bordure, 0., 1.), 5.);
		vu = mix(vu, air, bord * (.14 + .62 * jour) * mix(.35, 1., clamp(loin - 1.2, 0., 1.)));
		vu *= 1. - nuit * (.5 + .28 * length(p));
		float net = clamp((1. - bordure) / (pas * loin / ${FOCALE.toFixed(1)}) + .5, 0., 1.);
		col = mix(mix(col, air, .4), vu, net);
	}
	if (lune.z > 0. && lune.w > .5) poserLune(col, p);
	for (int i = 0; i < 3; i++) {
		if (engins[i].z < .5) continue;
		vec2 e = abs(p - engins[i].xy) / pas;
		vec3 metal = vec3(.92, .94, 1.);
		if (i == 0) {
			if (e.x < 1.6 && e.y < 1.1 || e.x < 6.4 && e.y < .55) col = metal;
			else if (e.y < 3.1 && e.x > 2.6 && e.x < 6.4 && e.y > .55) col = mod(floor(e.x), 2.) < 1. ? vec3(.24, .43, .82) : vec3(.86, .62, .26);
			if (length(e) < 1. && sin(temps * 4.) > .4) col = vec3(1., .3, .24);
		} else if (e.x < .8 && e.y < .8) col = metal;
		else if (e.y < .6 && e.x < 2.7) col = vec3(.34, .52, .9);
	}
	if (voile > 0.) {
		float r = length(p), angle = atan(p.y, p.x);
		float vol = couches(vec3(cos(angle) * 2.2, sin(angle) * 2.2, log(r + .05) * 1.7 - passage * 5.) * 1.7);
		float blanc = smoothstep(1.02 - voile * 1.1, 1.24 - voile * 1.05, vol + r * .16);
		col = mix(col, mix(vec3(.84, .84, .95), accent, .08 + r * .1), blanc);
	}
	col = mix(col, fond, clarte);
	float niveaux = 26.;
	col = floor(col * niveaux + trame(gl_FragCoord.xy)) / niveaux;
	gl_FragColor = vec4(col, 1.);
}`;

const SOLS = [
	[[8, 26, 74], [20, 78, 140], [58, 150, 178], [206, 190, 136], [74, 138, 66], [38, 92, 52], [124, 104, 84], [240, 244, 248]],
	[[62, 30, 18], [112, 58, 26], [164, 96, 40], [222, 178, 104], [206, 146, 66], [160, 96, 44], [110, 66, 40], [252, 232, 190]],
	[[22, 52, 92], [62, 118, 168], [130, 190, 218], [196, 226, 238], [168, 204, 224], [128, 168, 200], [104, 132, 170], [250, 253, 255]],
	[[150, 34, 8], [226, 84, 14], [252, 164, 46], [92, 44, 38], [66, 34, 34], [46, 28, 32], [88, 70, 72], [186, 170, 166]],
	[[34, 16, 74], [74, 40, 136], [136, 84, 190], [236, 176, 210], [184, 104, 170], [124, 62, 138], [92, 60, 112], [250, 226, 246]]
];
const VITESSES = [.11, .3, 0, .045];

function sculpter() {
	const hasard = (x, y, z) => (melange((Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647)) >>> 0) & 0xffff) / 65535;
	const bruit = (x, y, z) => {
		const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z);
		let u = x - a, v = y - b, w = z - c, s = 0;
		u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
		for (let i = 0; i < 8; i++) s += hasard(a + (i & 1), b + (i >> 1 & 1), c + (i >> 2)) * (i & 1 ? u : 1 - u) * (i & 2 ? v : 1 - v) * (i & 4 ? w : 1 - w);
		return s;
	};
	const couches = (x, y, z, n) => {
		let s = 0, f = .5;
		for (let i = 0; i < n; i++) { s += bruit(x, y, z) * f; x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; z = z * 2.03 + 3.1; f *= .5; }
		return s;
	};
	const pixels = new Uint8Array(LARGE * HAUT * 4);
	for (let j = 0; j < HAUT; j++) {
		const lat = (j + .5) / HAUT * Math.PI - Math.PI / 2;
		for (let i = 0; i < LARGE; i++) {
			const lon = i / LARGE * TAU, x = Math.cos(lat) * Math.cos(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon), k = (j * LARGE + i) * 4;
			pixels[k] = borne((couches(x * 1.9 + 7, y * 1.9 + 3, z * 1.9 + 9, 6) - .485) * 560 + 126, 0, 255);
			pixels[k + 3] = borne((couches(x * 2.6 + 31, y * 6.4 + 17, z * 2.6 + 23, 5) - .54) * 900, 0, 255);
		}
	}
	return pixels;
}

const rgb = (hexa) => [1, 3, 5].map((i) => parseInt(hexa.slice(i, i + 2), 16) / 255);
const vecteur = (lon, lat) => [Math.cos(lat) * Math.sin(lon), -Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
const mult = (a, b) => [0, 3, 6].flatMap((i) => [0, 1, 2].map((j) => a[i] * b[j] + a[i + 1] * b[j + 3] + a[i + 2] * b[j + 6]));
const autourY = (a) => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
const autourX = (a) => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
const appliquer = (m, v) => [0, 3, 6].map((i) => m[i] * v[0] + m[i + 1] * v[1] + m[i + 2] * v[2]);
const colonnes = (m) => new Float32Array([m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]);
const proche = (de, vers) => de + ((vers - de + Math.PI) % TAU + TAU) % TAU - Math.PI;

let gl, prog, salle, toile, lieux = {}, pieces = {}, zones = [], pret = false, pixel = 3;
let couleurs = { fond: [0, 0, 0], clair: [1, 1, 1], accent: [1, .7, .3], monde: 1 };
let reglages = { planete: 0, vitesse: 0, sens: 0, etoiles: 0, filantes: 0, decor: 0 };
const cam = { lon: 0, lat: .18, loin: 9, dx: 0, dy: 0, nuit: 0, voile: 0, roulis: .3, clarte: 1, prof: DEHORS, lacet: 0 };
const HAUT_SALLE = .3;
const elan = { lon: 0, lat: 0 };
const souris = { x: 9, y: 9, vx: 9, vy: 9 };
let but = "", libre = true, voyage = null, derive = 0, passage = 0, demande = true, dernier = 0, filante = { x: 0, y: 0, vie: 0, dans: 3 }, comete = { x: 0, y: 0, vie: 0, dans: 9 }, orbite = 2.2;
const ecoutes = new Set();

const aspect = () => innerWidth / innerHeight;
const etroit = () => innerWidth < 820;

const POSES = {
	accueil: () => etroit() ? { loin: 3.5, dx: .12, dy: .74, nuit: 0, roulis: .3, libre: true } : { loin: 2.98, dx: Math.min(.76, aspect() * .43), dy: -.05, nuit: 0, roulis: .3, libre: true },
	horizon: () => ({ loin: 1.75, dx: .1, dy: -2.1, nuit: .28, roulis: .3, libre: true }),
	cote: () => ({ loin: 2.1, dx: -aspect() * .98, dy: -.5, nuit: .3, roulis: .2, libre: true }),
	ombre: () => ({ loin: 1.9, dx: aspect() * .9, dy: 1.25, nuit: .5, roulis: .5, libre: true }),
	petit: () => ({ loin: 7.6, dx: aspect() * .8, dy: .24, nuit: 0, roulis: .3, libre: true }),
	librairie: (part = 0, cote = 0) => ({ loin: 5.2 - part * .7, dx: cote * -.075, dy: HAUT_SALLE + .02, nuit: 0, roulis: .3, prof: Math.log(15.3 - part * 3.6), lacet: cote * .05, libre: true })
};

function compiler(genre, texte) {
	const s = gl.createShader(genre);
	gl.shaderSource(s, texte);
	gl.compileShader(s);
	if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
	return s;
}

function assembler(texte, ou) {
	const p = gl.createProgram();
	gl.attachShader(p, compiler(gl.VERTEX_SHADER, SOMMET));
	gl.attachShader(p, compiler(gl.FRAGMENT_SHADER, texte));
	gl.bindAttribLocation(p, 0, "coin");
	gl.linkProgram(p);
	if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "programme");
	for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
		const nom = gl.getActiveUniform(p, i).name;
		ou[nom.replace("[0]", "")] = gl.getUniformLocation(p, nom);
	}
	return p;
}

function preparer() {
	prog = assembler(PEINTURE, lieux = {});
	salle = assembler(SALLE, pieces = {});
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
	gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
	gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
	gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, LARGE, HAUT, 0, gl.RGBA, gl.UNSIGNED_BYTE, sculpter());
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
}

function mesurer() {
	toile.width = Math.ceil(innerWidth / pixel);
	toile.height = Math.ceil(innerHeight / pixel);
	demande = true;
}

function placer(rayon, penche, tour) {
	const x = Math.cos(tour) * rayon, w = Math.sin(tour) * rayon, y = w * Math.sin(penche), z = w * Math.cos(penche), p = cam.loin - z;
	if (p < .3) return null;
	const c = Math.cos(cam.roulis), s = Math.sin(cam.roulis), a = x * FOCALE / p, b = y * FOCALE / p;
	const cache = z < 0 && Math.hypot(a, b) < FOCALE / Math.sqrt(Math.max(.01, cam.loin * cam.loin - 1));
	return { x: c * a + s * b + cam.dx + souris.vx * .012, y: c * b - s * a + cam.dy + souris.vy * .012, r: FOCALE / p, devant: z > 0, cache };
}

const rotation = () => mult(autourX(cam.lat), autourY(-cam.lon));

function dessiner(t) {
	const u1 = (n, v) => gl.uniform1f(lieux[n], v), u2 = (n, a, b) => gl.uniform2f(lieux[n], a, b);
	const r = rotation();
	const positions = new Float32Array(ZONES * 4), teintes = new Float32Array(ZONES * 4);
	zones.forEach((z, i) => { positions.set([...z.v, z.part], i * 4); teintes.set([...z.teinte, z.vise], i * 4); });
	const vivant = reglages.decor === 0 && cam.loin > 1.6, l = vivant && placer(1.9, .34, orbite), objets = new Float32Array(9);
	if (vivant) [[1.34, -.5, orbite * 6.1 + 1], [1.24, 1.1, orbite * 8.3], [1.43, .15, 4 - orbite * 7.2]].forEach(([a, b, c], i) => { const o = placer(a, b, c); if (o && !o.cache) objets.set([o.x, o.y, 1], i * 3); });
	gl.disable(gl.BLEND);
	gl.useProgram(prog);
	gl.viewport(0, 0, toile.width, toile.height);
	gl.uniform4f(lieux.lune, l ? l.x : 0, l ? l.y : 0, l ? l.r * .17 : 0, l && l.devant ? 1 : 0);
	gl.uniform4f(lieux.comete, comete.x, comete.y, vivant ? Math.min(1, comete.vie * 2) : 0, 0);
	gl.uniform3fv(lieux.engins, objets);
	u2("taille", toile.width, toile.height);
	u2("decal", cam.dx + souris.vx * .012, cam.dy + souris.vy * .012);
	u2("souris", souris.vx, souris.vy);
	u2("elan", souris.vx * .004, souris.vy * .004);
	u2("filante", filante.x, filante.y);
	u1("vie", filante.vie);
	u1("temps", t % 3600);
	u1("loin", cam.loin);
	u1("nuit", cam.nuit);
	u1("voile", cam.voile);
	u1("passage", passage);
	u1("roulis", cam.roulis);
	u1("clarte", cam.clarte);
	u1("derive", derive);
	u1("monde", couleurs.monde);
	u1("vitesse", calme() ? 0 : 1);
	u1("densite", reglages.decor === 2 ? 2 : [.9, .78, .955][reglages.etoiles] || .9);
	gl.uniformMatrix3fv(lieux.tourne, false, colonnes(r));
	gl.uniformMatrix3fv(lieux.lent, false, colonnes(mult(autourY(cam.lon * .16), autourX(-cam.lat * .3))));
	gl.uniform3fv(lieux.sols, new Float32Array(SOLS[reglages.planete].flat().map((v) => v / 255)));
	gl.uniform3fv(lieux.fond, couleurs.fond);
	gl.uniform3fv(lieux.clair, couleurs.clair);
	gl.uniform3fv(lieux.accent, couleurs.accent);
	gl.uniform4fv(lieux.zones, positions);
	gl.uniform4fv(lieux.teintes, teintes);
	gl.uniform1i(lieux.nombre, zones.length);
	gl.uniform1i(lieux.carte, 0);
	gl.drawArrays(gl.TRIANGLES, 0, 3);
	if (cam.prof > DEHORS - .1) return;
	gl.enable(gl.BLEND);
	gl.useProgram(salle);
	gl.uniform2f(pieces.taille, toile.width, toile.height);
	gl.uniform2f(pieces.regard, souris.vx, souris.vy);
	gl.uniform1f(pieces.temps, calme() ? 0 : t % 3600);
	gl.uniform1f(pieces.jour, 1 - couleurs.monde);
	gl.uniform1f(pieces.z, 16 - Math.exp(cam.prof));
	gl.uniform1f(pieces.lacet, cam.lacet);
	gl.uniform1f(pieces.haut, HAUT_SALLE);
	gl.uniform3fv(pieces.accent, couleurs.accent);
	gl.drawArrays(gl.TRIANGLES, 0, 3);
}

function avancer(dt) {
	const suite = 1 - Math.exp(-dt * 9);
	souris.vx += (souris.x - souris.vx) * suite;
	souris.vy += (souris.y - souris.vy) * suite;
	if (voyage) {
		voyage.t = Math.min(1, voyage.t + dt / voyage.duree);
		const e = voyage.courbe(voyage.t);
		for (const c in voyage.vers) cam[c] = voyage.de[c] + (voyage.vers[c] - voyage.de[c]) * (c === "loin" ? voyage.zoom(voyage.t) : e);
		if (voyage.nuages) {
			const passe = voyage.nuages;
			cam.voile = Math.max(0, 1 - Math.abs(voyage.t - passe) / .2) ** 1.4;
			passage += dt * (voyage.sens || 1) * (1 + cam.voile * 2.4);
		} else cam.voile *= Math.exp(-dt * 8);
		if (voyage.t >= 1) {
			const fini = voyage.fini;
			voyage = null;
			cam.voile = 0;
			fini && fini();
		}
	} else if (libre && !tenu) {
		const v = calme() ? 0 : VITESSES[reglages.vitesse] * (reglages.sens ? 1 : -1);
		cam.lon += (v + elan.lon) * dt;
		cam.lat = borne(cam.lat + elan.lat * dt, -1.1, 1.1);
		if (!elan.lat) cam.lat += (.18 - cam.lat) * (1 - Math.exp(-dt * .5));
	}
	if (!tenu) {
		elan.lon *= Math.exp(-dt * 1.25);
		elan.lat *= Math.exp(-dt * 2.4);
		if (Math.abs(elan.lon) < .004) elan.lon = 0;
		if (Math.abs(elan.lat) < .004) elan.lat = 0;
	}
	if (!calme()) { derive += dt * .012; orbite += dt * .05; }
	if (comete.vie > 0) { comete.x += dt * .16; comete.y -= dt * .05; comete.vie -= dt * .075; }
	else if (!calme() && !reglages.filantes && reglages.decor !== 2 && (comete.dans -= dt) < 0) comete = { x: -aspect() * (.2 + Math.random() * .9), y: .35 + Math.random() * .5, vie: 1, dans: 26 + Math.random() * 30 };
	zones.forEach((z) => { z.vise += (z.vers - z.vise) * suite; });
	if (filante.vie > 0) { filante.x += dt * 1.9 * .92; filante.y -= dt * 1.9 * .39; filante.vie -= dt * 1.1; }
	else if (!calme() && !reglages.filantes && reglages.decor !== 2 && (filante.dans -= dt) < 0)
		filante = { x: -aspect() + Math.random() * aspect() * 1.4, y: .3 + Math.random() * .7, vie: 1, dans: 4 + Math.random() * 6 };
}

let tenu = false, saute = 0, endormi = false;
let lent = 0;

function soulager(ecart) {
	lent = ecart > .03 && ecart < .16 ? lent + 1 : Math.max(0, lent - 2);
	if (lent < 24 || pixel > 5) return;
	lent = 0;
	pixel++;
	mesurer();
}

function image(ms) {
	requestAnimationFrame(image);
	const t = ms / 1000, dt = Math.min(.05, t - dernier);
	const bouge = voyage || tenu || elan.lon || elan.lat;
	if (bouge) soulager(t - dernier);
	if (!pret || document.hidden || (endormi && !voyage)) { dernier = t; return; }
	if (!bouge && !demande && (calme() || saute++ % 2)) return;
	dernier = t;
	demande = false;
	avancer(dt);
	dessiner(t);
	ecoutes.forEach((f) => f());
	if (zones.some((z) => Math.abs(z.vers - z.vise) > .01) || Math.abs(souris.x - souris.vx) > .002) demande = true;
}

const lissee = (x) => x * x * x * (x * (x * 6 - 15) + 10);
const envol = (x) => x * x * (3 - 2 * x);
const plonge = (x) => 1 - (1 - x) ** 3.2;

function partir(vers, duree, options = {}) {
	const cible = { ...vers };
	libre = !!cible.libre;
	delete cible.libre;
	if ("lon" in cible) cible.lon = proche(cam.lon, cible.lon);
	if (!("prof" in cible)) { cible.prof = DEHORS; cible.lacet = 0; }
	elan.lon = elan.lat = 0;
	voyage = { de: { ...cam }, vers: { ...cible, clarte: 0 }, t: 0, duree: calme() ? .001 : duree * douceur(), courbe: lissee, zoom: lissee, ...options };
	demande = true;
}

export const monde = {
	demarrer(canvas) {
		toile = canvas;
		pixel = innerWidth * innerHeight > 2600000 ? 4 : 3;
		try {
			gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" });
			if (!gl) return false;
			preparer();
		} catch (e) {
			console.warn(e.message);
			return false;
		}
		pret = true;
		mesurer();
		addEventListener("resize", mesurer);
		canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); pret = false; });
		canvas.addEventListener("webglcontextrestored", () => { preparer(); pret = true; demande = true; });
		addEventListener("pointermove", (e) => {
			souris.x = (e.clientX * 2 - innerWidth) / innerHeight;
			souris.y = (innerHeight - e.clientY * 2) / innerHeight;
			demande = true;
		}, { passive: true });
		document.documentElement.addEventListener("pointerleave", () => { souris.x = souris.y = 0; });
		requestAnimationFrame(image);
		return true;
	},
	pret: () => pret,
	regler(r, p) {
		reglages = r;
		const clair = rgb(p.fond).reduce((a, b) => a + b) > 1.5;
		couleurs = { fond: rgb(p.fond), clair: rgb(p.clair), accent: rgb(p.accent), monde: clair ? 0 : 1 };
		demande = true;
	},
	poserZones(liste) {
		zones = liste.slice(0, ZONES).map((z) => ({ ...z, v: vecteur(z.lon, z.lat), teinte: rgb(z.couleur), vise: zones.find((a) => a.id === z.id)?.vise || 0, vers: 0 }));
		demande = true;
	},
	viser(id) { zones.forEach((z) => { z.vers = z.id === id ? 1 : 0; }); demande = true; },
	ecouter(f) { ecoutes.add(f); return () => ecoutes.delete(f); },
	aller(nom, duree = 1.3) { partir(POSES[nom](), cam.prof < DEHORS - 1 ? 1.9 : duree); },
	entrer(part, cote) {
		const dehors = cam.prof > 2.8, sol = monde.auSol();
		partir(POSES.librairie(part, cote), dehors ? 3 : .9, dehors ? { courbe: envol, ...(sol ? { nuages: .3, sens: -1 } : {}) } : {});
		return dehors && !calme();
	},
	cadrer(id) {
		const z = zones.find((x) => x.id === id);
		if (z) partir({ ...POSES.accueil(), lon: z.lon + .34, lat: borne(z.lat * .7, -.5, .5) }, 1.9);
	},
	plonger(id, fini) {
		const z = zones.find((x) => x.id === id);
		if (!z) return fini && fini();
		partir({ lon: z.lon, lat: z.lat, loin: 1.34, dx: 0, dy: 0, nuit: .12, roulis: 0 }, 2.2, { zoom: (x) => plonge(x * x * (3 - 2 * x)), nuages: .47, fini });
		but = id;
	},
	survoler(id, x, y, loin, duree = 1) {
		const z = zones.find((a) => a.id === id);
		if (z) partir({ lon: z.lon + x / Math.cos(z.lat), lat: z.lat + y, loin, dx: 0, dy: 0, nuit: .12, roulis: 0 }, duree);
	},
	remonter(nom, fini) { partir(POSES[nom](), 1.7, { nuages: .4, sens: -1, fini }); },
	poser(nom, fini) { monde.auSol() ? monde.remonter(nom, fini) : monde.aller(nom); },
	montrer(id) {
		const z = zones.find((x) => x.id === id);
		if (!z) return;
		partir({ ...POSES.accueil(), lon: z.lon + (etroit() ? 0 : .12), lat: z.lat * .8 + .06, libre: false }, .9);
	},
	relacher() { libre = true; },
	dormir(oui) { endormi = oui; demande = true; },
	plongeVers: (id) => !!voyage && but === id && voyage.vers.loin < 1.5,
	arrive(f) { voyage ? voyage.fini = f : f(); },
	auSol: () => cam.loin < 1.5 && !libre,
	projeter(id) {
		const z = zones.find((a) => a.id === id);
		if (!z) return null;
		const v = appliquer(rotation(), z.v), p = cam.loin - v[2], c = Math.cos(cam.roulis), s = Math.sin(cam.roulis);
		const x = v[0] * FOCALE / p, y = v[1] * FOCALE / p;
		const px = c * x + s * y + cam.dx, py = -s * x + c * y + cam.dy;
		return { x: innerWidth / 2 + px * innerHeight / 2, y: innerHeight / 2 - py * innerHeight / 2, devant: v[2] - 1 / cam.loin };
	},
	toucher(cx, cy) {
		const x = (cx * 2 - innerWidth) / innerHeight - cam.dx, y = (innerHeight - cy * 2) / innerHeight - cam.dy, c = Math.cos(cam.roulis), s = Math.sin(cam.roulis);
		const l = Math.hypot(x, y, FOCALE), d = [(c * x - s * y) / l, (s * x + c * y) / l, -FOCALE / l];
		const b = cam.loin * d[2], disc = b * b - cam.loin * cam.loin + 1;
		if (disc <= 0) return null;
		const k = -b - Math.sqrt(disc), v = [d[0] * k, d[1] * k, cam.loin + d[2] * k], r = rotation();
		const m = [0, 1, 2].map((i) => r[i] * v[0] + r[i + 3] * v[1] + r[i + 6] * v[2]);
		let mieux = null, angle = 9;
		zones.forEach((z) => { const a = Math.acos(borne(m[0] * z.v[0] + m[1] * z.v[1] + m[2] * z.v[2], -1, 1)); if (a < angle) { angle = a; mieux = z; } });
		return { zone: mieux && mieux.id, angle };
	},
	tenir() { tenu = true; elan.lon = elan.lat = 0; demande = true; },
	tirer(dx, dy, dt) {
		const pas = 2 / innerHeight * (cam.loin - 1) / FOCALE * 1.15;
		const ecarts = { lon: -dx * pas, lat: borne(cam.lat + dy * pas, -1.1, 1.1) - cam.lat };
		for (const c in ecarts) {
			cam[c] += ecarts[c];
			if (!voyage || !libre || !(c in voyage.vers)) continue;
			voyage.de[c] += ecarts[c];
			voyage.vers[c] += ecarts[c];
		}
		if (dt > 0) { elan.lon = elan.lon * .6 - dx * pas / dt * .4; elan.lat = elan.lat * .6 + dy * pas / dt * .4; }
		demande = true;
	},
	lacher() { tenu = false; elan.lon = borne(elan.lon, -9, 9); elan.lat = borne(elan.lat, -4, 4); demande = true; },
	pousser(sens) { elan.lon = borne(elan.lon - sens * 1.4, -7, 7); demande = true; },
	redessiner() { demande = true; }
};
