/**
 * Menu icons (navbar tabs, sidebar headings). Rendered by MenuIcon.astro.
 *
 * Two kinds:
 * - `stroke`: outline drawn with a stroke (24×24 viewBox).
 * - `fill`: solid shapes, e.g. Bootstrap Icons (16×16 viewBox, MIT licence).
 * `selected` (optional) is shown instead while the tab is selected.
 */
export type Icon = 'goals' | 'info' | 'download' | 'article';

export interface IconDef {
	kind: 'stroke' | 'fill';
	viewBox: string;
	paths: string[];
	selected?: string[];
}

export const icons: Record<Icon, IconDef> = {
	// Unstack Me — bi-person-workspace
	goals: {
		kind: 'fill',
		viewBox: '0 0 16 16',
		paths: [
			'M4 16s-1 0-1-1 1-4 5-4 5 3 5 4-1 1-1 1zm4-5.95a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',
			'M2 1a2 2 0 0 0-2 2v9.5A1.5 1.5 0 0 0 1.5 14h.653a5.4 5.4 0 0 1 1.066-2H1V3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v9h-2.219c.554.654.89 1.373 1.066 2h.653a1.5 1.5 0 0 0 1.5-1.5V3a2 2 0 0 0-2-2z',
		],
	},
	// Information — "i" in a rounded square
	info: {
		kind: 'stroke',
		viewBox: '0 0 24 24',
		paths: ['M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm7 8v6m0-9.5v.5'],
	},
	// Downloadables — bi-file-earmark-arrow-down (filled version when selected)
	download: {
		kind: 'fill',
		viewBox: '0 0 16 16',
		paths: [
			'M8.5 6.5a.5.5 0 0 0-1 0v3.793L6.354 9.146a.5.5 0 1 0-.708.708l2 2a.5.5 0 0 0 .708 0l2-2a.5.5 0 0 0-.708-.708L8.5 10.293z',
			'M14 14V4.5L9.5 0H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2M9.5 3A1.5 1.5 0 0 0 11 4.5h2V14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1h5.5z',
		],
		selected: [
			'M9.293 0H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V4.707A1 1 0 0 0 13.707 4L10 .293A1 1 0 0 0 9.293 0M9.5 3.5v-2l3 3h-2a1 1 0 0 1-1-1m-1 4v3.793l1.146-1.147a.5.5 0 0 1 .708.708l-2 2a.5.5 0 0 1-.708 0l-2-2a.5.5 0 0 1 .708-.708L7.5 11.293V7.5a.5.5 0 0 1 1 0',
		],
	},
	// Articles — bi-file-earmark-text
	article: {
		kind: 'fill',
		viewBox: '0 0 16 16',
		paths: [
			'M5.5 7a.5.5 0 0 0 0 1h5a.5.5 0 0 0 0-1zM5 9.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5a.5.5 0 0 1-.5-.5m0 2a.5.5 0 0 1 .5-.5h2a.5.5 0 0 1 0 1h-2a.5.5 0 0 1-.5-.5',
			'M9.5 0H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V4.5zm0 1v2A1.5 1.5 0 0 0 11 4.5h2V14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1z',
		],
	},
};
