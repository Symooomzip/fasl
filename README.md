# Fasl فصل, Moroccan law article by article

Ask a question about Moroccan law in French, Arabic, Darija or English. Fasl opens the right article next to the answer and highlights the exact words that answer it. If the answer is not in its ten laws, it says so.

**Live: https://fasl-maroc.vercel.app**

![The first page of Fasl: a sheet of paper for the question, four suggested questions, and the laws as coloured folders](docs/home.png)

*Fasl explains the law. It is not a lawyer.*

## What makes it different

Most legal chatbots ask an AI to cite its sources and trust it. Fasl does not trust it. After the AI has written its answer, ordinary code checks every sentence:

1. **The quote** must exist in the article, word for word ([`server/quote.js`](server/quote.js)). What the page highlights is the place found in the law, never the text of the AI.
2. **The numbers** of the sentence must be in the paragraph that is quoted, whether they are written `48`, `quarante-huit` or `ثمان وأربعين` ([`server/numbers.js`](server/numbers.js)).

If one of them is missing, the sentence is thrown away and the page says so. The second check was added after a test answer quoted a real article but took the prison sentence of the paragraph just below.

## The exam

34 everyday questions in three languages, never used to tune the system, with the expected articles written down before, plus 8 questions that the laws do not answer. The first version of this project (a school project, in [`school/`](school)) took the same search exam.

| | School version | Fasl |
|---|---|---|
| Right article among those given to the AI | 5 / 34 | **33 / 34** |
| Same, only for laws the school version had | 5 / 12 | **12 / 12** |
| Final answer quotes the expected article | not measured | **30 / 34** |
| Says "not in my laws" when it should | not measured | **8 / 8** |

How to read it: these are the results of the first run. The mistakes were then used to correct the system, so a new run is not an exam any more. "Expected article" was decided by the author, not by a lawyer. The school version could not be compared on answers because the AI model it used was retired. Questions: [`tests/questions.txt`](tests/questions.txt). Answers of the first run: [`tests/exam.json`](tests/exam.json).

## How it works

```
question ──► AI 1 rewrites it in legal Arabic and French, and picks the laws
         ──► bge-m3 turns the three texts into one vector
         ──► search in 9,165 vectors: bit by bit first, then the best 400 number by number (about 7 ms)
         ──► AI 2 answers from the closest articles, with one quote for each sentence
         ──► code checks quotes and numbers ──► the page
```

| Part | Where | With |
|---|---|---|
| Laws: PDF to clean articles | [`laws/`](laws) | Python, pypdfium2 |
| Answer server | [`server/`](server) | Cloudflare Workers, Workers AI (bge-m3, Gemma 4 26B, gpt-oss 120B as second reader), a Durable Object for the daily limit |
| Site | [`site/`](site) | Plain JavaScript, Vite, no framework |

### When an AI does not answer

The AI of Cloudflare writes the first 70 answers of the day. After that, or when it fails, the question goes to the next free plan that has a key ([`server/llm.js`](server/llm.js)):

1. Cloudflare Workers AI: Gemma 4 26B, no key
2. Groq: gpt-oss 120B, `GROQ_KEY`
3. OpenRouter: Gemma 4 31B, or Nemotron 3.5 Super when it is crowded, `OPENROUTER_KEY`
4. BazaarLink: DeepSeek Flash, `BAZAARLINK_KEY`

Whoever writes, the same code checks the quotes and the numbers. The keys are optional secrets of the Worker, set with `npx wrangler secret put GROQ_KEY -c server/wrangler.jsonc`. None is in this repository. Only Cloudflare makes the search vectors, so if its free allowance is used up, the site says so and the laws stay readable.

It costs nothing to run, so there is a limit of 200 questions a day for everybody and 15 for one visitor.

## The laws

Every text comes from an official Moroccan site (Ministry of Justice, Constitutional Court, House of Councillors). Links are in [`laws/sources.py`](laws/sources.py) and under every article on the site.

| Law | Arabic version | French version |
|---|---|---|
| Constitution | 2011 | 2011 |
| Family code (70.03) | July 2021 | October 2005 |
| Penal code | August 2024 | April 2023 |
| Criminal procedure (22.01) | September 2025 | none |
| Obligations and contracts | January 2021 | March 2021 |
| Labour code (65.99) | July 2026 | October 2011 |
| Commercial code (15.95) | January 2026 | December 2019 |
| Companies (5.96) | August 2024 | none |
| Commercial leases (49.16) | 2016 | 2016 |
| Leases of homes and offices (67.12) | February 2019 | none |

The Arabic text is the law. When the figures of a French translation differ from the Arabic, the translation is marked as older and is not given to the AI.

### Known limits

- The reform of the Family code announced in 2024 is not voted, so it is not here.
- Article 573 of the Code of obligations and contracts was changed by law 40.24 in 2024. Fasl has the version of 2021.
- Arabic PDF files store letters in the wrong order. [`laws/read_pdf.py`](laws/read_pdf.py) repairs them, but a few words may still be damaged.
- A checked quote proves that the words are in the law. It does not prove that the AI understood them: read the article.

## Run it

You need Node 22 and a free Cloudflare account.

```bash
npx wrangler dev -c server/wrangler.jsonc --port 8788     # the answer server (asks you to sign in to Cloudflare)
cd site && npm install && npm run dev                     # the site, on http://localhost:5180
node --test tests/*.test.mjs                              # the tests that need no AI
```

To rebuild the laws: download the PDF files of `laws/sources.py`, then run `make_articles.py`, `embed.py` and `build.py` in `laws/`. To run the questions: start the server with `--var LAB:1`, then `python tests/run.py test,none my_run`.

## Author

Mohammed Fakir ([@Symooomzip](https://github.com/Symooomzip)). Fasl grew out of a school project.
