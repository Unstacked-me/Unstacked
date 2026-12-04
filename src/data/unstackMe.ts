import type { Icon } from './icons';
import type { GoalId } from './goals';

export interface SidebarItem {
	label: string;
	/** Page address: `${basePath}/${slug}`. */
	slug: string;
	/** Shown greyed out with "(coming soon)" and not clickable. */
	comingSoon?: boolean;
	/**
	 * Guided start: on this page, the items after it are hidden (sidebar and mobile
	 * bar) until the visitor has been further into the section.
	 */
	guidedStart?: boolean;
	/**
	 * Only part of the visitor's journey when one of these goals was picked on
	 * "What are your goals?". Items without `goals` always show.
	 */
	goals?: GoalId[];
}

export interface SidebarSection {
	title: string;
	icon?: Icon;
	/** Expanded when the page loads (on desktop). */
	open?: boolean;
	items: SidebarItem[];
}

/** Sidebar for /unstackme. Each item links to its own page, /unstackme/<slug>. */
export const unstackMeSidebar: SidebarSection[] = [
	{
		title: 'Unstack Me',
		icon: 'goals',
		open: true,
		items: [
			{ label: 'What is Unstacked?', slug: 'what-is-unstacked', guidedStart: true },
			{ label: 'What are your goals?', slug: 'what-are-your-goals', guidedStart: true },
			{ label: 'Overview', slug: 'overview' },
			{ label: 'What are we working with?', slug: 'what-are-we-working-with' },
			{ label: 'Budgeting', slug: 'budgeting' },
			{ label: 'Priorities', slug: 'priorities' },
			{ label: 'Emergency buffer', slug: 'emergency-buffer' },
			{ label: 'Bad debt', slug: 'bad-debt', goals: ['debt'] },
			{ label: 'Pension matching', slug: 'pension-matching' },
			{ label: 'Full emergency fund', slug: 'full-emergency-fund' },
			{ label: 'Home ownership', slug: 'home-ownership', goals: ['home'] },
			{ label: 'Investing', slug: 'investing', comingSoon: true, goals: ['invest', 'wealth'] },
			{ label: 'Business', slug: 'business', comingSoon: true, goals: ['wealth'] },
			{ label: 'Maintaining', slug: 'maintaining' },
			{ label: 'Summary', slug: 'summary' },
		],
	},
	{
		title: 'Advanced Investing',
		// Placeholder: add this section's pages here when they exist.
		items: [],
	},
];

/** Every item in order, across all sections. */
export const allItems = (sections: SidebarSection[]) => sections.flatMap((section) => section.items);

/** Position of the current page in `allItems` (-1 if it isn't one of them). */
export const journeyIndex = (sections: SidebarSection[], current?: string) =>
	allItems(sections).findIndex((item) => item.slug === current);

/**
 * True for items that start hidden because the current page is a guided start and
 * they come after it. (A script un-hides them for visitors who have been further.)
 */
export const hiddenOnGuidedStart = (sections: SidebarSection[], current: string | undefined, item: SidebarItem) => {
	const items = allItems(sections);
	const here = items.findIndex((i) => i.slug === current);
	return here >= 0 && !!items[here].guidedStart && items.indexOf(item) > here;
};

/** Guide pages in reading order (coming-soon items have no page, so they're skipped). */
export const guidePages = (sections: SidebarSection[]) => allItems(sections).filter((item) => !item.comingSoon);

/** Where a guide sits in the journey: step number, total, and the pages either side. */
export const guidePosition = (sections: SidebarSection[], slug: string) => {
	const pages = guidePages(sections);
	const index = pages.findIndex((page) => page.slug === slug);
	return {
		step: index + 1,
		total: pages.length,
		previous: index > 0 ? pages[index - 1] : undefined,
		next: index >= 0 && index < pages.length - 1 ? pages[index + 1] : undefined,
	};
};

/** Value for an item's `data-goals` attribute (read by the goal filter scripts). */
export const goalsAttr = (item: SidebarItem) => item.goals?.join(' ');
