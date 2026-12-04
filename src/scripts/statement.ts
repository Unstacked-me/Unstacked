/**
 * Reading bank statement CSV exports, in the browser.
 * Every bank lays its file out differently, so columns are found by their header
 * names, or (for files with no header row) by what the cells look like.
 */
import { statementRules } from '../data/statementRules';

/** Index of each column in the file (-1 when there isn't one). */
export interface Columns {
	date: number;
	description: number;
	/** Extra text to sort by, e.g. Starling's "Reference" next to "Counter Party" (-1 if none). */
	reference: number;
	/** One signed amount column… */
	amount: number;
	/** …or separate money in / money out columns. */
	moneyIn: number;
	moneyOut: number;
}

export interface Transaction {
	/** Stable across re-reads: "<file>:<row>". */
	key: string;
	date: Date | null;
	dateText: string;
	description: string;
	/** Reference text from the file, if any (used for sorting, shown on hover). */
	reference: string;
	/** Positive = money in, negative = money out. */
	amount: number;
	/** Groups transactions from the same shop or payee. */
	payee: string;
}

const norm = (cell: string) => cell.trim().toLowerCase().replace(/\s+/g, ' ');

// Header names, best first.
const DESCRIPTION = ['name', 'payee', 'counter party', 'counterparty', 'merchant', 'description', 'transaction description', 'narrative', 'details', 'memo', 'reference'];
const isDate = (h: string) => /\bdate\b/.test(h);
const isAmount = (h: string) => h === 'amount' || h === 'value' || /^amount ?\(/.test(h) || h === 'transaction amount';
const isIn = (h: string) => /^(money in|paid in|credit|credits|credit amount|in)\b/.test(h);
const isOut = (h: string) => /^(money out|paid out|debit|debits|debit amount|out|withdrawn|withdrawals?)\b/.test(h);

/** Turns "£1,234.50", "-12.00", "(12.00)", "12.00 DR" into a number (null if it isn't one). */
export const parseAmount = (text: string | undefined): number | null => {
	if (!text) return null;
	const t = text.trim();
	if (!t) return null;
	const negative = /^-|^\(.*\)$|-$|\bdr\b/i.test(t.replace(/£/g, '').trim()) || /^£\s*-/.test(t);
	const digits = t.replace(/[^\d.]/g, '');
	if (!digits || !/\d/.test(digits)) return null;
	const value = Number(digits);
	if (!Number.isFinite(value)) return null;
	return negative ? -value : value;
};

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** UK-style dates: 2025-03-01, 01/03/2025, 01-03-25, 1 Mar 2025. */
export const parseDate = (text: string | undefined): Date | null => {
	if (!text) return null;
	const t = text.trim();
	const year = (y: string) => (y.length === 2 ? 2000 + Number(y) : Number(y));
	let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
	if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
	m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
	if (m) return new Date(Date.UTC(year(m[3]), +m[2] - 1, +m[1]));
	m = t.match(/^(\d{1,2})[ -]([a-z]{3})[a-z]*[ -,]*(\d{2,4})/i);
	if (m) {
		const month = MONTHS.indexOf(m[2].toLowerCase());
		if (month >= 0) return new Date(Date.UTC(year(m[3]), month, +m[1]));
	}
	return null;
};

/** Finds the header row and columns. Falls back to guessing from the cells. */
export const detectColumns = (rows: string[][]): { headerRow: number; columns: Columns } => {
	for (let r = 0; r < Math.min(rows.length, 20); r++) {
		const headers = rows[r].map(norm);
		let description = -1;
		for (const name of DESCRIPTION) {
			description = headers.indexOf(name);
			if (description >= 0) break;
		}
		const reference = ['reference', 'description', 'memo', 'notes and #tags', 'notes']
			.map((name) => headers.indexOf(name))
			.find((i) => i >= 0 && i !== description) ?? -1;
		const columns: Columns = {
			date: headers.findIndex(isDate),
			description,
			reference,
			amount: headers.findIndex(isAmount),
			moneyIn: headers.findIndex(isIn),
			moneyOut: headers.findIndex(isOut),
		};
		if (description >= 0 && (columns.amount >= 0 || (columns.moneyIn >= 0 && columns.moneyOut >= 0))) {
			return { headerRow: r, columns };
		}
	}

	// No header row: score each column by what its cells look like.
	const sample = rows.slice(0, 40);
	const width = Math.max(0, ...sample.map((row) => row.length));
	const score = (test: (cell: string) => boolean) =>
		Array.from({ length: width }, (_, c) => sample.filter((row) => row[c] && test(row[c])).length);
	const dates = score((cell) => parseDate(cell) !== null);
	const numbers = score((cell) => parseAmount(cell) !== null && !parseDate(cell));
	const textLength = Array.from({ length: width }, (_, c) =>
		sample.reduce((sum, row) => sum + (row[c] && parseAmount(row[c]) === null ? row[c].length : 0), 0),
	);
	const best = (scores: number[], skip: number[] = []) =>
		scores.reduce((bestIndex, value, i) => (!skip.includes(i) && (bestIndex < 0 || value > scores[bestIndex]) ? i : bestIndex), -1);
	const date = best(dates);
	const description = best(textLength, [date]);
	// The first numeric column is usually the amount; a later one is often the balance.
	const amount = numbers.findIndex((n, i) => i !== date && n >= sample.length * 0.6);
	return { headerRow: -1, columns: { date, description, reference: -1, amount, moneyIn: -1, moneyOut: -1 } };
};

/** Groups the same shop/payee: drops card wording, numbers and dates, keeps the first couple of words. */
export const payeeOf = (description: string) =>
	description
		.toLowerCase()
		.replace(/\b(card payment to|card payment|contactless|visa|debit card|purchase|pos|payment to|payment from|direct debit|standing order|faster payment|bill payment|on \d.*)\b/g, ' ')
		.replace(/[^a-z& ]+/g, ' ')
		.replace(/\s+/g, ' ')
		.trim()
		.split(' ')
		.slice(0, 2)
		.join(' ');

/** Reads the transactions from one file's rows. `flip` swaps money in and out (for files that show spending as positive). */
export const readTransactions = (rows: string[][], fileIndex: number, headerRow: number, columns: Columns, flip: boolean) => {
	const transactions: Transaction[] = [];
	rows.forEach((row, r) => {
		if (r <= headerRow) return;
		const description = (row[columns.description] ?? '').trim();
		let amount: number | null;
		if (columns.amount >= 0) {
			amount = parseAmount(row[columns.amount]);
		} else {
			const moneyIn = parseAmount(row[columns.moneyIn]);
			const moneyOut = parseAmount(row[columns.moneyOut]);
			amount = moneyIn === null && moneyOut === null ? null : Math.abs(moneyIn ?? 0) - Math.abs(moneyOut ?? 0);
		}
		if (!description || amount === null || amount === 0) return;
		const dateText = (row[columns.date] ?? '').trim();
		transactions.push({
			key: `${fileIndex}:${r}`,
			date: parseDate(dateText),
			dateText,
			description,
			reference: columns.reference >= 0 ? (row[columns.reference] ?? '').trim() : '',
			amount: flip ? -amount : amount,
			payee: payeeOf(description) || description.toLowerCase(),
		});
	});
	return transactions;
};

/** The budget item a transaction most likely belongs to ('' when no rule matches). */
export const categorise = (transaction: Transaction) => {
	const text = `${transaction.description} ${transaction.reference}`.toLowerCase();
	const dir = transaction.amount >= 0 ? 'in' : 'out';
	return statementRules.find((rule) => (!rule.dir || rule.dir === dir) && rule.match.test(text))?.item ?? '';
};

/** How many months the transactions cover (at least one). */
export const monthsCovered = (transactions: Transaction[]) => {
	const times = transactions.map((t) => t.date?.getTime()).filter((t): t is number => t !== undefined);
	if (times.length < 2) return 1;
	const days = (Math.max(...times) - Math.min(...times)) / 86_400_000 + 1;
	return Math.max(1, days / (365.25 / 12));
};
