import { MAC } from "./outils.js";

const VISABLES = "a[href], button, input, select, textarea, summary, [tabindex]";
const visable = (e) => !e.disabled && e.tabIndex >= 0 && e.getClientRects().length > 0 && !e.closest("[inert]") && getComputedStyle(e).visibility !== "hidden";

export function aiderSafari() {
	if (!MAC || window.chrome) return;
	addEventListener("click", (e) => {
		const b = e.target.closest?.("button, a[href]"), ici = document.activeElement;
		if (b && b.isConnected && (!ici || ici === document.body || ici.id === "scene")) b.focus({ preventScroll: true });
	});
	addEventListener("keydown", (e) => {
		if (e.key !== "Tab" || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
		const l = [...document.querySelectorAll(VISABLES)].filter(visable), ici = document.activeElement || document.body, i = l.indexOf(ici);
		const suit = (sens) => (x) => ici !== document.body && ici.compareDocumentPosition(x) & sens;
		const vers = e.shiftKey ? i >= 0 ? l[i - 1] : l.findLast(suit(Node.DOCUMENT_POSITION_PRECEDING)) : i >= 0 ? l[i + 1] : l.find(suit(Node.DOCUMENT_POSITION_FOLLOWING)) || l[0];
		if (!vers) return;
		e.preventDefault();
		vers.focus();
	});
}
