/**
 * Questions for the "What are we working with?" webform, one step per section.
 * Every amount has its own frequency and is converted to a monthly figure for the
 * totals and the CSV. Item ids are written to the CSV so an uploaded file can
 * fill the form back in: don't rename an id once people have downloaded files.
 */

export type FrequencyId = 'weekly' | 'fortnightly' | 'four-weekly' | 'monthly' | 'quarterly' | 'annually';

/** How many times a year each frequency happens (monthly figure = amount × perYear ÷ 12). */
export const frequencies: { id: FrequencyId; label: string; perYear: number }[] = [
	{ id: 'weekly', label: 'Weekly', perYear: 52 },
	{ id: 'fortnightly', label: 'Fortnightly', perYear: 26 },
	{ id: 'four-weekly', label: 'Every 4 weeks', perYear: 13 },
	{ id: 'monthly', label: 'Monthly', perYear: 12 },
	{ id: 'quarterly', label: 'Quarterly', perYear: 4 },
	{ id: 'annually', label: 'Yearly', perYear: 1 },
];

export interface BudgetItem {
	id: string;
	label: string;
	/** Short examples shown under the label. */
	hint?: string;
	/** Frequency selected to start with (default monthly). */
	frequency?: FrequencyId;
}

export interface BudgetSection {
	id: string;
	/** Step heading. */
	title: string;
	/** Short name for chart labels. */
	short: string;
	/** "in" counts towards money in; "out" towards money going out. */
	kind: 'in' | 'out';
	/** One or two sentences under the heading. */
	intro: string;
	items: BudgetItem[];
}

export const budgetSections: BudgetSection[] = [
	{
		id: 'income',
		title: 'Money in',
		short: 'Money in',
		kind: 'in',
		intro: 'Everything that lands in your account. Use what you actually receive, after tax.',
		items: [
			{ id: 'take-home-pay', label: 'Salary / pay', hint: 'Your take-home pay, after tax, NI and pension' },
			{ id: 'self-employed', label: 'Business / working for yourself', hint: 'What you pay yourself, after tax' },
			{ id: 'side-hustles', label: 'Side hustles', hint: 'Freelancing, reselling, tutoring, after tax' },
			{ id: 'investment-income', label: 'Investments', hint: 'Dividends and savings interest you take out' },
			{ id: 'property-income', label: 'Property', hint: 'Rent from lodgers or a buy-to-let, after costs' },
			{ id: 'benefits', label: 'Benefits', hint: 'Universal Credit, Child Benefit and similar' },
			{ id: 'other-income', label: 'Anything else', hint: 'Child maintenance, pension, regular gifts' },
		],
	},
	{
		id: 'home',
		title: 'Your home',
		short: 'Home',
		kind: 'out',
		intro: 'The cost of keeping a roof over your head and the lights on.',
		items: [
			{ id: 'rent-mortgage', label: 'Rent or mortgage' },
			{ id: 'council-tax', label: 'Council tax' },
			{ id: 'energy', label: 'Gas and electricity' },
			{ id: 'water', label: 'Water' },
			{ id: 'broadband-phone', label: 'Broadband and phone', hint: 'Including mobile contracts' },
			{ id: 'tv-licence', label: 'TV licence', frequency: 'annually' },
		],
	},
	{
		id: 'essentials',
		title: 'Everyday essentials',
		short: 'Essentials',
		kind: 'out',
		intro: 'The things you need week to week.',
		items: [
			{ id: 'groceries', label: 'Groceries', frequency: 'weekly' },
			{ id: 'toiletries-household', label: 'Toiletries and household', hint: 'Cleaning products, nappies, bits for the house' },
			{ id: 'car-running', label: 'Car running costs', hint: 'Fuel, parking, road tax' },
			{ id: 'public-transport', label: 'Public transport', hint: 'Bus and train fares' },
			{ id: 'insurance', label: 'Insurance', hint: 'Car, home, life, phone' },
			{ id: 'childcare', label: 'Childcare', hint: 'Nursery, childminder, after-school clubs' },
			{ id: 'pets', label: 'Pets', hint: 'Food, hygiene, vet bills, pet insurance' },
			{ id: 'health', label: 'Health', hint: 'Prescriptions, dentist, glasses' },
		],
	},
	{
		id: 'commitments',
		title: 'Debts and commitments',
		short: 'Commitments',
		kind: 'out',
		intro:
			'Regular payments you’ve signed up for. For debts, put what you actually pay each month. If you use credit cards, put what you buy with them in the other steps as normal – here, tell us what goes on them and what you pay off, and we’ll work out if the balance is going up or down.',
		items: [
			{ id: 'credit-cards', label: 'Credit card repayments', hint: 'What you pay off your cards each month' },
			{ id: 'card-spending', label: 'Spending on credit cards', hint: 'Roughly what you buy on them each month. Leave blank if unsure' },
			{ id: 'loans-finance', label: 'Loans and car finance' },
			{ id: 'buy-now-pay-later', label: 'Buy now, pay later', hint: 'Klarna, Clearpay, PayPal Pay in 3' },
			{ id: 'subscriptions', label: 'Subscriptions', hint: 'Streaming, apps, gym, memberships' },
			{ id: 'saving-investing', label: 'Saving and investing', hint: 'Regular amounts into savings, ISAs or a pension top-up' },
		],
	},
	{
		id: 'lifestyle',
		title: 'Lifestyle',
		short: 'Lifestyle',
		kind: 'out',
		intro: 'The fun stuff. Be honest – nobody else sees this.',
		items: [
			{ id: 'eating-out', label: 'Eating out and takeaways' },
			{ id: 'leisure', label: 'Leisure and entertainment', hint: 'Nights out, hobbies, days out' },
			{ id: 'personal', label: 'Personal', hint: 'Clothes, haircuts, beauty' },
			{ id: 'other-spending', label: 'Anything else' },
		],
	},
	{
		id: 'sinking-funds',
		title: 'Sinking funds',
		short: 'Sinking funds',
		kind: 'out',
		intro:
			'Costs that don’t come every month but always come. Put the yearly total and we’ll spread it out, so they never catch you off guard.',
		items: [
			{ id: 'car-upkeep', label: 'Car upkeep', hint: 'MOT, servicing, repairs', frequency: 'annually' },
			{ id: 'christmas', label: 'Christmas', frequency: 'annually' },
			{ id: 'birthdays-gifts', label: 'Birthdays and gifts', frequency: 'annually' },
			{ id: 'holidays', label: 'Holidays', frequency: 'annually' },
			{ id: 'other-yearly', label: 'Other yearly costs', hint: 'Annual subscriptions, school uniforms, renewals', frequency: 'annually' },
		],
	},
];
