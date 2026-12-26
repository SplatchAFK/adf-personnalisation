import { borne, melange, calme, douceur } from "./outils.js";

const TAU = Math.PI * 2;
const LARGE = 256, HAUT = 128, ZONES = 512, FOCALE = 2.4, BOULES = 18;

const SOMMET = `attribute vec2 coin; void main(){ gl_Position = vec4(coin, 0., 1.); }`;

const BRUITS = `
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
`;

const CIEL = `
precision highp float;
uniform vec2 taille, souris, elan;
uniform float temps, densite, plein;
uniform mat3 lent;
uniform vec3 fond, clair;
${BRUITS}
void main(){
	float pas = 2. / taille.y;
	vec2 p = (gl_FragCoord.xy - .5 * taille) * pas, fuite = p - souris;
	vec3 d = normalize(lent * normalize(vec3(p + normalize(fuite + .0001) * exp(-dot(fuite, fuite) * 26.) * .06 + elan, -${FOCALE.toFixed(1)})));
	pas /= ${FOCALE.toFixed(1)};
	float brume = couches(d * 2.1 + 3.), axe = d.y * .8 + d.x * .5 + (brume - .5) * .7, ruban = exp(-axe * axe * 9.);
	vec3 c = fond * mix(.55, 1., plein);
	c += (1. - plein) * mix(vec3(.17, .16, .3), vec3(.3, .25, .27), ruban) * ruban * (.03 + .3 * brume * brume);
	c -= plein * vec3(.07, .08, .1) * ruban * brume;
	vec2 t = vec2(atan(d.x, -d.z) / 3.1415927, asin(clamp(d.y, -1., 1.)) / 1.5707963);
	float large_ = sqrt(max(.05, 1. - d.y * d.y));
	for (int k = 0; k < 3; k++) {
		float n = k == 0 ? 34. : k == 1 ? 78. : 150.;
		vec2 g = t * n, cote = floor(g);
		float r = hacher(vec3(cote, 7. + float(k)));
		if (r > densite - ruban * (k == 2 ? .16 : .03) + (k == 2 ? .05 : 0.)) {
			vec2 centre = cote + .2 + .6 * vec2(hacher(vec3(cote, 3.)), hacher(vec3(cote, 5.)));
			vec2 e = abs(g - centre) * vec2(3.1415927 * large_, 1.5707963) / n / pas;
			float sort = hacher(vec3(cote, 11.)), bat = .62 + .38 * sin(temps * (.6 + sort * 2.4) + sort * 40.);
			float croix = k == 0 && sort > .86 ? step(min(e.x, e.y), .55) * step(max(e.x, e.y), sort > .95 ? 2.7 : 1.7) * .5 : 0.;
			vec3 ton = plein > .5 ? mix(fond, clair, .55) : sort < .16 ? vec3(.6, .76, 1.) : sort < .3 ? vec3(1., .84, .66) : clair;
			c = mix(c, ton, (step(max(e.x, e.y), .62) * (k == 0 ? .95 : k == 1 ? .45 : .28) + croix) * bat);
		}
	}
	gl_FragColor = vec4(c, 1.);
}`;

const PEINTURE = `
precision highp float;
uniform vec2 taille, decal, filante;
uniform float temps, loin, nuit, voile, roulis, derive, passage, vitesse, vie, clarte;
uniform vec4 comete;
uniform mat3 tourne;
uniform sampler2D carte, voute;
uniform vec3 sols[8];
uniform vec3 fond, accent;
uniform sampler2D voisins, donnees;
uniform float nombre, menue, vaste;
uniform vec4 boules[${BOULES}];
uniform vec3 rayons[${BOULES}], peints[${BOULES}], peau1, peau2, anneau, teinteAnneau;
uniform float combien, habit, enPlace, portee, tendu, tour;
uniform vec2 cadrage;
uniform sampler2D portrait, tenture;

${BRUITS}
vec2 lire(vec3 n, float glisse){
	float lon = atan(n.x, n.z) + glisse, lat = -asin(clamp(n.y, -1., 1.));
	return texture2D(carte, vec2(lon / 6.2831853, (lat + 1.5707963) / 3.1415927)).ra * 255.;
}
vec4 fiche(float i, float rang){ return texture2D(donnees, vec2((i + .5) / ${ZONES}., (rang + .5) / 4.)); }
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
vec3 vetir(vec3 m){
	float lon = atan(m.x, m.z), k = 0.;
	if (habit > 4.5) { vec4 i = texture2D(portrait, vec2(.5 + m.x * (m.z < 0. ? -.5 : .5), .5 + m.y * .5)); return mix(peau1, i.rgb, i.a); }
	if (habit > 3.5) k = mod(floor(lon * 3.8197) + floor(asin(clamp(m.y, -1., 1.)) * 3.8197), 2.);
	else if (habit > 2.5) k = smoothstep(-.12, .12, sin(lon * 10.));
	else if (habit > 1.5) k = smoothstep(.5, .54, couches(m * 2.6 + 5.));
	return mix(peau1, peau2, k);
}
float pieces(vec3 o, vec3 v, float limite, float ample, out vec3 n, out vec3 teinte){
	float mieux = limite;
	n = vec3(0., 0., 1.);
	teinte = vec3(0.);
	for (int i = 0; i < ${BOULES}; i++) {
		if (float(i) >= combien) break;
		vec3 r = rayons[i] * ample;
		float c = cos(boules[i].w), s = sin(boules[i].w);
		vec3 p = o - boules[i].xyz * mix(.7, 1., ample), w = v;
		p.xy = vec2(c * p.x + s * p.y, c * p.y - s * p.x);
		w.xy = vec2(c * w.x + s * w.y, c * w.y - s * w.x);
		p /= r; w /= r;
		float a = dot(w, w), b = dot(p, w), e = b * b - a * (dot(p, p) - 1.);
		if (e < 0.) continue;
		float t = (-b - sqrt(e)) / a;
		if (t <= 0. || t >= mieux) continue;
		mieux = t;
		vec3 q = (p + w * t) / r;
		q.xy = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
		n = normalize(q);
		teinte = peints[i];
	}
	return mieux;
}
float trame(vec2 p){
	vec2 a = mod(floor(p), 2.), b = mod(floor(p / 2.), 2.);
	return (mod(a.x * 2. + a.y * 3., 4.) * 4. + mod(b.x * 2. + b.y * 3., 4.) + .5) / 16.;
}
void main(){
	float pas = 2. / taille.y;
	vec2 p = (gl_FragCoord.xy - .5 * taille) * pas;
	vec2 q = p - decal;
	float cr = cos(roulis), sr = sin(roulis);
	vec3 d = normalize(vec3(mat2(cr, sr, -sr, cr) * q, -${FOCALE.toFixed(1)}));
	vec3 col = texture2D(voute, gl_FragCoord.xy / taille).rgb;
	if (tendu > 0.) col = mix(col, texture2D(tenture, .5 + (gl_FragCoord.xy / taille - .5) * cadrage).rgb, tendu);
	if (vie > 0.) {
		vec2 sens = normalize(vec2(-.92, -.39)), w = p - filante;
		float long_ = dot(w, -sens), cote = abs(dot(w, vec2(sens.y, -sens.x)));
		if (long_ > 0. && long_ < .5) col = mix(col, vec3(1., .96, .86), step(cote, pas * .7) * (1. - long_ * 2.) * vie);
	}
	if (comete.z > 0.) {
		vec2 sens = normalize(vec2(.9, -.28)), w = p - comete.xy;
		float long_ = dot(w, -sens), cote = abs(dot(w, vec2(sens.y, -sens.x)));
		float queue = step(0., long_) * exp(-long_ * 3.4) * smoothstep(.012 + long_ * .16, 0., cote) * (.55 + .7 * bruit(vec3(long_ * 26. - temps * 5., cote * 60., 2.)));
		col = mix(col, mix(vec3(.55, .85, 1.), vec3(1., .86, .6), smoothstep(0., .3, long_)), min(1., queue * comete.z * .6));
		col = mix(col, vec3(1., .98, .9), step(length(w), pas * 1.9) * comete.z);
	}
	vec3 oeil = vec3(0., 0., loin);
	float b = dot(oeil, d), disc = b * b - loin * loin + 1.;
	vec3 soleil = normalize(vec3(-.6, .5, .62));
	float bordure = length(oeil - d * b);
	vec3 air = mix(vec3(.38, .66, 1.), sols[2], .35), derriere = col, marque = vec3(0.);
	float ample = smoothstep(1.5, 2.2, loin), absent = enPlace * ample, marquee = 0.;
	if (habit > .5) air = mix(air, peau1, .6);
	if (disc <= 0.) {
		vec3 cote = normalize(oeil - d * b);
		float jour = clamp(dot(cote, soleil) * .75 + .43, 0., 1.);
		float halo = exp(-(bordure - 1.) * 15.) * .85 + exp(-(bordure - 1.) * 4.) * .16;
		if (habit > .5 || combien > 0.) halo *= .45;
		col = mix(col, air, clamp(halo * jour * (1. - nuit * .5), 0., .92));
	} else {
		float t = -b - sqrt(disc);
		vec3 n = normalize(oeil + d * t);
		vec3 m = n * tourne;
		float grain = t * pas / ${FOCALE.toFixed(1)};
		float h = relief(m, grain);
		float ecart_ = mix(.012, .05, clamp((loin - 1.1) * .7, 0., 1.));
		vec3 cote = normalize(m + (soleil * tourne) * ecart_);
		bool mer = h < 126. && habit < .5;
		float glace = abs(asin(clamp(m.y, -1., 1.))) * 100. + (h - 128.) * .16;
		vec3 sol = rampe(h);
		if (habit > .5) sol = vetir(m);
		else if (glace > 126.) { sol = sols[7]; mer = false; }
		float pente = mer ? (bruit(vec3(m * 160.) + temps * .5) - .5) * 4. * step(loin, 1.6) : h - relief(cote, grain);
		if (habit > .5) pente *= .22;
		float face = dot(n, soleil);
		float jour = smoothstep(-.12, .75, face);
		float force = jour * (1.02 + pente * mix(.03, .018, clamp(loin - 1.2, 0., 1.))) + .035;
		vec3 vu = sol * force;
		if (mer) { float miroir = max(0., dot(reflect(-soleil, n), -d)); vu += vec3(1., .94, .78) * (pow(miroir, 34.) * .62 + pow(miroir, 7.) * .13); }
		float pole = abs(m.y), tour_ = atan(m.x, m.z);
		float voilette = exp(-pow((pole - .9 - .025 * sin(tour_ * 5. + temps * .22)) * 24., 2.)) * (.3 + .9 * bruit(vec3(tour_ * 13., temps * .3, 3.)));
		vu += mix(vec3(.12, .95, .55), vec3(.6, .3, 1.), smoothstep(.89, .95, pole)) * voilette * (.1 + .62 * smoothstep(.55, -.1, face)) * smoothstep(1.4, 1.9, loin) * (habit > .5 ? 0. : 1.);
		float sombre = smoothstep(1.75, 1.32, loin);
		vec3 lune = mix(vec3(.2, .26, .5), min(fond, vec3(.14)) * 2.4, .3);
		if (nombre > 0.) {
			vec4 lu = texture2D(voisins, vec2(atan(m.x, m.z) / 6.2831853, (-asin(clamp(m.y, -1., 1.)) + 1.5707963) / 3.1415927));
			float i = floor(lu.r * 255. + .5) + floor(lu.g * 255. + .5) * 256.;
			vec4 place = fiche(i, 0.), peint = fiche(i, 1.);
			float lon = dot(place.rg, vec2(65280., 255.)) / 65535. * 6.2831853, lat = (dot(place.ba, vec2(65280., 255.)) / 65535. - .5) * 3.1415927;
			vec3 centre = vec3(cos(lat) * sin(lon), -sin(lat), cos(lat) * cos(lon)), teinte = peint.rgb;
			float vise = peint.a, menu = smoothstep(1.36, 2.1, loin), large = mix(vaste, menue, menu) * (1. + .3 * vise * menu), taille_ = large / .19;
			float a = length(m - centre);
			if (a < large * 2.3) {
				a += (bruit(m * 20. / taille_ + i * 9.) - .5) * .045 * taille_;
				float dedans = 1. - smoothstep(large * .98, large * .98 + max(grain * 1.5, .002), a);
				float trait = 1. - smoothstep(0., max(grain * 1.6, .0035), abs(a - large));
				float onde = fract(temps * .43 + i * .37);
				float cercle = (1. - smoothstep(0., max(grain * 1.5, .006), abs(a - large - onde * mix(.12, .8, menu) * large))) * (1. - onde);
				lune = mix(lune, teinte, dedans * .62);
				float lumiere = max(jour, .62);
				float gris = dot(vu, vec3(.3, .5, .2));
				vu = mix(vu, teinte * (gris * 1.5 + .13 + .22 * menu), dedans * (.46 + .22 * menu + .22 * fiche(i, 2.).r + .1 * vise));
				vu += teinte * dedans * (.07 + .1 * vise) * lumiere;
				vu = mix(vu, mix(teinte, vec3(1.), .35 + .4 * vise), trait * (.55 + .45 * vise) * lumiere);
				vu = mix(vu, teinte, cercle * (.45 + .4 * vise) * lumiere * vitesse);
				marque = mix(teinte, vec3(1.), trait * .5);
				marquee = max(dedans * .85, trait);
			}
		}
		float relief_ = dot(vu, vec3(.3, .5, .2));
		vec3 nocturne = lune * (relief_ * 1.02 + .075) * (1.16 - .38 * length(p));
		if (mer) nocturne = lune * (.2 + relief_ * .5 + pente * .06) * (1.16 - .38 * length(p));
		vu = mix(vu, nocturne, sombre * .93);
		float haut_ = habit > .5 ? 0. : smoothstep(1.28, 1.95, loin);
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
	if (absent > 0.) {
		col = mix(col, derriere, absent);
		float gros = ${FOCALE.toFixed(1)} / sqrt(loin * loin - 1.), face = cos(tour);
		vec2 uv = q / gros / 2.3;
		uv.x /= max(.16, abs(face)) * (face < 0. ? -1. : 1.);
		if (max(abs(uv.x), abs(uv.y)) < .5) {
			vec4 i = texture2D(portrait, uv + .5);
			col = mix(col, i.rgb * (1. - nuit * .6) * (.78 + .22 * abs(face)), step(.5, i.a) * absent);
			col = mix(col, marque, marquee * absent * step(.5, i.a));
		}
	} else if (ample > 0. && combien + anneau.z > 0. && bordure < portee) {
		vec3 o = oeil * tourne, v = d * tourne, n2, te;
		float limite = disc > 0. ? -b - sqrt(disc) : 1e4, t = pieces(o, v, limite, max(ample, .01), n2, te);
		if (t < limite) {
			vec3 m2 = tourne * n2;
			float jour = smoothstep(-.35, .85, dot(m2, soleil)), eclat = pow(max(0., dot(reflect(-soleil, m2), -d)), 26.);
			col = te * (.2 + .88 * jour) + vec3(1., .96, .86) * eclat * .22;
			col *= 1. - nuit * (.5 + .28 * length(p));
		}
		if (anneau.z > 0.) {
			float k = -o.y / v.y, rayon = length((o + v * k).xz), place = (rayon - anneau.x) / (anneau.y - anneau.x);
			if (k > 0. && k < t && place > 0. && place < 1.) {
				float bande = bruit(vec3(place * 22., 1., 4.)), vide = smoothstep(.03, .0, abs(place - .62));
				col = mix(col, teinteAnneau * (.45 + .75 * bande) * (1. - nuit * .6), (.9 - vide * .8) * ample * smoothstep(0., .04, place) * smoothstep(1., .96, place));
			}
		}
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
const RIEN = { habit: 0, peaux: ["#808080", "#808080"], boules: [], anneau: null, balance: false, enPlace: false, portrait: null };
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

let gl, prog, voute, tampon, toile, lieux = {}, astres = {}, cielVu = null, cielAge = 0, zones = [], cartes = null, habits = RIEN, portee = 1, tenture = null, tapisserie = 0, vues = "", vaste = .19, aEcrire = true, pret = false, pixel = 3;
let couleurs = { fond: [0, 0, 0], clair: [1, 1, 1], accent: [1, .7, .3] };
let reglages = { planete: 0, vitesse: 0, sens: 0, etoiles: 0, filantes: 0, decor: 0 };
const cam = { lon: 0, lat: .18, loin: 9, dx: 0, dy: 0, nuit: 0, voile: 0, roulis: .3, clarte: 1 };
const elan = { lon: 0, lat: 0 };
const LOIN = 9, souris = { x: LOIN, y: LOIN, vx: LOIN, vy: LOIN, gx: 0, gy: 0 };
let but = "", pose = "accueil", libre = true, voyage = null, derive = 0, passage = 0, demande = true, dernier = 0, filante = { x: 0, y: 0, vie: 0, dans: 3 }, comete = { x: 0, y: 0, vie: 0, dans: 9 };
const ecoutes = new Set();

const pres = (loin) => 1 + (loin - 1) * borne(vaste / .11, .55, 1);
const aspect = () => innerWidth / innerHeight;
const etroit = () => innerWidth < 820;

const recul = () => 1 + (Math.min(portee, 2.1) - 1) * .72;

const POSES = {
	atelier: () => etroit() ? { loin: 5, dx: 0, dy: 1.1, nuit: 0, roulis: .16, libre: true } : { loin: 3.5 * recul(), dx: (aspect() + Math.min(aspect(), 1440 / innerHeight, aspect() * 1.12)) / 2 * .52, dy: -.08, nuit: 0, roulis: .16, libre: true },
	accueil: () => etroit() ? { loin: 3.5, dx: .12, dy: .74, nuit: 0, roulis: .3, libre: true } : { loin: 2.98 * recul(), dx: Math.min(.76, aspect() * .43), dy: -.05 - (portee > 1.25 ? .06 : 0), nuit: 0, roulis: .3, libre: true },
	horizon: () => ({ loin: 1.75, dx: .1, dy: -2.1, nuit: .28, roulis: .3, libre: true }),
	cote: () => ({ loin: 2.1, dx: -aspect() * .98, dy: -.5, nuit: .3, roulis: .2, libre: true }),
	ombre: () => ({ loin: 1.9, dx: aspect() * .9, dy: 1.25, nuit: .5, clarte: .55, roulis: .5, libre: true }),
	ile: () => ({ loin: 15, dx: -aspect() * .66, dy: .3, nuit: .1, roulis: .3, libre: true }),
	petit: () => ({ loin: 7.6, dx: aspect() * .8, dy: .24, nuit: 0, clarte: .55, roulis: .3, libre: true })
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

function imager(unite, texture, large, haut, pixels) {
	gl.activeTexture(unite);
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, large, haut, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
	for (const [quoi, valeur] of [[gl.TEXTURE_WRAP_S, large === ZONES ? gl.CLAMP_TO_EDGE : gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, quoi, valeur);
	gl.activeTexture(gl.TEXTURE0);
}

function accrocher(unite, texture, image) {
	gl.activeTexture(unite);
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
	if (image) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
	else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
	gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
	for (const [quoi, valeur] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, quoi, valeur);
	gl.activeTexture(gl.TEXTURE0);
}

function afficher() {
	accrocher(gl.TEXTURE4, cartes.portrait, habits.portrait);
	accrocher(gl.TEXTURE5, cartes.tenture, tenture);
}

const montrees = () => zones.filter((z) => !z.cache);

function partager() {
	const l = montrees(), pixels = new Uint8Array(LARGE * HAUT * 4);
	let ecart = 9;
	l.forEach((a, i) => l.slice(i + 1).forEach((b) => { ecart = Math.min(ecart, Math.hypot(a.v[0] - b.v[0], a.v[1] - b.v[1], a.v[2] - b.v[2])); }));
	vaste = borne(ecart * .46, .045, .19);
	for (let j = 0; l.length && j < HAUT; j++) for (let i = 0; i < LARGE; i++) {
		const v = vecteur((i + .5) / LARGE * TAU, (j + .5) / HAUT * Math.PI - Math.PI / 2);
		let mieux = 0, haut = -9;
		for (let k = 0; k < l.length; k++) {
			const p = v[0] * l[k].v[0] + v[1] * l[k].v[1] + v[2] * l[k].v[2];
			if (p > haut) { haut = p; mieux = k; }
		}
		pixels[(j * LARGE + i) * 4] = mieux & 255;
		pixels[(j * LARGE + i) * 4 + 1] = mieux >> 8;
	}
	imager(gl.TEXTURE2, cartes.voisins, LARGE, HAUT, pixels);
}

function ficher() {
	const l = montrees(), cle = l.map((z) => z.id + z.lon + z.lat).join(), pixels = new Uint8Array(ZONES * 16);
	if (cle !== vues) { vues = cle; partager(); }
	l.forEach((z, i) => {
		const lon = Math.round((z.lon % TAU + TAU) % TAU / TAU * 65535), lat = Math.round((z.lat / Math.PI + .5) * 65535);
		pixels.set([lon >> 8, lon & 255, lat >> 8, lat & 255], i * 4);
		pixels.set([...z.teinte, z.vise].map((x) => Math.round(borne(x, 0, 1) * 255)), (ZONES + i) * 4);
		pixels[(ZONES * 2 + i) * 4] = Math.round(z.part * 255);
	});
	imager(gl.TEXTURE3, cartes.donnees, ZONES, 4, pixels);
	aEcrire = false;
}

function preparer() {
	prog = assembler(PEINTURE, lieux = {});
	voute = assembler(CIEL, astres = {});
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
	gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
	gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, LARGE, HAUT, 0, gl.RGBA, gl.UNSIGNED_BYTE, sculpter());
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	tampon = { cadre: gl.createFramebuffer(), image: gl.createTexture() };
	cartes = { voisins: gl.createTexture(), donnees: gl.createTexture(), portrait: gl.createTexture(), tenture: gl.createTexture() };
	afficher();
	vues = null;
	aEcrire = true;
	tendre();
}

function tendre() {
	if (!tampon) return;
	gl.activeTexture(gl.TEXTURE1);
	gl.bindTexture(gl.TEXTURE_2D, tampon.image);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, toile.width, toile.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
	for (const [quoi, valeur] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, quoi, valeur);
	gl.activeTexture(gl.TEXTURE0);
	gl.bindFramebuffer(gl.FRAMEBUFFER, tampon.cadre);
	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tampon.image, 0);
	gl.bindFramebuffer(gl.FRAMEBUFFER, null);
	cielVu = null;
}

function mesurer() {
	toile.width = Math.ceil(innerWidth / pixel);
	toile.height = Math.ceil(innerHeight / pixel);
	tendre();
	demande = true;
}

const centre = () => [cam.dx + souris.gx * .012, cam.dy + souris.gy * .012];
const rotation = () => mult(autourX(cam.lat), autourY(-cam.lon));

function etoiler(t) {
	const cle = [cam.lon * .16, cam.lat * .3, souris.vx * .03, souris.vy * .03, souris.gx * .3, souris.gy * .3], loin = cielVu ? Math.max(...cle.map((v, i) => Math.abs(v - cielVu[i]))) * toile.height : 9;
	if (loin < .3 && (calme() || ++cielAge < 8)) return;
	cielVu = cle;
	cielAge = 0;
	gl.bindFramebuffer(gl.FRAMEBUFFER, tampon.cadre);
	gl.useProgram(voute);
	gl.uniform2f(astres.taille, toile.width, toile.height);
	gl.uniform2f(astres.souris, souris.vx, souris.vy);
	gl.uniform2f(astres.elan, souris.gx * .004, souris.gy * .004);
	gl.uniform1f(astres.temps, t % 3600);
	gl.uniform1f(astres.plein, couleurs.plein || 0);
	gl.uniform1f(astres.densite, reglages.decor === 2 ? 2 : [.93, .82, .97][reglages.etoiles] || .93);
	gl.uniformMatrix3fv(astres.lent, false, colonnes(mult(autourY(cam.lon * .16), autourX(-cam.lat * .3))));
	gl.uniform3fv(astres.fond, couleurs.fond);
	gl.uniform3fv(astres.clair, couleurs.clair);
	gl.drawArrays(gl.TRIANGLES, 0, 3);
	gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}

function dessiner(t) {
	const u1 = (n, v) => gl.uniform1f(lieux[n], v), u2 = (n, a, b) => gl.uniform2f(lieux[n], a, b);
	const r = rotation();
	if (aEcrire) ficher();
	const vivant = reglages.decor === 0 && cam.loin > 1.6;
	gl.viewport(0, 0, toile.width, toile.height);
	etoiler(t);
	gl.useProgram(prog);
	gl.uniform4f(lieux.comete, comete.x, comete.y, vivant ? Math.min(1, comete.vie * 2) : 0, 0);
	u2("taille", toile.width, toile.height);
	u2("decal", ...centre());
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
	u1("vitesse", calme() ? 0 : 1);
	gl.uniformMatrix3fv(lieux.tourne, false, colonnes(r));
	gl.uniform3fv(lieux.sols, new Float32Array(SOLS[reglages.planete].flat().map((v) => v / 255)));
	gl.uniform3fv(lieux.fond, couleurs.fond);
	gl.uniform3fv(lieux.accent, couleurs.accent);
	u1("nombre", vues ? 1 : 0);
	u1("vaste", vaste);
	u1("menue", borne(.5 / Math.sqrt(zones.length || 1), .012, .042));
	u1("habit", habits.habit);
	u1("enPlace", habits.enPlace && habits.portrait ? 1 : 0);
	u1("combien", habits.boules.length);
	u1("portee", portee);
	u1("tour", cam.lon);
	gl.uniform3fv(lieux.peau1, rgb(habits.peaux[0]));
	gl.uniform3fv(lieux.peau2, rgb(habits.peaux[1]));
	if (habits.boules.length) {
		gl.uniform4fv(lieux.boules, new Float32Array(habits.boules.flatMap((x) => [x.x, x.y, x.z, x.penche])));
		gl.uniform3fv(lieux.rayons, new Float32Array(habits.boules.flatMap((x) => [x.a, x.b, x.c])));
		gl.uniform3fv(lieux.peints, new Float32Array(habits.boules.flatMap((x) => rgb(x.teinte))));
	}
	gl.uniform3f(lieux.anneau, habits.anneau?.de || 0, habits.anneau?.a || 0, habits.anneau ? 1 : 0);
	gl.uniform3fv(lieux.teinteAnneau, rgb(habits.anneau?.teinte || "#808080"));
	u1("tendu", tenture ? tapisserie : 0);
	if (tenture) { const k = innerWidth / innerHeight / (tenture.width / tenture.height); u2("cadrage", Math.min(1, k), Math.min(1, 1 / k)); }
	gl.uniform1i(lieux.portrait, 4);
	gl.uniform1i(lieux.tenture, 5);
	gl.uniform1i(lieux.voisins, 2);
	gl.uniform1i(lieux.donnees, 3);
	gl.uniform1i(lieux.carte, 0);
	gl.uniform1i(lieux.voute, 1);
	gl.drawArrays(gl.TRIANGLES, 0, 3);
}

function avancer(dt, vrai) {
	const suite = 1 - Math.exp(-dt * 9);
	souris.vx += (souris.x - souris.vx) * suite;
	souris.vy += (souris.y - souris.vy) * suite;
	const suit = souris.x < LOIN && !calme() ? 1 : 0;
	souris.gx += (souris.x * suit - souris.gx) * suite;
	souris.gy += (souris.y * suit - souris.gy) * suite;
	if (voyage) {
		voyage.t = Math.min(1, voyage.t + vrai / voyage.duree);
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
		if (habits.balance) cam.lon += elan.lon * dt + (elan.lon ? 0 : proche(0, (v ? Math.sin(dernier * .41) * .55 * Math.sign(-v) : 0) - cam.lon) * (1 - Math.exp(-dt * 1.1)));
		else cam.lon += (v + elan.lon) * dt;
		cam.lat = borne(cam.lat + elan.lat * dt, -1.1, 1.1);
		if (!elan.lat) cam.lat += (.18 - cam.lat) * (1 - Math.exp(-dt * .5));
	}
	if (!tenu) {
		elan.lon *= Math.exp(-dt * 1.25);
		elan.lat *= Math.exp(-dt * 2.4);
		if (Math.abs(elan.lon) < .004) elan.lon = 0;
		if (Math.abs(elan.lat) < .004) elan.lat = 0;
	}
	if (!calme()) derive += dt * .012;
	if (comete.vie > 0) { comete.x += dt * .16; comete.y -= dt * .05; comete.vie -= dt * .075; }
	else if (!calme() && !reglages.filantes && reglages.decor !== 2 && (comete.dans -= dt) < 0) comete = { x: -aspect() * (.2 + Math.random() * .9), y: .35 + Math.random() * .5, vie: 1, dans: 26 + Math.random() * 30 };
	zones.forEach((z) => {
		if (z.vise === z.vers) return;
		z.vise = Math.abs(z.vers - z.vise) < .01 ? z.vers : z.vise + (z.vers - z.vise) * suite;
		aEcrire = true;
	});
	if (filante.vie > 0) { filante.x += dt * 1.9 * .92; filante.y -= dt * 1.9 * .39; filante.vie -= dt * 1.1; }
	else if (!calme() && !reglages.filantes && reglages.decor !== 2 && (filante.dans -= dt) < 0)
		filante = { x: -aspect() + Math.random() * aspect() * 1.4, y: .3 + Math.random() * .7, vie: 1, dans: 4 + Math.random() * 6 };
}

let tenu = false, saute = 0, endormi = false;
let lent = 0, avant = 0;

function soulager(ecart) {
	lent = ecart > .024 && ecart < .16 ? lent + 1 : Math.max(0, lent - 1);
	if (lent < 20 || pixel > 5) return;
	lent = 0;
	pixel++;
	mesurer();
}

function image(ms) {
	requestAnimationFrame(image);
	const t = ms / 1000, vrai = Math.min(.25, t - dernier), dt = Math.min(.05, vrai);
	const bouge = voyage || tenu || elan.lon || elan.lat, actif = document.hasFocus();
	if (actif && !endormi) soulager(t - avant);
	avant = t;
	if (!pret || document.hidden || (endormi && !voyage)) { dernier = t; return; }
	if (!bouge && !demande && (calme() || saute++ % (actif ? 1 : 6))) return;
	dernier = t;
	demande = false;
	avancer(dt, vrai);
	dessiner(t);
	ecoutes.forEach((f) => f());
	if (zones.some((z) => Math.abs(z.vers - z.vise) > .01) || Math.abs(souris.x - souris.vx) > .002) demande = true;
}

const lissee = (x) => x * x * x * (x * (x * 6 - 15) + 10);
const plonge = (x) => 1 - (1 - x) ** 3.2;

function partir(vers, duree, options = {}) {
	const cible = { ...vers };
	libre = !!cible.libre;
	delete cible.libre;
	if ("lon" in cible) cible.lon = proche(cam.lon, cible.lon);
	elan.lon = elan.lat = 0;
	voyage = { de: { ...cam }, vers: { clarte: 0, ...cible }, t: 0, duree: calme() ? .001 : duree * douceur(), courbe: lissee, zoom: lissee, ...options };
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
		document.documentElement.addEventListener("pointerleave", () => { souris.x = souris.y = LOIN; demande = true; });
		requestAnimationFrame(image);
		return true;
	},
	pret: () => pret,
	regler(r, p) {
		reglages = r;
		const clair = rgb(p.fond).reduce((a, b) => a + b) > 1.5;
		couleurs = { fond: rgb(p.fond), clair: rgb(p.clair), accent: rgb(p.accent), plein: clair ? 1 : 0 };
		cielVu = null;
		demande = true;
	},
	vetir(neuf) {
		const avant = portee;
		habits = { ...RIEN, ...neuf };
		portee = Math.min(2.6, Math.max(habits.enPlace ? 1.15 : 1, habits.anneau?.a || 0, ...habits.boules.map((x) => Math.hypot(x.x, x.y, x.z) + Math.max(x.a, x.b, x.c) * .9)));
		if (pret) afficher();
		if (avant !== portee && libre && (pose === "accueil" || pose === "atelier")) partir(POSES[pose](), .9);
		demande = true;
	},
	tendre(image, force = 1) {
		tenture = image;
		tapisserie = force;
		if (pret) afficher();
		demande = true;
	},
	poserZones(liste) {
		zones = liste.slice(0, ZONES).map((z) => ({ ...z, v: vecteur(z.lon, z.lat), teinte: rgb(z.couleur), vise: zones.find((a) => a.id === z.id)?.vise || 0, vers: 0 }));
		aEcrire = true;
		demande = true;
	},
	viser(id) { zones.forEach((z) => { z.vers = z.id === id ? 1 : 0; }); demande = true; },
	ecouter(f) { ecoutes.add(f); return () => ecoutes.delete(f); },
	aller(nom, duree = 1.3) { pose = nom; partir(POSES[nom](), duree); },
	cadrer(id) {
		const z = zones.find((x) => x.id === id);
		pose = "accueil";
		if (habits.balance) partir(POSES.accueil(), 1.9);
		else if (z) partir({ ...POSES.accueil(), lon: z.lon + .34, lat: borne(z.lat * .7, -.5, .5) }, 1.9);
	},
	plonger(id, fini) {
		const z = zones.find((x) => x.id === id);
		if (!z) return fini && fini();
		partir({ lon: z.lon, lat: z.lat, loin: pres(1.34), dx: 0, dy: 0, nuit: .12, roulis: 0 }, 2.2, { zoom: (x) => plonge(x * x * (3 - 2 * x)), nuages: .47, fini });
		but = id;
	},
	survoler(id, x, y, loin, duree = 1) {
		const z = zones.find((a) => a.id === id);
		if (z) partir({ lon: z.lon + x * vaste / .19 / Math.cos(z.lat), lat: z.lat + y * vaste / .19, loin: pres(loin), dx: 0, dy: 0, nuit: .12, roulis: 0 }, duree);
	},
	remonter(nom, fini) { pose = nom; partir(POSES[nom](), 1.7, { nuages: .4, sens: -1, fini }); },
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
		const x = v[0] * FOCALE / p, y = v[1] * FOCALE / p, [dx, dy] = centre();
		const px = c * x + s * y + dx, py = -s * x + c * y + dy;
		return { x: innerWidth / 2 + px * innerHeight / 2, y: innerHeight / 2 - py * innerHeight / 2, devant: v[2] - 1 / cam.loin };
	},
	toucher(cx, cy) {
		const [dx, dy] = centre(), x = (cx * 2 - innerWidth) / innerHeight - dx, y = (innerHeight - cy * 2) / innerHeight - dy, c = Math.cos(cam.roulis), s = Math.sin(cam.roulis);
		const l = Math.hypot(x, y, FOCALE), d = [(c * x - s * y) / l, (s * x + c * y) / l, -FOCALE / l];
		const b = cam.loin * d[2], disc = b * b - cam.loin * cam.loin + 1;
		if (disc <= 0) return null;
		const k = -b - Math.sqrt(disc), v = [d[0] * k, d[1] * k, cam.loin + d[2] * k], r = rotation();
		const m = [0, 1, 2].map((i) => r[i] * v[0] + r[i + 3] * v[1] + r[i + 6] * v[2]);
		let mieux = null, angle = 9;
		montrees().forEach((z) => { const a = Math.acos(borne(m[0] * z.v[0] + m[1] * z.v[1] + m[2] * z.v[2], -1, 1)); if (a < angle) { angle = a; mieux = z; } });
		return { zone: mieux && angle < .085 ? mieux.id : null, angle };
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
