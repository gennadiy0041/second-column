# Second Column

**Try it: https://gennadiy0041.github.io/second-column/** (demo folders are inside, nothing to install)

An agent for the last ten minutes before a signature. Give it a folder and a goal. It reads each document, finds the facts
that do not agree, asks you which one is right, prepares the corrected copy or a letter, and checks the folder again.
It stops with a sign sheet. It never signs and never sends.

It runs in the browser. There is no server, no account and no analytics. The files stay on your computer.
A small open AI model runs inside the page too. It finds which Arabic clause belongs to which English clause. Code compares the amounts, dates and names.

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
   When a paper is in English and Arabic, the first of these steps is the work of the language model: it finds the Arabic text for each English clause.
   The next step compares the values in each pair, by code.
5. **Re-plan.** A result adds or drops steps. When an invoice is higher than the contract, it looks for an amendment before it calls that a mistake.
   When an advance is above the limit of the policy, it looks for a decision in the folder that allows it.
6. **Ask.** When two documents disagree and nothing decides, it shows both passages and asks one question.
   A small doubt, for example an offer that is named but is not in the folder, asks nothing. It becomes a note, with its quotes, and you read it on the sign sheet.
7. **Fix.** It writes a corrected copy with tracked changes, or a letter. You approve each one. The original file is not changed.
8. **Check again.** It reads the new file and repeats the checks.
9. **Remember.** If you tick the box, it keeps your answer as a rule in this browser. In the next folder the rule answers the same question.
   Some rules change the plan as well, for example which document the totals are compared with. The plan names each rule that fits the folder. You can delete a rule.
10. **Stop.** The sign sheet says what agrees, what is open, what is worth a look and what was not checked.
    "Ready to sign" stands there when there is no open point and each paper met something in the other papers.
    A note does not stop the verdict, but the verdict names it: "Ready to sign. 1 note to read".
    When a paper or a column of prices met nothing in another file, the sheet names it. Many single values that met nothing are named too, but not all of them.
    If a whole paper met nothing, the verdict does not say "Ready to sign". It says: "No open points, but not everything was compared. 1 file to read yourself".
    The same words stand there when prices of an invoice met nothing, when only one paper was read, and when two values of one kind differ and the agent does not know if they mean one thing. The sheet shows both with their sentences.
    When a new version says that it takes the place of an old one, the agent puts the old file aside, and the sheet names it.
    When a contract names an annex that is not in the folder, this is an open point.
    After a change in the own copy of a contract the verdict is not "Ready to sign". It is, for example, "Ready to send back. The other side must agree to 2 changes".
    The sheet names the changes and says that the tracked changes must be accepted before the signature. A paper of the own organisation needs no other side.

![The sign sheet after a corrected copy: ready to send back, with the two changes and the words before and after](docs/shots/8-send-back.png)

![The sign sheet: ready to sign, and one note under the heading "Worth a look"](docs/shots/6-note.png)

Every quote opens its place. Press "Show in the document" in the question, in a step or on the sign sheet. The page opens at the clause, with a frame around it, and one button brings you back.
This is a first check. It does not replace a careful reading of the documents, and the sheet says so.

Amounts, dates and names are compared by code, not by a language model.

Between the files it compares, when both sides give the fact in words that it knows:

- the price, the unit prices, the parts of the payment, the tax, surcharges and discounts;
- quantities, the number of people against a list of names, days and hours against a log;
- start, end, delivery and due dates, periods, days of the week, times and the day of an event;
- document numbers, names, places, sizes and serial numbers, plates and card numbers, also when two digits changed their places or one digit is another one;
- the names of people with one role in two papers, for example the driver, when the two names are close but not the same;
- conditions in the text: a period for the same thing, before or after an event, the time of day, the days of the week, a limit of temperature, and if a contract is renewed by itself;
- the finished share of the work in a bill against the report and the contract;
- the chosen firm, its price and the number of its offer, when a table compares the offers;
- cheques and instalments: the number, each amount, the days and the deposit;
- a few facts that stand in other words in two papers: the mileage, the plate and the colour of a car, the rent for a year, the hours of a service, the time until an answer, the last day of a licence;
- limits: a policy, a decision, the right to sign, the cover and the last day of an insurance.

It also makes the calculations in the text and in the tables again.

In two languages it compares amounts, dates, periods, times and a few key words: who pays, must, may or must not, "not", "unless" or "even if", before or after, at least or at most, per week or per day,
and some words for meals, colours, directions and seasons. In a pair of clauses it looks at each verb that it knows, for example "pay", "return" or "keep", so a second "not" in the clause does not hide a missing one. Other verbs it does not compare.
The language model says which two clauses speak of the same subject. It does not see a missing "not" or two parties that changed places, and the sign sheet says so.

## The language model

The model is [multilingual-e5-small](https://huggingface.co/intfloat/multilingual-e5-small), a small open model (MIT License). It runs in the browser with ONNX Runtime Web.
The page loads it from its own site in the background: 46 MB. Then the browser keeps it. On a very slow or a paid connection it is loaded when a paper needs it.

One line turns the model off: `MODEL` in `src/ui/config.js`. When it is `false`, the page loads no model and does not speak of one. The sign sheet then says that the meaning was not compared. The clauses are paired by table row, by number and by order.

It has one task. In a paper with English and Arabic text it finds which clause belongs to which. A clause can move, get another number, or be left out in one language, and then the place and the number do not help.

- The model finds the pair. Code compares the amounts, dates, periods and key words in it.
- What only the model says is never shown as a mistake. A clause without a partner is a question. A doubtful pair is a note, and its values are not compared.
- When the model finds no partner for a clause, and the count or the numbers of the clauses show a gap at the same place, the two signs together are a mistake: a missing clause.
- When the pairs of the model and the pairs by place and number are the same, nothing changes.
- When a folder lies on the desk, the model already reads its clauses, so the agent waits less in this step.
- The agent waits for the model while it loads. "Go on without it" skips it. When the model does not load, the agent works without it, and the sign sheet says that the meaning was not compared.

![The step of the language model: 15 of 16 English clauses have an Arabic partner, clause 4.3 has none](docs/shots/7-pairs.png)

What was measured with commit `d2321c0`, on 29 December 2026: 49 papers in two languages from the development folders were changed by a script, and the program read them with the model and without it.

| 49 changed papers | Without the model | With the model |
| --- | --- | --- |
| One clause moved, each language counts its own clauses: real differences found | 13 of 20 | 20 of 20 |
| The same papers: false alarms | 83 | 1 |
| Clauses in another order and without numbers: real differences found | 1 of 20 | 20 of 20 |
| One Arabic clause taken out: the missing clause is named | 41 of 49 | 48 of 49 |
| The same papers: clauses named as missing that are there | 16 | 0 |

In 160 folders without such changes the model changed no result. With the model, 46 and 76 of 499 clauses in the first two groups had no sure partner. The agent names them.
The limits of the model were chosen on the same folders, and AI agents wrote the Arabic texts, so real contracts can give other results.
On the third set of new folders the model did not help. On the fourth set it helped a little: one more mistake found, and fewer false alarms. Both tables are under "What was measured".
Sources, sizes and check sums are in [model/README.md](model/README.md).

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

Browser: a current Edge or Chrome. The page was tested in Edge. The model needs about 370 MB of memory while the page is open.

## Tests

```
node --test                      the core, in Node. It also checks that the questions and verdicts of the demo folders keep their words
python -X utf8 tests/e2e.py      the page: all four folders in Edge (needs Playwright for Python)
python -X utf8 demo/make.py      builds the demo folders again (needs python-docx and openpyxl)
```

## What was measured

All folders in the tests are synthetic and were made by AI agents. Nobody answers questions in these tests. The first two runs used no language model. The third and the fourth run were made with it and without it.
Each set was frozen before its first run, and only that first run is reported here.

**Fourth set, 29 December 2026, commit `6cddeeb`.** This is the version of the program that you see here. 40 new folders: 20 with planted mistakes (55 in all) and 20 without a mistake.

| First run on 40 folders that the program had never seen | With the model | Without the model |
| --- | --- | --- |
| Planted mistakes found | 29 of 55 | 28 of 55 |
| Shown as "to look at", not as a mistake | 4 of 55 | 5 of 55 |
| Missed | 22 of 55 | 22 of 55 |
| Clean folders called ready | 6 of 20 | 5 of 20 |
| Clean folders with at least one false alarm | 6 of 20 | 7 of 20 |
| False alarms in 40 folders | 19 | 25 |
| Folders with a mistake that were called ready | 1 of 20 | 1 of 20 |
| Folders where the program stopped with an error | 0 of 40 | 0 of 40 |

By the rule that was fixed before the run, the model helped: it found more mistakes, and no clean folder got a new false alarm. But the gain is one mistake in 55, and that is weak evidence. So the page uses the model, and one line in the code turns it off.
Between an English and an Arabic text the program found 19 of 25 mistakes. Between papers in one language it found only 10 of 30: a condition in a free sentence that says something else in a second paper is often missed.
One folder with two mistakes was called ready. Read the papers yourself before you sign.

**Third set, 29 December 2026, commit `d2321c0`.** 40 new folders: 20 with planted mistakes (55 in all) and 20 without a mistake. The program read them two times, with the language model and without it.

| First run on 40 folders that the program had never seen | With the model | Without the model |
| --- | --- | --- |
| Planted mistakes found | 27 of 55 | 29 of 55 |
| Shown as "to look at", not as a mistake | 4 of 55 | 2 of 55 |
| Missed | 24 of 55 | 24 of 55 |
| Clean folders called ready | 7 of 20 | 6 of 20 |
| Clean folders with at least one false alarm | 9 of 20 | 10 of 20 |
| False alarms in 40 folders | 23 | 26 |
| Folders with a mistake that were called ready | 3 of 20 | 2 of 20 |
| Folders where the program stopped with an error | 0 of 40 | 0 of 40 |

By the rule that was fixed before the run, the model did not help there: the program had to find more mistakes with it, and it found two fewer.
The pairs of the model were good. Of 159 clauses that stand in both languages, 148 got the right partner and none a wrong one. The rules alone gave 126 right and 16 wrong partners.
But the program did too little with these pairs, and most of the missed mistakes stood between papers in one language.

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
The folders of the third set were read after the third run, and the program was corrected once more.
So the first three sets are now sets for development, and their numbers describe the versions named above. The fourth set was run once, and the program was not changed after it.

What the numbers show: in the first two sets the program found most of the planted mistakes, in the third and the fourth set about half. The sets are not equally hard, so the difference between them is no progress and no step back. In all four it stopped too often at a folder that is in order.
Common reasons in the second set were a second list of names, and offers from firms that were not chosen. In the third set they were a percent taken from the wrong sum, and an amendment or a new version that replaces an older paper.
The numbers say nothing about real contracts and real offices.

## Limits

- It reads .docx, .xlsx, .csv and .txt. It does not read PDF files, scans, pictures, or the old .doc and .xls formats. The sign sheet names each file that was not read. A table inside a .txt file is read as plain text, and the sheet says so.
- It reads English and Arabic.
- The language model finds clauses about the same subject. It does not find a clause whose translation says something else: a missing "not", two parties that changed places. Read both texts.
- The language model is not sure about every clause. The agent names these clauses and does not compare their values.
- The language model was tried in Edge on one computer. It was not tried in Firefox, in Safari, on phones or with a slow connection.
- In letters, minutes and e-mails it looks for dates, times, periods, percents, limits, prices, places, and numbers of things and people. It finds them by words that it knows. It does not understand the rest of the text. The sign sheet names many of their values that stand in no other file, but not all of them.
- A value that stands in one file only cannot be compared.
- Policy rules without a number ("no suppliers from outside the country") are named on the sign sheet, not checked.
- It writes corrected copies of .docx files. A mistake in a spreadsheet, or in a document from the other side, goes into a letter.
- It can miss a mistake, and it can raise a false alarm. Read the documents yourself before you sign.
- "Ready to sign" means that the agent found no open point. It does not mean that the papers are right.
- A corrected copy is a proposal. When it changes a term of the deal, the other side must agree first, and somebody must accept the tracked changes in the file. The sign sheet names the changes. The agent does not know if the other side agreed.
- It does not give legal advice.
- The Arabic texts in the demo folders and in the corrections were not reviewed by a native speaker yet. Arabic text on the page uses a font of your computer.
- Limits of size: 30 files at a time, 30 MB for one file. The sign sheet names the files that were left out, and it is not ready until you say that you read them. A table with many thousand rows can take a minute or more.

## What is where

```
index.html        the page
src/core          reading, facts, plan, checks, agent loop, rules, writer. No code for the page, so it runs in Node too
src/model         runs the language model in a worker of the browser: pieces of words, vectors, loading
src/ui            the desk, the line between two passages, the steps, the questions, the sign sheet. worker.js runs the core, config.js has the switch of the model
model             the files of the language model and of ONNX Runtime Web, their sources and licences
demo              four folders and the script that makes them
tests             tests of the core, and e2e.py for the page
```

One library is used: ONNX Runtime Web, for the language model. .docx and .xlsx files are unpacked with the `DecompressionStream` of the browser.

## How it was made

Gennadiy Kozlov, a student in Kokshetau, Kazakhstan, made it for the Create AI Agents Championship in Dubai.
Claude Code (Anthropic) wrote almost all of the code.

License of the code: MIT (`LICENSE`). Language model and ONNX Runtime Web: MIT (`model/LICENSES.txt`). Type: IBM Plex Sans, SIL Open Font License 1.1 (`src/ui/fonts/OFL.txt`).
