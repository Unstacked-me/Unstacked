/**
 * Goal choices and the Unstack Me journey, in the browser.
 *
 * - "unstackme-goals": the cards currently ticked (may include "unsure").
 * - "unstackme-plan": the confirmed goals that filter the journey ("unsure" left out).
 *   Missing means the visitor hasn't confirmed yet, so nothing is filtered.
 */
export const GOALS_KEY = 'unstackme-goals';
export const PLAN_KEY = 'unstackme-plan';

export type JourneyPage = { slug: string; label: string; goals?: string[] };

const read = (key: string): unknown => {
	try {
		return JSON.parse(localStorage.getItem(key) ?? 'null');
	} catch {
		return null;
	}
};
const write = (key: string, value: unknown) => {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch {
		// Storage unavailable: choices still apply for this visit.
	}
};

export const readPicks = (): string[] => {
	const picks = read(GOALS_KEY);
	return Array.isArray(picks) ? picks : [];
};
export const savePicks = (picks: string[]) => write(GOALS_KEY, picks);

export const readPlan = (): string[] | null => {
	const plan = read(PLAN_KEY);
	return Array.isArray(plan) ? plan : null;
};

/** Confirm the ticked cards: they become the plan ("Not sure yet" counts as no goals). */
export const confirmPicks = (picks: string[]) => {
	savePicks(picks);
	const plan = picks.filter((goal) => goal !== 'unsure');
	write(PLAN_KEY, plan);
	return plan;
};

/** Whether a page belongs in the journey for this plan (no plan: every page does). */
export const inJourney = (page: JourneyPage, plan: string[] | null) =>
	!plan || !page.goals || page.goals.some((goal) => plan.includes(goal));

/** The guide pages (from TopicPage's data-journey) and this page's slug. */
export const journeyData = () => {
	const article = document.querySelector<HTMLElement>('[data-journey]');
	const pages: JourneyPage[] = JSON.parse(article?.dataset.journey ?? '[]');
	return { article, pages, slug: article?.dataset.slug };
};

/** First page after `slug` that's in the journey for this plan. */
export const nextInJourney = (pages: JourneyPage[], slug: string | undefined, plan: string[] | null) => {
	const here = pages.findIndex((page) => page.slug === slug);
	return pages.slice(here + 1).find((page) => inJourney(page, plan));
};
