/**
 * Chart.js set-up shared by the budget summary and the statement importer.
 *
 * Colours follow one rule everywhere, in the brand purple: money out is the strong
 * purple, money in a lighter lavender (checked for colour-blind separation and 3:1
 * contrast in light and dark mode).
 * Charts redraw in the right colours when the theme changes.
 */
import {
	ArcElement,
	BarController,
	BarElement,
	CategoryScale,
	Chart,
	Legend,
	LinearScale,
	PieController,
	Tooltip,
	type ChartConfiguration,
	type Plugin,
} from 'chart.js';

Chart.register(ArcElement, PieController, BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

export const pounds = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 });

const isDark = () => {
	const theme = document.documentElement.dataset.theme;
	return theme === 'dark' || (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
};

/** The chart colours for the current theme. */
export const chartColours = () => {
	const dark = isDark();
	return {
		moneyIn: dark ? '#b27ef2' : '#ad74f2',
		moneyOut: dark ? '#9d2cf5' : '#6e00c8',
		/** De-emphasis, e.g. "Not sorted yet". */
		muted: dark ? '#6b6b6b' : '#b3b3b3',
		text: dark ? '#f5f5f5' : '#231f20',
		textMuted: dark ? 'rgba(245,245,245,0.65)' : 'rgba(35,31,32,0.65)',
		grid: dark ? 'rgba(255,255,255,0.08)' : 'rgba(35,31,32,0.08)',
		tooltip: dark ? '#f5f5f5' : '#231f20',
		tooltipText: dark ? '#231f20' : '#ffffff',
		/** Pie slices: five steps of brand purple, most prominent first (light: dark → light; dark: the reverse). */
		slices: dark ? ['#ead9fc', '#cfa6f8', '#b277f5', '#9a45f0', '#7d1fd9'] : ['#3f0472', '#5e05b0', '#8020e0', '#a560f0', '#c08af5'],
		/** Card background, for the gaps between slices. */
		surface: dark ? '#242424' : '#ffffff',
		/** Spending more than comes in: the status red, with a label beside it. */
		shortfall: dark ? '#eb6263' : '#dc3c3d',
		/** Slices picked out as a warning (e.g. small purchases that stack up): four steps of the status red. */
		warning: dark ? ['#f7b3b3', '#eb6263', '#d33a3b', '#a82828'] : ['#a3171d', '#dc3c3d', '#ea7273', '#f4a7a7'],
	};
};

/** Calls `redraw` whenever the site's theme or the OS setting changes. */
const onThemeChange = (redraw: () => void) => {
	new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
	matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redraw);
};

// Canvas text can't inherit, so copy the page's font.
Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
const font = { size: 12 };

const tooltip = () => {
	const c = chartColours();
	return {
		backgroundColor: c.tooltip,
		titleColor: c.tooltipText,
		bodyColor: c.tooltipText,
		footerColor: c.tooltipText,
		titleFont: { ...font, weight: 600 as const },
		bodyFont: font,
		footerFont: { ...font, weight: 400 as const },
		padding: 10,
		cornerRadius: 8,
		boxPadding: 4,
		displayColors: false,
	};
};

/** Writes each bar's value just past its end, so the figures read without hovering. */
const valueLabels: Plugin<'bar'> = {
	id: 'valueLabels',
	afterDatasetsDraw(chart) {
		const { ctx } = chart;
		const meta = chart.getDatasetMeta(0);
		const data = chart.data.datasets[0]?.data as number[];
		ctx.save();
		ctx.font = `600 12px ${Chart.defaults.font.family}`;
		ctx.fillStyle = chartColours().text;
		ctx.textBaseline = 'middle';
		meta.data.forEach((bar, i) => {
			const { x, y } = bar.getProps(['x', 'y'], true);
			ctx.fillText(pounds.format(data[i] ?? 0), x + 6, y);
		});
		ctx.restore();
	},
};

export interface RankedBar {
	label: string;
	value: number;
	/** Grey it out (e.g. "Not sorted yet"). */
	muted?: boolean;
}

/**
 * Horizontal bars, largest first, one hue (money out), each labelled with its value.
 * `share` is what the tooltip's percentage is of (e.g. money in).
 */
export const rankedBars = (canvas: HTMLCanvasElement) => {
	let bars: RankedBar[] = [];
	let shareOf = 0;
	let shareLabel = '';

	const colours = () => bars.map((bar) => (bar.muted ? chartColours().muted : chartColours().moneyOut));
	const config: ChartConfiguration<'bar'> = {
		type: 'bar',
		data: { labels: [], datasets: [{ data: [], backgroundColor: [], borderRadius: 4, borderSkipped: 'start', barPercentage: 0.7, categoryPercentage: 1 }] },
		options: {
			indexAxis: 'y',
			maintainAspectRatio: false,
			animation: { duration: 400 },
			layout: { padding: { right: 72 } },
			interaction: { mode: 'index', axis: 'y', intersect: false },
			scales: {
				x: { beginAtZero: true, display: false, grace: 0 },
				y: { grid: { display: false }, border: { display: false }, ticks: { font, color: chartColours().text, padding: 6 } },
			},
			plugins: {
				legend: { display: false },
				tooltip: {
					...tooltip(),
					callbacks: {
						label: (item) => `${pounds.format(item.parsed.x ?? 0)} a month`,
						footer: (items) => {
							const value = items[0]?.parsed.x ?? 0;
							return shareOf > 0 ? `${Math.round((value / shareOf) * 100)}% of ${shareLabel}` : '';
						},
					},
				},
			},
		},
		plugins: [valueLabels],
	};
	const chart = new Chart(canvas, config);

	const paint = () => {
		chart.data.datasets[0].backgroundColor = colours();
		chart.options.scales!.y!.ticks!.color = chartColours().text;
		chart.options.plugins!.tooltip = { ...chart.options.plugins!.tooltip, ...tooltip() };
	};
	onThemeChange(() => {
		paint();
		chart.update('none');
	});

	return {
		update(next: RankedBar[], share = 0, label = '') {
			bars = [...next].sort((a, b) => Number(!!a.muted) - Number(!!b.muted) || b.value - a.value);
			shareOf = share;
			shareLabel = label;
			chart.data.labels = bars.map((bar) => bar.label);
			chart.data.datasets[0].data = bars.map((bar) => bar.value);
			paint();
			chart.update();
		},
	};
};

/** Columns per month: money in beside money out. */
export const monthColumns = (canvas: HTMLCanvasElement) => {
	const config: ChartConfiguration<'bar'> = {
		type: 'bar',
		data: {
			labels: [],
			datasets: [
				{ label: 'Money in', data: [], borderRadius: 4, borderSkipped: 'start', barPercentage: 0.85, categoryPercentage: 0.7 },
				{ label: 'Money out', data: [], borderRadius: 4, borderSkipped: 'start', barPercentage: 0.85, categoryPercentage: 0.7 },
			],
		},
		options: {
			maintainAspectRatio: false,
			animation: { duration: 400 },
			interaction: { mode: 'index', intersect: false },
			scales: {
				x: { grid: { display: false }, border: { display: false }, ticks: { font } },
				y: {
					beginAtZero: true,
					border: { display: false },
					ticks: { font, maxTicksLimit: 5, callback: (value) => pounds.format(Number(value)) },
				},
			},
			plugins: {
				legend: {
					position: 'top',
					align: 'start',
					labels: { font, boxWidth: 10, boxHeight: 10, useBorderRadius: true, borderRadius: 2, padding: 14 },
				},
				tooltip: {
					...tooltip(),
					displayColors: true,
					callbacks: {
						label: (item) => ` ${item.dataset.label}: ${pounds.format(item.parsed.y ?? 0)}`,
						footer: (items) => {
							const [moneyIn, moneyOut] = [items[0]?.parsed.y ?? 0, items[1]?.parsed.y ?? 0];
							const left = moneyIn - moneyOut;
							return left >= 0 ? `${pounds.format(left)} left over` : `${pounds.format(-left)} overspent`;
						},
					},
				},
			},
		},
	};
	const chart = new Chart(canvas, config);

	const paint = () => {
		const c = chartColours();
		chart.data.datasets[0].backgroundColor = c.moneyIn;
		chart.data.datasets[1].backgroundColor = c.moneyOut;
		const { x, y } = chart.options.scales!;
		x!.ticks!.color = c.textMuted;
		y!.ticks!.color = c.textMuted;
		y!.grid = { color: c.grid };
		chart.options.plugins!.legend!.labels!.color = c.text;
		chart.options.plugins!.tooltip = { ...chart.options.plugins!.tooltip, ...tooltip() };
	};
	paint();
	onThemeChange(() => {
		paint();
		chart.update('none');
	});

	return {
		update(months: { label: string; moneyIn: number; moneyOut: number }[]) {
			chart.data.labels = months.map((m) => m.label);
			chart.data.datasets[0].data = months.map((m) => m.moneyIn);
			chart.data.datasets[1].data = months.map((m) => m.moneyOut);
			chart.update();
		},
	};
};

/**
 * A pie of how a whole (money in, or money out when that's bigger) splits. Slices keep
 * their order and colour whatever their size; `muted` ones (e.g. "Left over") are grey.
 * A shortfall (spending more than comes in) shows as a red ring around the outside,
 * going as far round as its share of money out.
 * The page draws its own legend, so `onPaint` hands back each slice's colour.
 */
export const pieChart = (canvas: HTMLCanvasElement, onPaint?: (colours: string[]) => void) => {
	let total = 0;
	let wholeLabel = '';
	let muted: boolean[] = [];
	let shortfall = 0;
	// Datasets, outside in: the shortfall ring, a see-through gap, then the pie.
	const RING = 0;
	const GAP = 1;
	const PIE = 2;
	const config: ChartConfiguration<'pie'> = {
		type: 'pie',
		data: {
			labels: [],
			datasets: [
				{ data: [], weight: 0.13, borderWidth: 0, borderRadius: 3, hoverOffset: 0 },
				{ data: [1], weight: 0.06, borderWidth: 0, backgroundColor: 'transparent', hoverBackgroundColor: 'transparent' },
				{ data: [], borderWidth: 2, hoverOffset: 6 },
			],
		},
		options: {
			maintainAspectRatio: false,
			animation: { duration: 400 },
			layout: { padding: 6 },
			plugins: {
				legend: { display: false },
				tooltip: {
					...tooltip(),
					// Only the pie's slices and the red part of the ring.
					filter: (item) => total > 0 && (item.datasetIndex === PIE || (item.datasetIndex === RING && item.dataIndex === 0)),
					callbacks: {
						title: (items) => (items[0]?.datasetIndex === RING ? 'Shortfall' : String(items[0]?.label ?? '')),
						label: (item) => `${pounds.format(Number(item.raw))} a month`,
						footer: (items) => {
							const item = items[0];
							if (!item || total <= 0) return '';
							const share = `${Math.round((Number(item.raw) / total) * 100)}%`;
							return item.datasetIndex === RING ? `${share} of money out isn't covered by money in` : `${share} of ${wholeLabel}`;
						},
					},
				},
			},
		},
	};
	const chart = new Chart(canvas, config);

	const colours = () => {
		const c = chartColours();
		let next = 0;
		return muted.map((grey) => (grey ? c.muted : c.slices[next++ % c.slices.length]));
	};
	const paint = () => {
		const c = chartColours();
		const pie = chart.data.datasets[PIE];
		// Nothing filled in yet: one grey circle.
		pie.backgroundColor = total > 0 ? colours() : [c.muted];
		pie.borderColor = c.surface;
		pie.hoverBorderColor = c.surface;
		chart.data.datasets[RING].backgroundColor = [c.shortfall, 'transparent'];
		chart.data.datasets[RING].hoverBackgroundColor = [c.shortfall, 'transparent'];
		chart.options.plugins!.tooltip = { ...chart.options.plugins!.tooltip, ...tooltip() };
		onPaint?.(colours());
	};
	onThemeChange(() => {
		paint();
		chart.update('none');
	});

	return {
		/** `short`: how much more goes out than comes in (0 if none); the ring's share is of the pie's total. */
		update(slices: { label: string; value: number; muted?: boolean }[], whole = 'the total', short = 0) {
			total = slices.reduce((sum, slice) => sum + slice.value, 0);
			wholeLabel = whole;
			muted = slices.map((slice) => !!slice.muted);
			shortfall = total > 0 ? Math.min(short, total) : 0;
			chart.data.labels = total > 0 ? slices.map((slice) => slice.label) : ['Nothing yet'];
			chart.data.datasets[PIE].data = total > 0 ? slices.map((slice) => slice.value) : [1];
			chart.data.datasets[RING].data = [shortfall, total - shortfall];
			// No shortfall: hide the ring and gap so the pie uses the full size.
			chart.setDatasetVisibility(RING, shortfall > 0);
			chart.setDatasetVisibility(GAP, shortfall > 0);
			paint();
			chart.update();
		},
		/** Re-measure, e.g. after the chart's screen was hidden when it was drawn. */
		resize: () => chart.resize(),
		/** The ring's colour, for the legend. */
		shortfallColour: () => chartColours().shortfall,
	};
};

/**
 * A pie of a whole with some slices picked out in red (`highlight`) and the rest in
 * brand purple, e.g. how much of spending goes on small things that stack up.
 * The page draws its own legend, so `onPaint` hands back each slice's colour.
 */
export const highlightPie = (canvas: HTMLCanvasElement, onPaint?: (colours: string[]) => void) => {
	let slices: { label: string; value: number; highlight?: boolean }[] = [];
	let wholeLabel = '';
	const total = () => slices.reduce((sum, slice) => sum + slice.value, 0);

	const chart = new Chart(canvas, {
		type: 'pie',
		data: { labels: [], datasets: [{ data: [], borderWidth: 2, hoverOffset: 6 }] },
		options: {
			maintainAspectRatio: false,
			animation: { duration: 500 },
			layout: { padding: 6 },
			plugins: {
				legend: { display: false },
				tooltip: {
					...tooltip(),
					callbacks: {
						label: (item) => `${pounds.format(Number(item.raw))} a month`,
						footer: (items) => (total() > 0 ? `${Math.round((Number(items[0]?.raw ?? 0) / total()) * 100)}% of ${wholeLabel}` : ''),
					},
				},
			},
		},
	});

	const colours = () => {
		const c = chartColours();
		let red = 0;
		let purple = 0;
		return slices.map((slice) => (slice.highlight ? c.warning[red++ % c.warning.length] : c.slices[purple++ % c.slices.length]));
	};
	const paint = () => {
		const c = chartColours();
		const pie = chart.data.datasets[0];
		pie.backgroundColor = colours();
		pie.borderColor = c.surface;
		pie.hoverBorderColor = c.surface;
		chart.options.plugins!.tooltip = { ...chart.options.plugins!.tooltip, ...tooltip() };
		onPaint?.(colours());
	};
	onThemeChange(() => {
		paint();
		chart.update('none');
	});

	return {
		update(next: { label: string; value: number; highlight?: boolean }[], whole = 'the total') {
			slices = next.filter((slice) => slice.value > 0);
			wholeLabel = whole;
			chart.data.labels = slices.map((slice) => slice.label);
			chart.data.datasets[0].data = slices.map((slice) => slice.value);
			paint();
			chart.update();
		},
		resize: () => chart.resize(),
	};
};
