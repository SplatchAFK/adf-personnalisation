export const DEHORS = 6.8;

export const SALLE = `
precision highp float;
uniform vec2 taille, regard;
uniform float temps, jour, z, lacet, haut;
uniform vec3 accent;
const float W = 4.2, H = 5.2, L = 14., BAIE = 3.5, FOCALE = 1.5;

float hacher(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float bruit(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(hacher(i), hacher(i + vec2(1, 0)), f.x), mix(hacher(i + vec2(0, 1)), hacher(i + vec2(1, 1)), f.x), f.y); }
float trame(vec2 p){ vec2 a = mod(floor(p), 2.), b = mod(floor(p / 2.), 2.); return (mod(a.x * 2. + a.y * 3., 4.) * 4. + mod(b.x * 2. + b.y * 3., 4.) + .5) / 16.; }
vec3 or_(){ return mix(vec3(.93, .7, .3), accent, .35); }

vec3 cuir(float n){
	if (n < .17) return vec3(.62, .15, .14);
	if (n < .33) return vec3(.13, .4, .28);
	if (n < .5) return vec3(.15, .29, .58);
	if (n < .63) return vec3(.8, .56, .22);
	if (n < .76) return vec3(.43, .2, .5);
	if (n < .88) return vec3(.45, .26, .14);
	return vec3(.86, .78, .6);
}

vec3 rayons(float u, float v, float cote, float loin, out float feu){
	feu = 0.;
	vec3 bois = vec3(.34, .19, .1);
	float k = floor(u / BAIE), b = u - k * BAIE;
	if (b < .5) {
		float f = b / .5;
		vec3 c = bois * (1.75 - 1.5 * abs(f - .34));
		if (fract(f * 3.) < .22) c *= .72;
		if (v < .43 || v > 4.6) c = bois * 1.5;
		if (abs(v - 4.5) < .11 || abs(v - .5) < .07) c = or_();
		if (abs(b - .25) < .13 && abs(v - 3.35) < .2) { feu = 1.; return vec3(1., .86, .52); }
		if (abs(b - .25) < .05 && v > 2.95 && v < 3.2) return or_() * .8;
		return c;
	}
	if (v < .4) return bois * (fract((b - .5) / .75) < .08 ? .6 : 1.1);
	if (v > 4.72) { vec3 c = bois * 1.5; if (v > 4.98 && v < 5.1) c = or_(); else if (v < 4.86 && fract(u * 3.4) < .5) c *= .55; return c; }
	float r = (v - .4) / .617, rang = floor(r), q = fract(r);
	if (q < .11) return bois * (q < .03 ? .7 : 1.8);
	float x = (b - .5) * 7.6 + hacher(vec2(k, rang)) * .4, id = floor(x), f = fract(x), y = (q - .11) / .89;
	float n = hacher(vec2(id + k * 57. + cote * 211., rang * 13.));
	float taille_ = .56 + .36 * hacher(vec2(id + k * 31. + 3., rang + cote * 9.));
	vec3 c = vec3(.05, .028, .034);
	if (n < .955 && y < taille_) {
		c = cuir(hacher(vec2(id * 1.7 + k * 5. + cote * 3., rang * 3.1)));
		c *= f < .18 ? 1.4 : f > .82 ? .45 : 1.;
		float a = y / taille_;
		if (abs(a - .2) < .05 || abs(a - .8) < .05) c = mix(c, or_(), .7);
	}
	return mix(c, vec3(.27, .17, .13), smoothstep(5., 15., loin) * .7);
}

vec3 lumiere(vec3 p){
	float dz = (fract(p.z / BAIE + .43) - .5) * BAIE, dy = p.y - 3.3, dx = W - .3 - abs(p.x);
	float flamme = 1. + .05 * sin(temps * 5. + floor(p.z / BAIE) * 9.);
	float lampe = flamme / (1. + 1.15 * dz * dz + .55 * dy * dy + .5 * dx * dx);
	float vitre = 1. / (1. + .045 * (L - p.z) * (L - p.z));
	return vec3(.17, .13, .2) * (1. + jour * 2.) + vec3(1.35, .95, .55) * lampe * 1.25 + vec3(.32, .55, 1.05) * vitre * .85;
}

vec4 fenetre(vec2 p){
	float r = length(vec2(p.x, p.y - H)), l = W - .5, dedans = p.y > H ? l - r : l - abs(p.x);
	if (p.y < .85) dedans = p.y - .85;
	if (dedans < 0.) return dedans > -.16 ? vec4(or_() * .95, 1.) : vec4(vec3(.43, .36, .43) * (.7 + .3 * step(.06, fract(p.y * 1.4))), 1.);
	float barre = min(abs(p.x), min(abs(abs(p.x) - 1.24), abs(abs(p.x) - 2.48)));
	if (p.y > H) { float a = atan(p.x, p.y - H) / .5236; barre = r > 1.3 ? abs(fract(a + .5) - .5) * r * .5236 : 9.; barre = min(barre, abs(r - 1.3)); if (r < 1.3) { float e = abs(fract(atan(p.x, p.y - H) / .7854 + .5) - .5) * r; barre = min(barre, e + .02); } }
	else barre = min(barre, min(abs(p.y - H), abs(p.y - 2.9)));
	if (barre < .055) return vec4(or_() * .8, 1.);
	return vec4(vec3(.05, .09, .16) * (.7 + .5 * bruit(p * .7)), 0.);
}

vec4 dedans(vec3 o, vec3 d){
	float mur = d.x == 0. ? 1e4 : (W * sign(d.x) - o.x) / d.x, sol = d.y < 0. ? -o.y / d.y : 1e4, fond = d.z > 0. ? (L - o.z) / d.z : 1e4, voute = 1e4;
	float a = d.x * d.x + d.y * d.y, b = o.x * d.x + (o.y - H) * d.y, c = o.x * o.x + (o.y - H) * (o.y - H) - W * W, disc = b * b - a * c;
	if (a > 0. && disc > 0.) voute = (-b + sqrt(disc)) / a;
	if (o.y + d.y * mur > H) mur = 1e4;
	if (o.y + d.y * voute < H) voute = 1e4;
	float t = min(min(mur, sol), min(fond, voute)), feu = 0.;
	vec3 p = o + d * t, col;
	if (t == fond) { vec4 f = fenetre(p.xy); if (f.a < .5) return f; col = f.rgb * (lumiere(vec3(p.xy, L - 1.)) + .25); }
	else if (t == mur) { col = rayons(p.z, p.y, step(0., d.x), t, feu); col *= feu > 0. ? 1.3 : 1.; if (feu < .5) col *= lumiere(p); }
	else if (t == voute) {
		float k = fract(p.z / BAIE) * BAIE, angle = atan(p.x, p.y - H);
		if (k < .5) col = mix(vec3(.4, .32, .36), or_(), step(abs(k - .25), .1)) * (lumiere(p) + .22);
		else {
			vec2 g = vec2(angle * 7., p.z * 1.9), q = abs(fract(g) - .5);
			float e = hacher(floor(g) + 4.);
			col = vec3(.07, .1, .3) * (lumiere(p) + .35 + jour * .5);
			if (e > .62 && q.x + q.y < .2) col = or_() * (.6 + .4 * sin(temps * (1. + e * 2.) + e * 60.));
			if (abs(fract(angle / .5236) - .5) > .47) col = or_() * .45;
		}
	} else {
		float x = abs(p.x);
		if (x < 1.25) { col = x > 1.02 ? x < 1.12 ? vec3(.3, .05, .08) : or_() * .9 : vec3(.52, .1, .15) * (.86 + .14 * step(.5, fract(p.z * 3.))); if (x < 1.02 && abs(fract(p.z / 1.75) - .5) * 1.75 + x * 1.1 < .34) col = or_() * .72; col *= lumiere(p) + .12; }
		else {
			float dalle = mod(floor(p.x + .5) + floor(p.z), 2.);
			col = mix(vec3(.15, .11, .18), vec3(.46, .4, .46), dalle) * (.86 + .2 * bruit(p.xz * 5.)) * (lumiere(p) * .72 + .08);
			vec3 r = vec3(d.x, -d.y, d.z);
			float m = (W * sign(r.x) - p.x) / r.x, f = (L - p.z) / r.z;
			vec3 q = p + r * min(m, f);
			if (f < m) { if (fenetre(q.xy).a < .5) col += vec3(.12, .24, .46) * .8; }
			else if (q.y < H) { vec3 miroir = rayons(q.z, q.y, step(0., r.x), t + m, feu); col += miroir * (feu > .5 ? vec3(1.6) : lumiere(q)) * .26; }
		}
	}
	col += vec3(.1, .17, .34) * (1. - exp(-t * .06)) * .75;
	return vec4(col, 1.);
}

vec4 facade(vec2 p, out bool porte){
	float x = abs(p.x);
	porte = x < 2.9 && p.y > .9 && (p.y < 4.9 || length(vec2(p.x, p.y - 4.9)) < 2.9);
	if (porte) return vec4(0.);
	vec3 pierre = vec3(.78, .72, .74), ombre = vec3(.34, .29, .43);
	if (p.y < 0.) {
		float creux = -p.y, bord = 8.6 * pow(max(0., 1. - creux / 7.4), .72) + (bruit(vec2(p.y * 1.6, sign(p.x) * 7.)) - .5) * 1.7 - .4;
		if (x > bord) return vec4(0.);
		float roche = bruit(p * vec2(1.1, .8)) * .6 + bruit(p * 3.1) * .4;
		vec3 c = mix(vec3(.17, .12, .2), vec3(.46, .36, .38), roche) * (1.15 - .09 * creux - .35 * step(0., p.x) * smoothstep(0., bord, x));
		if (creux < .34 + .4 * bruit(vec2(p.x * 2.2, 3.))) c = mix(vec3(.16, .43, .22), vec3(.44, .68, .3), step(creux, .16));
		return vec4(c, 1.);
	}
	if (p.y < .9) { float m = floor(p.y / .3); return x < 7. - m * .35 ? vec4(mix(ombre, pierre, fract(p.y / .3) > .72 ? 1.12 : .72), 1.) : vec4(0.); }
	if (p.y < 8.) {
		for (int i = 0; i < 2; i++) {
			float c = i == 0 ? 3.75 : 5.5, e = (x - c) / .43;
			if (abs(e) < 1.) {
				if (p.y < 1.25 || p.y > 7.6) return vec4(or_(), 1.);
				float s = sign(p.x) * e;
				return vec4(mix(pierre * 1.12, ombre, smoothstep(-.5, 1., s)) * (fract(e * 2.4) < .2 ? .8 : 1.), 1.);
			}
			if (abs(e) < 1.4 && (p.y < 1.12 || p.y > 7.72)) return vec4(or_() * .9, 1.);
		}
		float arche = p.y > 4.9 ? length(vec2(p.x, p.y - 4.9)) - 2.9 : x - 2.9;
		if (arche < .32) return vec4(or_() * (.75 + .25 * step(.5, fract(p.y * 1.3 + x))), 1.);
		return x < 5.9 ? vec4(ombre * (.72 + .12 * step(.08, fract(p.y * 1.1))) + vec3(.2, .12, .05) * exp(-arche), 1.) : vec4(0.);
	}
	if (p.y < 8.9) return x < 6.5 ? vec4(p.y < 8.16 || p.y > 8.74 ? or_() : fract(p.x * 1.5) < .5 ? pierre : ombre, 1.) : vec4(0.);
	float pente = 6.7 * (1. - (p.y - 8.9) / 2.9);
	if (x > pente) {
		vec2 e = abs(p - vec2(0., 12.5));
		return min(e.x, e.y) < .11 && max(e.x, e.y) < .8 || e.x + e.y < .36 ? vec4(or_() * 1.15, 1.) : vec4(0.);
	}
	if (pente - x < .5 || p.y < 9.1) return vec4(pierre * 1.05, 1.);
	vec2 s = p - vec2(0., 9.95);
	float a = atan(s.x, s.y), etoile = .72 * (.36 + .64 * pow(abs(cos(a * 2.)), 6.));
	return length(s) < etoile ? vec4(or_() * 1.15, 1.) : vec4(ombre * .85, 1.);
}

void main(){
	vec2 p = (gl_FragCoord.xy * 2. - taille) / taille.y;
	vec3 o = vec3(regard.x * .25, 2. + regard.y * .1, z), d = normalize(vec3(p.x, p.y - haut, FOCALE));
	float c = cos(lacet), s = sin(lacet);
	d = vec3(c * d.x + s * d.z, d.y, c * d.z - s * d.x);
	vec4 col = vec4(0.);
	if (z < 0.) {
		if (d.z > 0.) {
			vec2 q = (o + d * (-z / d.z)).xy;
			bool porte;
			col = facade(q, porte);
			if (porte) col = dedans(vec3(q, .001), d);
			else if (col.a > 0.) col.rgb *= vec3(.86, .84, 1.) * (1. + jour * .2);
		}
	} else col = dedans(o, d);
	if (col.a > .5) col.rgb = floor(col.rgb * 26. + trame(gl_FragCoord.xy)) / 26.;
	gl_FragColor = col;
}`;
