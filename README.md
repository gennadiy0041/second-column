# Second Column

**Try it: https://gennadiy0041.github.io/second-column/** (demo folders are inside, nothing to install)

An agent for the last ten minutes before a signature. Give it a folder and a goal. It reads each document, finds the facts
that do not agree, asks you which one is right, prepares the corrected copy or a letter, and checks the folder again.
It stops with a sign sheet. It never signs and never sends.

It runs in the browser. There is no server, no account and no analytics. The files stay on your computer.

![A conflict: one line joins the 30% limit in the policy and the 40% advance in the contract](docs/shots/2-conflict.png)

## Why

One purchase is described in four to seven documents, written by different people. The same amount, date, name and number of
units is typed again in each of them. In the UAE many contracts are in two languages, and a person who reads one language
cannot see that the other column says something else. Which text counts when the two differ depends on the contract and on
the court, so it is better to find the difference before the signature.

## How it works

The agent works in a loop.

1. **Goal.** Choose "Ready to sign?", "Ready to pay?" or "Do both languages say the same?", or write the goal in your own words.
   It knows some words only. When it does not understand your text, it checks if the folder is ready to sign, and the first line of the sheet says that your question was not answered.
2. **Look.** It opens each file and decides what it is: a contract, an order, a price schedule, an invoice, a delivery note, a quotation, a policy, a letter, minutes, a log of hours or trips.
3. **Plan.** It lists the facts that must agree in this folder for this goal.
4. **Act.** It makes one check at a time. Each step shows its reason, its result and the exact words in the documents.
5. **Re-plan.** A result adds or drops steps. When an invoice is higher than the contract, it looks for an amendment before it calls that a mistake.
   When an advance is above the limit of the policy, it looks for a decision in the folder that allows it.
6. **Ask.** When two documents disagree and nothing decides, it shows both passages and asks one question.
   A small doubt, for example an offer that is named but is not in the folder, asks nothing. It becomes a note, with its quotes, and you read it on the sign sheet.
7. **Fix.** It writes a corrected copy with tracked changes, or a letter. You approve each one. The original file is not changed.
8. **Check again.** It reads the new file and repeats the checks.
9. **Remember.** If you tick the box, it keeps your answer as a rule in this browser. In the next folder the rule answers the same question.
   Some rules change the plan as well, for example which document the totals are compared with. The plan names each rule that fits the folder. You can delete a rule.
10. **Stop.** The sign sheet says what agrees, what is open, what is worth a look and what was not checked.
    A note does not stop the verdict, but the verdict names it: "Ready to sign. 1 note to read".
    When a paper or a column of prices met nothing in another file, the sheet names it. Many single values that met nothing are named too, but not all of them.
    If a whole paper met nothing, the verdict says so: "Ready to sign. 1 file to read yourself". If prices of an invoice met nothing, the verdict says that as well.
    It also says when only one paper was read, and when two values of one kind differ and the agent does not know if they mean one thing.
    When a contract names an annex that is not in the folder, this is an open point.

![The sign sheet: ready to sign, and one note under the heading "Worth a look"](docs/shots/6-note.png)

Amounts, dates and names are compared by code, not by a language model. The same folder gives the same answer each time.

Between the files it compares, when both sides give the fact in words that it knows:

- the price, the unit prices, the parts of the payment, the tax, surcharges and discounts;
- quantities, the number of people against a list of names, days and hours against a log;
- start, end, delivery and due dates, periods, days of the week, times and the day of an event;
- document numbers, names, places, sizes and serial numbers;
- the finished share of the work in a bill against the report and the contract;
- the chosen firm, its price and the number of its offer, when a table compares the offers;
- cheques and instalments: the number, each amount, the days and the deposit;
- a few facts that stand in other words in two papers: the mileage, the plate and the colour of a car, the rent for a year, the hours of a service, the time until an answer, the last day of a licence;
- limits: a policy, a decision, the right to sign, the cover and the last day of an insurance.

It also makes the calculations in the text and in the tables again.

In two languages it compares amounts, dates, periods, times and a few key words: who pays, must, may or must not, "not", before or after, at least or at most, per week or per day,
and some words for meals, colours, directions and seasons.
It does not compare the meaning of clauses, and the sign sheet says so. The core has a place for a sentence model (`setEncoder`), but this version has no model.

## Try it

The page needs a small local server, because browsers do not load modules from `file://`. Node 22 is enough. There is nothing to install.

```
node serve.js
```

Then open http://localhost:8080/, press a folder, and press "Get this folder ready to sign". You can also drop your own files on the page.

All companies, people, prices and numbers in the demo folders are invented.

| Folder | What is wrong in it |
| --- | --- |
| A. Supply contract | The English text says AED 386,000 and the Arabic text says AED 368,000. The advance is 40%, and the policy allows 30%. Clause 4.3 has no Arabic text. |
| B. Invoice to pay | The invoice is higher than the agreement. An amendment explains it. The delivery is 2 units short. |
| C. University order | The order says nine students, the list has ten names. One name is spelled in two ways. |
| D. Clean folder | Nothing. The agent must not raise a false alarm. |

Browser: a current Edge or Chrome. The page was tested in Edge.

## Tests

```
node --test                      the core, in Node
python -X utf8 tests/e2e.py      the page: all four folders in Edge (needs Playwright for Python)
python -X utf8 demo/make.py      builds the demo folders again (needs python-docx and openpyxl)
```

## What was measured

All folders in the tests are synthetic and were made by AI agents. Nobody answers questions in these tests, and no sentence model was used.
Each set was frozen before its first run, and only that first run is reported here.

**Second set, 29 December 2026, commit `867413f`.** 48 new folders: 24 with planted mistakes (60 in all) and 24 without a mistake.

| First run on 48 folders that the program had never seen | |
| --- | --- |
| Planted mistakes found | 46 of 60 |
| Shown as "to look at", not as a mistake | 2 of 60 |
| Shown as "could not check" | 1 of 60 |
| Missed | 11 of 60 |
| Clean folders called ready | 8 of 24 |
| Clean folders with at least one false alarm | 12 of 24 |
| False alarms | 56 in 48 folders, 24 of them in one folder |
| Folders with a mistake that were called ready | 2 of 24 |
| Folders where the program stopped with an error | 0 of 48 |

**First set, 28 December 2026, commit `1388086`.** 64 folders: 32 with planted mistakes (72 in all) and 32 without a mistake.

| First run on 64 folders that the program had never seen | |
| --- | --- |
| Planted mistakes found | 51 of 72 |
| Shown as "to look at", not as a mistake | 7 of 72 |
| Missed | 14 of 72 |
| Clean folders called ready | 11 of 32 |
| Clean folders with at least one false alarm | 12 of 32 |
| False alarms | 38 in 64 folders, 13 of them in one folder |
| Folders with a mistake that were called ready | 3 of 32 |
| Folders where the program stopped with an error | 0 of 64 |

The program was corrected after each run, and the folders were read for that. Between the two runs, other AI agents wrote 44 more folders to look for mistakes in it.
After the second run came about 60 more small folders, 42 of them from an agent that acted as a stranger. Again they showed new mistakes, and the program was corrected again.
So all of these sets are now sets for development, and the numbers describe the versions named above, not the current one.
A number for the current version needs new folders.

What the numbers show: the program finds most planted mistakes, and it still stops too often at a folder that is in order. Common reasons in the second set were a second list of names, and offers from firms that were not chosen.
The numbers say nothing about real contracts and real offices.

## Limits

- It reads .docx, .xlsx, .csv and .txt. It does not read PDF files, scans, pictures, or the old .doc and .xls formats. The sign sheet names each file that was not read. A table inside a .txt file is read as plain text, and the sheet says so.
- It reads English and Arabic.
- It does not compare the meaning of clauses.
- In letters, minutes and e-mails it looks for dates, times, periods, percents, limits, prices, places, and numbers of things and people. It finds them by words that it knows. It does not understand the rest of the text. The sign sheet names many of their values that stand in no other file, but not all of them.
- A value that stands in one file only cannot be compared.
- Policy rules without a number ("no suppliers from outside the country") are named on the sign sheet, not checked.
- It writes corrected copies of .docx files. A mistake in a spreadsheet, or in a document from the other side, goes into a letter.
- It can miss a mistake, and it can raise a false alarm. Read the documents yourself before you sign.
- "Ready to sign" means that the agent found no open point. It does not mean that the papers are right.
- A corrected copy is a proposal. When it changes a term of the deal, the other side must agree first, and somebody must accept the tracked changes in the file. The agent does not know if this was done, and the sign sheet does not say it.
- It does not give legal advice.
- The Arabic texts in the demo folders and in the corrections were not reviewed by a native speaker yet. Arabic text on the page uses a font of your computer.
- Limits of size: 30 files at a time, 30 MB for one file. The sign sheet names the files that were left out, and it is not ready until you say that you read them. A table with many thousand rows can take a minute or more.

## What is where

```
index.html        the page
src/core          reading, facts, plan, checks, agent loop, rules, writer. No code for the page, so it runs in Node too
src/ui            the desk, the line between two passages, the steps, the questions, the sign sheet. worker.js runs the core
demo              four folders and the script that makes them
tests             tests of the core, and e2e.py for the page
```

No libraries are used. .docx and .xlsx files are unpacked with the `DecompressionStream` of the browser.

## How it was made

Gennadiy Kozlov, a student in Kokshetau, Kazakhstan, made it for the Create AI Agents Championship in Dubai.
Claude Code (Anthropic) wrote almost all of the code.

License of the code: MIT (`LICENSE`). Type: IBM Plex Sans, SIL Open Font License 1.1 (`src/ui/fonts/OFL.txt`).
