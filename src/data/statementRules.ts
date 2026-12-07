/**
 * Keyword rules that sort bank statement transactions into the budget form's items
 * (ids from data/budget.ts). Checked top to bottom against the lower-cased
 * description; the first match wins, so put specific names before general ones
 * (e.g. "tesco mobile" before "tesco", "uber eats" before "uber").
 *
 * `dir` limits a rule to money in or money out. Anything no rule matches is left
 * for the visitor to sort.
 */

/** Category for transfers between the visitor's own accounts: left out of the totals. */
export const IGNORE = 'ignore';

export interface StatementRule {
	item: string;
	match: RegExp;
	dir?: 'in' | 'out';
}

export const statementRules: StatementRule[] = [
	// ---- Money in ----
	{ item: 'take-home-pay', dir: 'in', match: /\b(salary|wages?|payroll|net pay|(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]* pay)\b/ },
	{ item: 'benefits', dir: 'in', match: /\b(dwp|universal credit|child benefit|hmrc child|tax credit|pip\b|esa\b|jsa\b)/ },
	{ item: 'investment-income', dir: 'in', match: /\b(dividend|interest)\b/ },
	{ item: 'property-income', dir: 'in', match: /\b(rent from|lodger|tenant)\b/ },

	// ---- Moving money around ----
	{ item: 'saving-investing', dir: 'out', match: /\b(vanguard|trading ?212|freetrade|hargreaves|aj bell|moneybox|nutmeg|chip\b|plum\b|premium bonds|ns&i|nsandi|isa\b|savings? pot|to savings)/ },
	{ item: IGNORE, match: /\b(transfer|tfr|pot\b|from savings|own account|between accounts)/ },

	// ---- Debts and commitments ----
	{ item: 'credit-cards', dir: 'out', match: /\b(amex|american express|barclaycard|capital one|mbna|vanquis|aqua card|credit card|tesco bank cc|halifax cc)/ },
	{ item: 'buy-now-pay-later', dir: 'out', match: /\b(klarna|clearpay|laybuy|paypal pay in 3|pay in 3)\b/ },
	{ item: 'loans-finance', dir: 'out', match: /\b(loan|motonovo|close brothers|black horse|zopa|novuna|santander consumer|hire purchase|car finance)\b/ },

	// ---- Home ----
	{ item: 'rent-mortgage', dir: 'out', match: /\b(mortgage|rent\b|letting|lettings|landlord|housing assoc|housing association|housing trust)/ },
	{ item: 'council-tax', dir: 'out', match: /\b(council|borough|ctax|c tax)\b/ },
	{ item: 'energy', dir: 'out', match: /\b(octopus energy|octopus|british gas|edf|e\.?on|ovo|scottish power|so energy|shell energy|utilita|sse\b|outfox)/ },
	{ item: 'water', dir: 'out', match: /\b(thames water|severn trent|anglian water|united utilities|yorkshire water|southern water|welsh water|dwr cymru|south west water|affinity water|wessex water|water)\b/ },
	{ item: 'tv-licence', dir: 'out', match: /\btv licen[cs]/ },
	{ item: 'broadband-phone', dir: 'out', match: /\b(bt\b|bt group|sky\b|virgin media|vodafone|ee\b|o2\b|three\b|giffgaff|talktalk|plusnet|id mobile|tesco mobile|smarty|voxi|lebara|lyca|community fibre|hyperoptic|now broadband)/ },

	// ---- Everyday essentials ----
	{ item: 'groceries', dir: 'out', match: /\b(tesco|sainsbury|asda|morrisons|aldi|lidl|waitrose|co-?op|iceland|m&s food|marks.*food|ocado|farmfoods|spar\b|budgens|costcutter|one stop)/ },
	{ item: 'toiletries-household', dir: 'out', match: /\b(superdrug|savers|b&m|home bargains|wilko|poundland|the range|dunelm|ikea)\b/ },
	{ item: 'health', dir: 'out', match: /\b(pharmacy|chemist|dentist|dental|optician|specsavers|vision express|prescription|lloyds pharmacy|boots opticians)\b/ },
	{ item: 'toiletries-household', dir: 'out', match: /\bboots\b/ },
	{ item: 'pets', dir: 'out', match: /\b(pets at home|vets?\b|veterinary|jollyes|petplan|tails\.com|butternut box)/ },
	{ item: 'childcare', dir: 'out', match: /\b(nursery|childcare|childminder|after ?school|breakfast club)\b/ },
	{ item: 'insurance', dir: 'out', match: /\b(insurance|insure|admiral|aviva|direct line|churchill|lv=|hastings|more ?than|legal & general|vitality|esure|axa)\b/ },
	{ item: 'eating-out', dir: 'out', match: /\b(uber ?eats|deliveroo|just ?eat|mcdonald|kfc|burger king|nando|greggs|costa|starbucks|pret\b|caffe nero|domino|pizza|wagamama|subway|five guys|wetherspoon|restaurant|takeaway|cafe)/ },
	{ item: 'public-transport', dir: 'out', match: /\b(tfl|transport for london|trainline|national rail|lner|avanti|gwr|northern rail|southern rail|stagecoach|arriva|first bus|national express|megabus|uber\b|bolt\b|taxi)/ },
	{ item: 'car-running', dir: 'out', match: /\b(shell|bp\b|esso|texaco|jet\b|gulf|petrol|fuel|parking|ringgo|paybyphone|justpark|dvla|car wash|ev charg|pod point|instavolt)/ },
	{ item: 'car-upkeep', dir: 'out', match: /\b(kwik fit|halfords|mot\b|garage|tyres?)\b/ },

	// ---- Subscriptions ----
	{ item: 'subscriptions', dir: 'out', match: /\b(netflix|spotify|disney|prime video|amazon prime|apple\.com|itunes|google (storage|one|play)|youtube|now tv|xbox|playstation|nintendo|audible|icloud|puregym|the gym|david lloyd|anytime fitness|nuffield|patreon|chatgpt|openai|adobe|microsoft)/ },

	// ---- Lifestyle and yearly costs ----
	{ item: 'holidays', dir: 'out', match: /\b(easyjet|ryanair|jet2|tui|booking\.com|airbnb|british airways|expedia|hotel|premier inn|travelodge|lastminute|wizz)/ },
	{ item: 'leisure', dir: 'out', match: /\b(cinema|odeon|vue\b|cineworld|ticketmaster|eventbrite|steam|bowling|theatre|museum|golf|pub\b|bar\b)/ },
	{ item: 'personal', dir: 'out', match: /\b(primark|next\b|h&m|zara|asos|jd sports|sports direct|tk ?maxx|uniqlo|river island|new look|barber|hair|salon|nails|boohoo|shein|vinted)/ },
	{ item: 'birthdays-gifts', dir: 'out', match: /\b(moonpig|card factory|funky pigeon|interflora|clintons)\b/ },
	{ item: 'other-spending', dir: 'out', match: /\b(amazon|amzn|ebay|argos|currys|paypal|cash machine|atm\b|cash withdrawal)/ },
];
