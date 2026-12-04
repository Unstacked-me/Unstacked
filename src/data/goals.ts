/**
 * The four money goals: used for the home page cards and the
 * "What are your goals?" picker. Icons are filled (16×16 from Bootstrap Icons, or 24×24).
 */
export type GoalId = 'home' | 'debt' | 'wealth' | 'invest' | 'credit' | 'unsure';

export interface GoalIcon {
	viewBox: string;
	paths: string[];
}

export const goalIcons: Record<GoalId, GoalIcon> = {
	// Home Ownership — Bootstrap Icons: bi-house-fill
	home: {
		viewBox: '0 0 16 16',
		paths: [
			'M8.707 1.5a1 1 0 0 0-1.414 0L.646 8.146a.5.5 0 0 0 .708.708L8 2.207l6.646 6.647a.5.5 0 0 0 .708-.708L13 5.793V2.5a.5.5 0 0 0-.5-.5h-1a.5.5 0 0 0-.5.5v1.293z',
			'm8 3.293 6 6V13.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 13.5V9.293z',
		],
	},
	// Reducing debt — Bootstrap Icons: bi-wallet-fill
	debt: {
		viewBox: '0 0 16 16',
		paths: [
			'M1.5 2A1.5 1.5 0 0 0 0 3.5v2h6a.5.5 0 0 1 .5.5c0 .253.08.644.306.958.207.288.557.542 1.194.542s.987-.254 1.194-.542C9.42 6.644 9.5 6.253 9.5 6a.5.5 0 0 1 .5-.5h6v-2A1.5 1.5 0 0 0 14.5 2z',
			'M16 6.5h-5.551a2.7 2.7 0 0 1-.443 1.042C9.613 8.088 8.963 8.5 8 8.5s-1.613-.412-2.006-.958A2.7 2.7 0 0 1 5.551 6.5H0v6A1.5 1.5 0 0 0 1.5 14h13a1.5 1.5 0 0 0 1.5-1.5z',
		],
	},
	// Growing Wealth — Bootstrap Icons: bi-piggy-bank-fill
	wealth: {
		viewBox: '0 0 16 16',
		paths: [
			'M7.964 1.527c-2.977 0-5.571 1.704-6.32 4.125h-.55A1 1 0 0 0 .11 6.824l.254 1.46a1.5 1.5 0 0 0 1.478 1.243h.263c.3.513.688.978 1.145 1.382l-.729 2.477a.5.5 0 0 0 .48.641h2a.5.5 0 0 0 .471-.332l.482-1.351c.635.173 1.31.267 2.011.267.707 0 1.388-.095 2.028-.272l.543 1.372a.5.5 0 0 0 .465.316h2a.5.5 0 0 0 .478-.645l-.761-2.506C13.81 9.895 14.5 8.559 14.5 7.069q0-.218-.02-.431c.261-.11.508-.266.705-.444.315.306.815.306.815-.417 0 .223-.5.223-.461-.026a1 1 0 0 0 .09-.255.7.7 0 0 0-.202-.645.58.58 0 0 0-.707-.098.74.74 0 0 0-.375.562c-.024.243.082.48.32.654a2 2 0 0 1-.259.153c-.534-2.664-3.284-4.595-6.442-4.595m7.173 3.876a.6.6 0 0 1-.098.21l-.044-.025c-.146-.09-.157-.175-.152-.223a.24.24 0 0 1 .117-.173c.049-.027.08-.021.113.012a.2.2 0 0 1 .064.199m-8.999-.65a.5.5 0 1 1-.276-.96A7.6 7.6 0 0 1 7.964 3.5c.763 0 1.497.11 2.18.315a.5.5 0 1 1-.287.958A6.6 6.6 0 0 0 7.964 4.5c-.64 0-1.255.09-1.826.254ZM5 6.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0',
		],
	},
	// Investing — Material Symbols: finance_mode
	invest: {
		viewBox: '0 0 24 24',
		paths: [
			'M8,13.65V6h3v7.65l-1.5-1.4L8,13.65Zm5,1.5V2h3V12.15l-3,3ZM3,18.6V10H6v5.6l-3,3Zm0,2.45L9.45,14.6L13,17.65l5.6-5.6H17v-2h5v5H20v-1.6l-6.9,6.9L9.55,17.3L5.8,21.05H3Z',
		],
	},
	// Building credit score — Bootstrap Icons: bi-credit-card-fill
	credit: {
		viewBox: '0 0 16 16',
		paths: [
			'M0 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1H0zm0 3v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7zm3 2h1a1 1 0 0 1 1 1v1a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-1a1 1 0 0 1 1-1',
		],
	},
	// Not sure yet — Bootstrap Icons: bi-three-dots
	unsure: {
		viewBox: '0 0 16 16',
		paths: [
			'M3 9.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3m5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3m5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3',
		],
	},
};

export const goals: { id: GoalId; label: string }[] = [
	{ id: 'home', label: 'Home Ownership' },
	{ id: 'debt', label: 'Reducing Debt' },
	{ id: 'wealth', label: 'Growing Wealth' },
	{ id: 'invest', label: 'Investing' },
	{ id: 'credit', label: 'Building credit score' },
	{ id: 'unsure', label: 'Not sure yet' },
];
