# Test statements

Made-up bank exports (September–November 2026) for trying the statement importer on
"What are we working with?". None of it is real data. Each file copies the layout of a
real UK bank's CSV export, so together they exercise the different ways files are read.

| File | Layout | What it tests |
|---|---|---|
| `monzo-current-account.csv` | Monzo: lots of columns, signed `Amount` | Everyday current account. Pays £250 a month to Barclaycard; "Corner Shop 24" is left for you to sort. |
| `barclaycard-credit-card.csv` | Card: spending positive, "Payment received" negative | Card balance going **up** (spends more than is paid off). |
| `nationwide-current-account.csv` | Nationwide: account details above the header, `Paid out` / `Paid in`, £ signs, "01 Sep 2026" dates | Family budget with mortgage, nursery and car finance. The salary ("Bank credit NORTHERN HEALTH TRUST") doesn't say "salary", so you have to sort it. |
| `starling-current-account.csv` | Starling: `Counter Party` + `Reference` | Salary only says "SEP PAY" in the reference. |
| `hsbc-no-header.csv` | No header row at all | Columns are guessed from what the cells look like. |
| `amex-credit-card.csv` | Card: spending positive, "Payment received" negative | Card balance going **down** (paying off £400 a month). Try it on its own. |
| `northgate-bank-statement.pdf` | PDF, 3 pages: `Money out` / `Money in` / `Balance`, dates without a year printed once per day, descriptions wrapped over two lines, page headers and footers | Reading a PDF statement. Pays £150 a month to an Aqua card. |
| `aqua-credit-card-statement.pdf` | PDF card statement: transaction and posting dates, spending unsigned, payments marked "CR" | PDF credit card, balance going up slightly. Try it with the Northgate PDF. |
| `scanned-statement.pdf` | A PDF with no text (like a scan or photo) | Should be turned away with a message suggesting a CSV. |

## Things to try

- **Monzo + Barclaycard together:** the Barclaycard payments from Monzo are left out (the
  card statement shows what was bought), card spending lands in its sections, and the
  summary shows a shortfall with the red ring and "put on credit cards".
- **Amex on its own:** spotted as a credit card; the extra paid off shows under
  Debts and commitments.
- **Nationwide or Starling:** money left over shows in green.
- **The same file twice:** the second copy is left out.
- **HSBC:** read with no header row.

These files aren't part of the site: they're only here for testing.
