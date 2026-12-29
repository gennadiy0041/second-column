# The language model of Second Column

This folder holds a small open AI model and the program that runs it inside the browser. The page loads four files from here: 46.3 MB
together. Nothing is loaded from another site, and no text of a person is sent anywhere.

The model has one task: it says which English clause and which Arabic clause speak of the same subject. Code compares the amounts, dates and
names in each pair.

| File | Bytes | SHA-256 | Made by |
|---|---|---|---|
| `e5-small-en-ar.onnx.gz` | 41,491,362 (59,035,097 unpacked) | `ee559c7bdf33302b5ed1dba6007cd06464b0033e2d562da8de519933d3bd2c82` | `build/cut_vocabulary.py` |
| `tokenizer-en-ar.json.gz` | 913,840 | `4b9953a616903037cf060b2947cb622efeb3b95b2b64123ae5b0612ff6c6ecde` | `build/cut_vocabulary.py` |
| `ort-wasm-simd-threaded.wasm.gz` | 3,827,372 (14,848,852 unpacked) | `c3c9024ba5d62ee0c1b646bed8bcaee64391850afe066c74141480700e4e42b1` | `build/pack_runtime.mjs` |
| `ort.wasm.bundle.min.js` | 77,024 | `51bd7168175767324ab0acfcfc4ca94a096a3826e3ebac9ccc4f195eb865f8dd` | `build/pack_runtime.mjs`, only the ending of the name is new |

`node --test tests/model.test.js` compares these four sums with the files.

## Sources

- **multilingual-e5-small** by Liang Wang and others, [intfloat/multilingual-e5-small](https://huggingface.co/intfloat/multilingual-e5-small), MIT
  License. The int8 ONNX file and `tokenizer.json` come from [Xenova/multilingual-e5-small](https://huggingface.co/Xenova/multilingual-e5-small),
  revision `761b726`.
- **ONNX Runtime Web** 1.31.1, npm package `onnxruntime-web`, Copyright (c) Microsoft Corporation, MIT License.
- The licence text is in `LICENSES.txt`.

## What was cut

- The original files are 118.3 MB (model) and 17.1 MB (tokenizer).
- The model knows 250,002 pieces of words in about 100 languages. 95,680 of them are kept: all pieces of plain Latin and Arabic letters, digits
  and signs. The rows of the other pieces were taken out of the table of the model. No other weight was changed.
- Both build scripts give the same bytes when they run again. They need the Python packages `onnx` 1.23.2 and `numpy`.

## What was measured (29 December 2026)

- Pieces: 107,819 of 107,819 lines from the development folders give the same pieces as the original tokenizer.
- Vectors: 4,615 lines, 1,693 of them with Arabic, give the same numbers as the original model in ONNX Runtime for Python.
- Page, in Microsoft Edge on one laptop with a local server: the model starts in 1.3 to 2.3 seconds, reads 60 clauses in about 3 seconds and
  takes about 370 MB of memory. It was not tried in Firefox, in Safari, on phones or with a slow connection.

## When the program believes it

These limits hold for whole clauses of 26 signs and more, in English and Arabic, without the clause number. They are in `src/core/match.js` and
`src/core/pairing.js`.

- A sure pair: each clause is the best partner of the other one, the score is 0.86 or more, and the second best is at least 0.02 lower.
- Between two sure pairs a score of 0.86 is enough.
- Two clauses that stand side by side and score below 0.83 speak of different subjects. The page shows them, and their values are not compared.
- A clause without a sure partner is named, and its values are not compared.

The limits were chosen on the same development folders on which they were measured, and the Arabic texts there were written by AI agents. A
real translation can be freer. The model does not see a missing "not", two parties that changed places, or another number.
