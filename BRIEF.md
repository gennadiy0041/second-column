# Second Column: brief

An agent for the last ten minutes before a signature. You give it a folder and a goal ("Get this folder ready to sign").
It reads every document, works out which facts must agree, checks them, asks you when only a person can decide,
prepares the corrected document and the letter, then checks the folder again. It stops when the folder is ready
or when it needs a decision. It never signs and never sends.

Entry for the Create AI Agents Championship (Dubai Chamber of Digital Economy), category Best Business AI Agent,
deadline 4 January 2027, 23:59 GST. Solo entry by Gennadiy Kozlov, a student in Kokshetau, Kazakhstan.
Organisers define an agent as something that understands a goal, makes decisions, uses tools, takes action,
plans several steps, learns from results. The entry must be original, protect data, and be entirely in English.

## Why this problem
One purchase or one university order is described in 4 to 7 documents written by different people. The same amount,
date, name and headcount is typed again each time. In the UAE many contracts are bilingual. UAE courts work in Arabic
(Civil Procedure Code, Article 5), and which text counts when the two differ depends on the contract and the forum, so the
difference has to be found before the signature. A person who reads one language cannot see that the other column says
something else. NEVER write that the Arabic text always prevails.
Source: Hassan Elhais, "Arabic and English Legal Wording Reviewed by a Lawyer in Dubai", Chambers and Partners, 25 October 2026.
It advises to compare amounts in numerals and words, currency, tax, dates, clause references, transliterated names, and notes that
often only one language is updated during negotiations while the other column stays from the previous draft.

## What makes it an agent, not a checker
1. Goal. Free text or one of the presets: "Ready to sign?", "Ready to pay?", "Do both languages say the same?".
2. Look. Opens files, decides what each one is (contract, order, list, price schedule, invoice, delivery note, quote, policy).
3. Plan. Builds the list of facts that must agree for THIS folder and goal. The plan is visible and changes.
4. Act. Calls tools one at a time. Each step has: why, tool, input, result.
5. Re-plan. A result adds or removes steps. Example: the invoice is higher than the contract, so it looks for an amendment;
   finds one, and the difference becomes explained instead of wrong.
6. Ask. When two documents disagree and nothing decides which is right, it asks ONE question with the two passages side by side.
7. Fix. Writes a corrected copy (.docx) with changes marked, or a letter to the author. A person approves each one.
8. Check again. After the fix it re-reads the corrected files, not its own memory of them.
9. Remember. A decision ("the price schedule is the source", "this supplier writes VAT separately") is kept locally as a rule,
   shown in a list, can be deleted, and answers the same question in the next folder. Rules that fit the folder are named in the plan,
   and some of them change it (which document the totals are compared with).
10. Stop. A sign sheet: ready / not ready / ready to send back (the other side must agree to the changes) / no open points, but not everything was compared; what was checked, evidence for each line, what was NOT checked.

## Rules of the product
- Numbers, dates and names are compared by code, never by a language model.
- A small open model runs in the page (multilingual-e5-small, int8, cut to English and Arabic, 46 MB with its runtime, MIT). It has one
  task: which Arabic clause belongs to which English clause. Code compares the values of each pair. The model alone never makes a mistake
  out of something: it gives a pair, a note or a question. Two signs together are a mistake: the model finds no partner for a clause, and the
  count or the numbers of the clauses show a gap at the same place. It does not see a missing "not" or parties that changed places, and the page,
  the README and the sign sheet say so. Never write that the meaning was checked, only that two clauses speak of the same subject.
- Without the model the agent works as before: clauses are paired by table row, clause number and content, and the sign sheet says that
  the meaning was not compared.
- `MODEL` in `src/ui/config.js` is the switch. `false`: the page loads no model and does not speak of one, except that the sheet says that the
  meaning was not compared. The model stays on the public page only when it helps on folders that nobody has looked at.
- Third run, commit d2321c0, 40 new folders with 55 planted mistakes, both modes:

  | | With the model | Without the model |
  | --- | --- | --- |
  | Planted mistakes found | 27 of 55 | 29 of 55 |
  | False alarms | 23 | 26 |
  | Clean folders called ready | 7 of 20 | 6 of 20 |
  | Folders with a mistake that were called ready | 3 of 20 | 2 of 20 |

  By the rule fixed before the run the model did not help there. After the run the folders were read and the program was corrected, so this set is
  now a set for development too.
- Fourth run, commit 6cddeeb, 40 new folders with 55 planted mistakes, both modes. The program was not changed after it:

  | | With the model | Without the model |
  | --- | --- | --- |
  | Planted mistakes found | 29 of 55 | 28 of 55 |
  | False alarms | 19 | 25 |
  | Clean folders called ready | 6 of 20 | 5 of 20 |
  | Folders with a mistake that were called ready | 1 of 20 | 1 of 20 |

  By the same rule the model helped, by one mistake. So `MODEL` is `true` on the public page. Say it as small as it is.
- "Ready to sign" needs two things: no open point, and nothing that matters was left without a comparison. Else the words are "No open points,
  but not everything was compared".
- After a change in the own copy of a paper between two sides the verdict is "Ready to send back", never "Ready to sign".
- Files never leave the computer. No server, no account, no key, no analytics. There are no calls to other sites. The model comes from the same site as the page.
- Every finding: file, place, exact quote, the calculation. No finding without a quote.
- "Not found" and "could not check" are honest results and are shown as clearly as findings.
- No scores or ratings of people.
- All demo data is invented. No real companies, people, logos, licence numbers, IBANs. Add "Invented data" where shown.

## Scope of the first version
Files: .docx, .xlsx, .csv, .txt (docx/xlsx unzipped with the browser's DecompressionStream; no libraries needed). Text PDFs only if
it stays small; otherwise say clearly "PDF: not read".
Languages of documents: English, Arabic, bilingual two-column tables. Interface: English.
Facts: money (figures, words EN and AR, currency AED/USD/EUR/KZT/SAR, thousands separators, Arabic-Indic digits, VAT, retention,
prepayment %), totals (quantity x price, lines, subtotal, VAT 5 %, grand total), dates (formats, end before start, due date by
"30 days from invoice", delivery after expiry), headcount and list length, names of parties and people (spelling and
transliteration differences are "to look at", not errors), document numbers and references (invoice cites contract No.),
blanks ("____", "[insert]", "XX"), required approvals from a policy table.

## Demo folders (all invented)
A. Bilingual supply contract + price schedule + three quotes + purchase policy. Planted: Arabic words say 368,000 and English
   figures 386,000; prepayment 40 % against a policy limit of 30 %; one English clause (penalty for delay) has no Arabic pair.
B. Invoice to pay: contract, amendment No. 1, delivery note, invoice. The invoice is higher than the contract; the amendment
   explains part; the delivery note shows 2 units fewer.
C. University order: order, student list, scholarship table. "nine students" and ten names; one name spelled two ways.
D. A clean folder: everything agrees. The agent must say "ready" and show what it checked. False alarms are the worst failure.

## Tech
Vanilla ES modules, no build step, one library (ONNX Runtime Web, for the model), static hosting (GitHub Pages), Node 22 tests (`node --test`). Core has no DOM code, so it runs in
Node and in the page. Folders: `src/core` (read, facts, numbers, dates, plan, tools, agent loop, memory, writer), `src/model`, `src/ui`, `model/`,
`demo/`, `tests/`, `docs/`. The loop runs in small steps so the page can show each one, pause and resume.

## Look
A desk, not a chat. Left: the documents as pages of paper with highlighted passages. Right: the agent's log, one line per step,
opening to the reason. When two passages conflict, one line joins them across the desk: this is the signature element.
Bottom: the sign sheet, with an empty signature line that stays grey until everything is settled.
Desk #C7D0CB, paper #FFFFFF, ink #15201B, muted #56645D, conflict #C8321A, settled #1E6B4A, signature blue #1B3FA8.
Type: IBM Plex Sans (OFL, self-hosted woff2 subsets). IBM Plex Sans Arabic was planned; this version uses an Arabic font of the computer;
tabular figures for amounts. No gradients, no glow, no emoji, no purple. Works at 380 px width and with a keyboard. RTL text is
set right-to-left with `dir="rtl" lang="ar"`.

## Words
Short sentences, plain verbs, no marketing. English is read by judges in Dubai whose first language is often Arabic.
Never write: first, only, revolutionary, seamless, guarantee. Do not claim customers, savings or accuracy that was not measured.
State: Claude Code (Anthropic) wrote almost all of the code. Arabic texts were not reviewed by a native speaker yet.
