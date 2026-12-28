# Before You Sign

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
2. **Look.** It opens each file and decides what it is: a contract, an order, a price schedule, an invoice, a delivery note, a quotation, a policy.
3. **Plan.** It lists the facts that must agree in this folder for this goal.
4. **Act.** It makes one check at a time. Each step shows its reason, its result and the exact words in the documents.
5. **Re-plan.** A result adds or drops steps. When an invoice is higher than the contract, it looks for an amendment before it calls that a mistake.
6. **Ask.** When two documents disagree and nothing decides, it shows both passages and asks one question.
7. **Fix.** It writes a corrected copy with tracked changes, or a letter. You approve each one. The original file is not changed.
8. **Check again.** It reads the new file and repeats the checks.
9. **Remember.** It can keep your answer as a rule in this browser. A rule changes the next run, and you can delete it.
10. **Stop.** The sign sheet says what agrees, what is open and what was not checked.

Amounts, dates and names are compared by code, not by a language model. The same folder gives the same answer each time.

There is a place for a sentence model that compares the meaning of clauses in two languages. The model is not in this version.
Until it is added, the sign sheet says that the meaning was not compared.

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

Accuracy on folders that the code was not tuned on:

MEASURED: to be filled

## Limits

- It reads .docx, .xlsx, .csv and .txt. It does not read PDF files, scans, pictures, or the old .doc and .xls formats. The sign sheet names each file that was not read.
- It reads English and Arabic.
- Without the sentence model it does not compare the meaning of clauses.
- It writes corrected copies of .docx files. A mistake in a spreadsheet, or in a document from the other side, goes into a letter.
- It can miss a mistake, and it can raise a false alarm. Read the documents yourself before you sign.
- It does not give legal advice.
- The Arabic texts in the demo folders and in the corrections were not reviewed by a native speaker yet.
- Limits of size: 30 files at a time, 30 MB for one file.

## What is where

```
index.html        the page
src/core          reading, facts, plan, checks, agent loop, rules, writer. No code for the page, so it runs in Node too
src/ui            the desk, the line between two passages, the steps, the questions, the sign sheet
demo              four folders and the script that makes them
tests             tests of the core, and e2e.py for the page
```

No libraries are used. .docx and .xlsx files are unpacked with the `DecompressionStream` of the browser.

## How it was made

Gennadiy Kozlov, a student in Kokshetau, Kazakhstan, made it for the Create AI Agents Championship in Dubai.
Claude Code (Anthropic) wrote almost all of the code.

Type: IBM Plex Sans, SIL Open Font License 1.1 (`src/ui/fonts/OFL.txt`).
