/**
 * "Remember on this device": an opt-in, on-device memory for the budget form and the
 * statement importer. It uses the browser's localStorage, which is never sent to a
 * server (unlike cookies), so the site's promise holds: nothing leaves the device.
 *
 * - Off by default. Nothing personal is kept until the visitor switches it on.
 * - Two levels: the form's figures and sorting choices ("Corner Shop → Groceries"),
 *   and, separately, the imported statements themselves (more detailed, so its own tick).
 * - Forgotten after 30 days without a visit, or straight away with "Forget everything".
 */

const SETTINGS = 'unstacked-remember';
const PREFIX = 'unstacked-saved:';
/** Saved things expire this long after the last visit. */
const EXPIRES_MS = 30 * 24 * 60 * 60 * 1000;

export interface MemorySettings {
	/** Keep the form's figures and the sorting choices. */
	on: boolean;
	/** Also keep imported statements (only with `on`). */
	statements: boolean;
	/** Last time anything was saved or the page was visited with memory on. */
	touched: number;
}

/** What each part of the page saves; `statements` only when that tick is on. */
export type MemoryPart = 'form' | 'sorting' | 'statements';

const read = <T>(key: string): T | null => {
	try {
		return JSON.parse(localStorage.getItem(key) ?? 'null');
	} catch {
		return null;
	}
};

const OFF: MemorySettings = { on: false, statements: false, touched: 0 };

export const settings = (): MemorySettings => ({ ...OFF, ...read<MemorySettings>(SETTINGS) });

const writeSettings = (next: MemorySettings) => {
	try {
		localStorage.setItem(SETTINGS, JSON.stringify(next));
	} catch {
		/* storage blocked (private mode): nothing to do */
	}
};

/** Removes every saved part (the on/off choice stays). */
const clearSaved = () => {
	for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key);
};

/** Turns memory on or off. Turning it off forgets what was saved. */
export const setRemember = (on: boolean, statements = settings().statements) => {
	if (!on) clearSaved();
	else if (!statements) localStorage.removeItem(PREFIX + 'statements');
	writeSettings({ on, statements: on && statements, touched: Date.now() });
	document.dispatchEvent(new CustomEvent('memory:change', { detail: settings() }));
};

/** Whether this part may be saved right now. */
const allowed = (part: MemoryPart) => {
	const s = settings();
	return s.on && (part !== 'statements' || s.statements);
};

/** Saves a part if the visitor has said so. Returns false if it wasn't saved (off, or storage full). */
export const save = (part: MemoryPart, value: unknown) => {
	if (!allowed(part)) return false;
	try {
		localStorage.setItem(PREFIX + part, JSON.stringify(value));
		writeSettings({ ...settings(), touched: Date.now() });
		document.dispatchEvent(new CustomEvent('memory:saved', { detail: part }));
		return true;
	} catch {
		return false;
	}
};

/** A saved part, or null. */
export const load = <T>(part: MemoryPart): T | null => (allowed(part) ? read<T>(PREFIX + part) : null);

/** Whether anything is saved at all. */
export const hasSaved = () => Object.keys(localStorage).some((key) => key.startsWith(PREFIX));

/**
 * Forgets everything this site keeps about the visitor: saved figures, statements and
 * sorting, plus their goals and progress through Unstack Me. (Display preferences like
 * TL;DR mode stay.) Pages listen for `memory:forget` to clear what's on screen.
 */
export const forgetEverything = () => {
	clearSaved();
	for (const key of ['unstackme-goals', 'unstackme-plan', 'unstackme-furthest']) localStorage.removeItem(key);
	writeSettings(OFF);
	document.dispatchEvent(new CustomEvent('memory:forget'));
	document.dispatchEvent(new CustomEvent('memory:change', { detail: settings() }));
};

// Expired? Forget it before anything reads it.
try {
	const s = settings();
	if (hasSaved() && s.touched && Date.now() - s.touched > EXPIRES_MS) {
		clearSaved();
		writeSettings({ ...s, touched: Date.now() });
	} else if (s.on) writeSettings({ ...s, touched: Date.now() });
} catch {
	/* storage blocked */
}
