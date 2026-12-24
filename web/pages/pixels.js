const NOYAU = [1, 2, 4, 8];
const COINS = [4, 8, 1, 13, 9, 7, 11, 2, 6, 14];
const TRAITS = { "─": "1100", "│": "0011", "┌": "0101", "┐": "1001", "└": "0110", "┘": "1010", "├": "0111", "┤": "1011", "┬": "1101", "┴": "1110", "┼": "1111", "━": "2200", "┃": "0022", "┏": "0202", "┓": "2002", "┗": "0220", "┛": "2020", "┣": "0222", "┫": "2022", "┳": "2202", "┻": "2220", "╋": "2222", "═": "3300", "║": "0033", "╔": "0303", "╗": "3003", "╚": "0330", "╝": "3030", "╠": "0333", "╣": "3033", "╦": "3303", "╩": "3330", "╬": "3333", "╴": "1000", "╶": "0100", "╵": "0010", "╷": "0001" };
const RONDS = { "╭": [1, 1], "╮": [-1, 1], "╰": [1, -1], "╯": [-1, -1] };

export const PALETTE = ["#1c1722", "#e4705a", "#86c98c", "#f0b44e", "#6fa0e8", "#c58be0", "#6fc8c4", "#d8cbb4", "#6d6278", "#f7937e", "#a8e3ac", "#ffd580", "#98bffa", "#dcaef2", "#98e4df", "#fff6e4"];
for (let i = 0; i < 216; i++) PALETTE.push("#" + [Math.floor(i / 36), Math.floor(i / 6) % 6, i % 6].map((v) => (v ? 55 + v * 40 : 0).toString(16).padStart(2, "0")).join(""));
for (let i = 0; i < 24; i++) PALETTE.push("#" + (8 + i * 10).toString(16).padStart(2, "0").repeat(3));

function bloc(x, code, px, py, l, h) {
	const my = Math.round(h / 2), mx = Math.round(l / 2);
	if (code === 0x2580) x.fillRect(px, py, l, my);
	else if (code <= 0x2588) { const k = code === 0x2584 ? h - my : Math.round(h * (code - 0x2580) / 8); x.fillRect(px, py + h - k, l, k); }
	else if (code <= 0x258f) x.fillRect(px, py, code === 0x258c ? mx : Math.max(1, Math.round(l * (0x2590 - code) / 8)), h);
	else if (code === 0x2590) x.fillRect(px + mx, py, l - mx, h);
	else if (code <= 0x2593) { const a = x.globalAlpha; x.globalAlpha = a * (code - 0x2590) / 4; x.fillRect(px, py, l, h); x.globalAlpha = a; }
	else if (code === 0x2594) x.fillRect(px, py, l, Math.max(1, Math.round(h / 8)));
	else if (code === 0x2595) { const k = Math.max(1, Math.round(l / 8)); x.fillRect(px + l - k, py, k, h); }
	else NOYAU.forEach((b, i) => { if (COINS[code - 0x2596] & b) x.fillRect(px + (i & 1 ? mx : 0), py + (i & 2 ? my : 0), i & 1 ? l - mx : mx, i & 2 ? h - my : my); });
}

export function tracer(x, c, px, py, l, h) {
	const code = c.charCodeAt(0);
	if (code >= 0x2580 && code <= 0x259f) { bloc(x, code, px, py, l, h); return true; }
	if (code < 0x2500 || code > 0x257f) return false;
	const e = Math.max(1, Math.round(l / 8)), cx = px + Math.floor((l - e) / 2), cy = py + Math.floor((h - e) / 2), rond = RONDS[c];
	if (rond) {
		x.strokeStyle = x.fillStyle;
		x.lineWidth = e;
		x.beginPath();
		x.moveTo(rond[0] > 0 ? px + l : px, cy + e / 2);
		x.quadraticCurveTo(cx + e / 2, cy + e / 2, cx + e / 2, rond[1] > 0 ? py + h : py);
		x.stroke();
		return true;
	}
	if (!TRAITS[c]) return false;
	[...TRAITS[c]].forEach((v, i) => {
		if (v === "0") return;
		const g = v === "2" ? e * 2 : e, d = Math.floor((g - e) / 2), decales = v === "3" ? [-e * 1.5, e * 1.5].map(Math.round) : [0], r = v === "3" ? Math.round(e * 1.5) : 0;
		decales.forEach((k) => {
			if (i === 0) x.fillRect(px, cy - d + k, cx - px + g - d + r, g);
			else if (i === 1) x.fillRect(cx - d - r, cy - d + k, px + l - cx + d + r, g);
			else if (i === 2) x.fillRect(cx - d + k, py, g, cy - py + g - d + r);
			else x.fillRect(cx - d + k, cy - d - r, g, py + h - cy + d + r);
		});
	});
	return true;
}
