/**
 * Reading bank statements saved as PDFs, in the browser (with Mozilla's pdf.js, loaded
 * only when someone picks a PDF). Nothing is uploaded.
 *
 * A PDF doesn't hold a table, just bits of text placed on the page, so the table is
 * rebuilt: text at the same height becomes a line, the column headings ("Date",
 * "Paid out", "Balance"…) say which column each piece belongs to, wrapped descriptions
 * are joined back up, and dates printed once per day are carried down. The result is
 * the same rows a CSV gives, so the rest of the importer treats it just like one.
 *
 * Scanned (picture-only) statements have no text to read, so they're turned away with
 * a message rather than guessed at.
 */
import { parseAmount, parseDate } from './statement';

export type PdfProblem = 'scanned' | 'password' | 'no-table' | 'broken';

export class PdfStatementError extends Error {
	constructor(public problem: PdfProblem) {
		super(problem);
	}
}

interface Cell {
	text: string;
	x0: number;
	x1: number;
}
interface Line {
	y: number;
	height: number;
	cells: Cell[];
}

const loadPdfJs = async () => {
	const pdfjs = await import('pdfjs-dist');
	const { default: workerSrc } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
	pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
	return pdfjs;
};

/** Each page's text, grouped into lines (top to bottom) of cells (left to right). */
const readLines = async (data: ArrayBuffer) => {
	const pdfjs = await loadPdfJs();
	let pdf;
	try {
		pdf = await pdfjs.getDocument({ data, isEvalSupported: false }).promise;
	} catch (error) {
		throw new PdfStatementError((error as Error)?.name === 'PasswordException' ? 'password' : 'broken');
	}
	const pages: Line[][] = [];
	let pieces = 0;
	for (let p = 1; p <= pdf.numPages; p++) {
		const page = await pdf.getPage(p);
		const content = await page.getTextContent();
		const items = content.items
			.filter((item): item is (typeof content.items)[number] & { str: string; transform: number[]; width: number; height: number } => 'str' in item)
			.filter((item) => item.str.trim())
			.map((item) => ({
				text: item.str,
				x0: item.transform[4],
				x1: item.transform[4] + item.width,
				y: item.transform[5],
				height: item.height || Math.abs(item.transform[3]) || 8,
			}))
			.sort((a, b) => b.y - a.y || a.x0 - b.x0);
		pieces += items.length;

		const lines: Line[] = [];
		for (const item of items) {
			const line = lines.find((l) => Math.abs(l.y - item.y) <= Math.max(2, item.height * 0.4));
			if (line) line.cells.push(item);
			else lines.push({ y: item.y, height: item.height, cells: [item] });
		}
		for (const line of lines) {
			line.cells.sort((a, b) => a.x0 - b.x0);
			// Pieces close together are one cell ("Paid", "out" → "Paid out").
			const merged: Cell[] = [];
			for (const cell of line.cells) {
				const last = merged.at(-1);
				const gap = last ? cell.x0 - last.x1 : Infinity;
				if (last && gap < Math.max(3, line.height * 0.6)) {
					last.text += (gap > line.height * 0.12 && !last.text.endsWith(' ') ? ' ' : '') + cell.text;
					last.x1 = Math.max(last.x1, cell.x1);
				} else merged.push({ text: cell.text, x0: cell.x0, x1: cell.x1 });
			}
			line.cells = merged.map((cell) => ({ ...cell, text: cell.text.replace(/\s+/g, ' ').trim() }));
		}
		lines.sort((a, b) => b.y - a.y);
		pages.push(lines);
	}
	if (pieces < 10) throw new PdfStatementError('scanned');
	return pages;
};

// Column headings that mark the top of the transactions table.
const AMOUNT_HEADING = /\b(paid out|paid in|money out|money in|withdrawn|withdrawals?|deposits?|debits?|credits?|amount|balance|out|in)\b/i;
const isHeading = (line: Line) => {
	const text = line.cells.map((c) => c.text).join(' ');
	return /\bdate\b/i.test(text) && line.cells.filter((c) => AMOUNT_HEADING.test(c.text)).length >= 1 && line.cells.length >= 3;
};

// "12 Sep", "12 Sep 26", "12/09/2026" at the start of a cell (possibly followed by the description).
const DATE_START = /^(\d{1,2}(?:st|nd|rd|th)?[ /.-](?:[A-Za-z]{3,9}|\d{1,2})(?:[ /.-]\d{2,4})?)\b\s*(.*)$/;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const SKIP = /\b(brought forward|carried forward|continued (on|over)|page \d+ of \d+|balance (b\/f|c\/f))\b/i;

/** A full date, or a day and month name ("12 Sep") that gets its year later. */
const looksLikeDate = (text: string) =>
	parseDate(text) !== null || MONTHS.includes(text.match(/^\d{1,2}(?:st|nd|rd|th)?[ -]([A-Za-z]{3})/)?.[1].toLowerCase() ?? '');

const isNumber =(text: string) => parseAmount(text.replace(/\s*\b(cr|dr)\b\.?$/i, '')) !== null && /\d[.,]\d{2}\b/.test(text);

/**
 * Turns a PDF statement into CSV-like rows: the first row is the column headings.
 * Throws a PdfStatementError when it can't (scanned, password-protected, no table found).
 */
export const readPdfStatement = async (file: File): Promise<string[][]> => {
	const pages = await readLines(await file.arrayBuffer());

	// The statement's year, for dates printed without one ("12 Sep").
	const allText = pages.flat().map((l) => l.cells.map((c) => c.text).join(' ')).join('\n');
	const yearMatch = allText.match(/\b\d{1,2}(?:st|nd|rd|th)? [A-Za-z]{3,9},? (20\d{2})\b/) ?? allText.match(/\b\d{1,2}\/\d{1,2}\/(20\d{2})\b/) ?? allText.match(/\b(20\d{2})\b/);
	let year = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();
	let lastMonth = -1;
	const withYear = (date: string) => {
		const short = date.match(/^(\d{1,2})(?:st|nd|rd|th)?[ -]([A-Za-z]{3})[a-z]*$/);
		if (!short) return date;
		const month = MONTHS.indexOf(short[2].toLowerCase());
		if (month < 0) return date;
		// Running from December into January means a new year.
		if (lastMonth >= 0 && month < lastMonth - 6) year++;
		lastMonth = month;
		return `${short[1]} ${short[2]} ${year}`;
	};

	const headings: string[] = [];
	const rows: Record<string, string>[] = [];
	let found = false;

	for (const lines of pages) {
		let columns: (Cell & { name: string })[] = [];
		let previous: { line: Line; row: Record<string, string> } | null = null;
		let lastDate = '';

		for (const line of lines) {
			if (isHeading(line)) {
				columns = line.cells.map((cell) => ({ ...cell, name: cell.text }));
				for (const { name } of columns) if (!headings.includes(name)) headings.push(name);
				found = true;
				previous = null;
				continue;
			}
			if (!columns.length) continue;
			const text = line.cells.map((c) => c.text).join(' ');
			if (SKIP.test(text)) continue;

			const dateColumn = columns.find((c) => /\bdate\b/i.test(c.name)) ?? columns[0];
			// (Other date columns, like a card's "Posting date", are skipped.)
			const textColumns = columns.filter((c) => !/\bdate\b/i.test(c.name) && !AMOUNT_HEADING.test(c.name));
			const descriptionColumn = textColumns[0];
			const amountColumns = columns.filter((c) => AMOUNT_HEADING.test(c.name) && !/\bdate\b/i.test(c.name));

			const row: Record<string, string> = {};
			line.cells.forEach((cell, i) => {
				let cellText = cell.text;
				// A date at the start of the line, maybe run together with the description.
				if (i === 0 && cell.x0 < (descriptionColumn?.x0 ?? Infinity) - 2) {
					const date = cellText.match(DATE_START);
					if (date && looksLikeDate(date[1])) {
						row[dateColumn.name] = date[1];
						cellText = date[2];
						if (!cellText) return;
					}
				}
				// A second date on the line (e.g. the posting date): not needed.
				if (i > 0 && cellText.match(DATE_START)?.[2] === '' && looksLikeDate(cellText)) return;
				if (isNumber(cellText) && amountColumns.length) {
					// Amounts: the column they overlap most, else the nearest.
					const overlap = (c: Cell) => Math.min(c.x1, cell.x1) - Math.max(c.x0, cell.x0);
					const centre = (c: Cell) => Math.abs((c.x0 + c.x1) / 2 - (cell.x0 + cell.x1) / 2);
					const column = [...amountColumns].sort((a, b) => overlap(b) - overlap(a) || centre(a) - centre(b))[0];
					row[column.name] = cellText;
				} else {
					// Text: the column it starts in.
					const column = [...textColumns].reverse().find((c) => cell.x0 >= c.x0 - 4) ?? descriptionColumn;
					if (column) row[column.name] = row[column.name] ? `${row[column.name]} ${cellText}` : cellText;
				}
			});

			const hasDate = !!row[dateColumn.name];
			const hasMoney = amountColumns.some((c) => !/balance/i.test(c.name) && row[c.name]);
			if (hasDate || hasMoney) {
				if (hasDate) lastDate = withYear(row[dateColumn.name]);
				row[dateColumn.name] = lastDate;
				// A line with a date but no money is the first line of a wrapped description.
				rows.push(row);
				previous = { line, row };
			} else if (previous && descriptionColumn && row[descriptionColumn.name] && previous.line.y - line.y < line.height * 2.6) {
				// A wrapped description: join it to the line above.
				const name = descriptionColumn.name;
				previous.row[name] = `${previous.row[name] ?? ''} ${row[name]}`.trim();
				previous = { line, row: previous.row };
			}
		}
	}
	if (!found) throw new PdfStatementError('no-table');

	// Rows that only started a description and never got an amount: fold into the next row.
	const amountNames = headings.filter((h) => AMOUNT_HEADING.test(h) && !/balance|date/i.test(h));
	const merged: Record<string, string>[] = [];
	let carry = '';
	const descriptionName = headings.find((h) => !/\bdate\b/i.test(h) && !AMOUNT_HEADING.test(h));
	for (const row of rows) {
		const hasMoney = amountNames.some((name) => row[name]);
		if (!hasMoney) {
			if (descriptionName && row[descriptionName]) carry = `${carry} ${row[descriptionName]}`.trim();
			continue;
		}
		if (carry && descriptionName) row[descriptionName] = `${carry} ${row[descriptionName] ?? ''}`.trim();
		carry = '';
		merged.push(row);
	}

	// Card statements often mark payments "CR" and leave spending unsigned: make CR negative.
	const marks = merged.flatMap((row) => amountNames.map((name) => row[name] ?? '')).join(' ');
	const crOnly = /\bcr\b/i.test(marks) && !/\bdr\b/i.test(marks) && amountNames.length === 1;
	if (crOnly) {
		for (const row of merged) {
			const value = row[amountNames[0]];
			if (value && /\bcr\b/i.test(value)) row[amountNames[0]] = `-${value.replace(/\s*\bcr\b\.?/i, '')}`;
		}
	}

	return [headings, ...merged.map((row) => headings.map((name) => row[name] ?? ''))];
};

