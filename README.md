# Fasl فصل

**Ask a question about Moroccan law. Get the article that answers it, with the exact words highlighted.**

Fasl works in French, Arabic, Darija and English. It reads ten official laws, more than 5,000 articles. If the answer is not in them, it says so.

**[Open Fasl: fasl-maroc.vercel.app](https://fasl-maroc.vercel.app)**

![The first page of Fasl: a sheet of paper for the question, four sticky notes with suggested questions, and the laws as coloured folders](docs/home.png)

*Fasl explains the law. It is not a lawyer.*

## The idea: do not trust the AI, check it

Most legal chatbots ask an AI to cite its sources, then believe it. In Fasl, ordinary code checks every sentence after the AI has written it:

1. **The quote** must be in the article, word for word ([`server/quote.js`](server/quote.js)). The words highlighted on the page come from the law, never from the AI.
2. **The numbers** must be in the paragraph that is quoted, whether they are written `48`, `quarante-huit` or `ثمان وأربعين` ([`server/numbers.js`](server/numbers.js)).

A sentence that fails is thrown away, and the page says so. The second check exists because a test answer once quoted a real article but gave the prison sentence of the paragraph just below.

## The exam

42 questions in three languages, never used to tune Fasl. The expected articles were written down before the test.

| | Result |
|---|---|
| The right article is among those given to the AI | **33 / 34** |
| The answer quotes the expected article | **30 / 34** |
| Fasl stays silent when its laws have no answer | **8 / 8** |

These are the results of the first run, with the AI of Cloudflare. The mistakes were then used to correct Fasl, so a new run would not be a fair exam any more. The expected articles were chosen by the author, not by a lawyer. You can read [the questions](tests/questions.txt) and [the answers](tests/exam.json).

## How it works

```
question ──► an AI rewrites it in legal Arabic and French, and picks the laws
         ──► bge-m3 turns the text into a vector
         ──► search in 9,165 vectors (about 7 ms)
         ──► an AI answers from the closest articles, with one quote for each sentence
         ──► code checks the quotes and the numbers
         ──► the page opens the law next to the answer
```

| Folder | What it does | Made with |
|---|---|---|
| [`site/`](site) | The page: desk, folders, answers, law browser | JavaScript, Vite, no framework |
| [`server/`](server) | Search, answers, checks, daily limit | Cloudflare Workers, Workers AI, Durable Objects |
| [`laws/`](laws) | Turns the official PDF files into clean articles | Python, pypdfium2 |
| [`tests/`](tests) | Unit tests and the exam | Node, Python |

### Four AI services, one after the other

When one is busy or has reached its free limit, the next one answers ([`server/llm.js`](server/llm.js)). The same code checks the result, whoever wrote it.

| Order | Service | Model |
|---|---|---|
| 1 | Cloudflare Workers AI | Gemma 4 26B, and gpt-oss 120B for a second try |
| 2 | Groq | gpt-oss 120B |
| 3 | OpenRouter | Gemma 4 31B, or Nemotron 3.5 Super when it is crowded |
| 4 | BazaarLink | DeepSeek Flash |

The normal search also needs Cloudflare, because it makes the vector of the question. When its free allowance is used up, a backup search by words takes over ([`server/words.js`](server/words.js)). It needs no AI, but it is weaker: on the 32 practice questions, the right article was in the first 8 results 29 times, and 32 times with the normal search. There is a limit of 200 questions a day for everybody and 15 for one visitor.

## The laws

Every text comes from an official Moroccan site. The links are in [`laws/sources.py`](laws/sources.py) and under every article.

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

The Arabic text is the law. When the numbers of a French translation differ from it, the translation is marked as older and is not given to the AI.

### Known limits

- The reform of the Family code announced in 2024 has not been passed, so it is not here.
- Article 573 of the Code of obligations and contracts was changed in 2024 by law 40.24. Fasl has the version of 2021.
- Arabic PDF files store letters in the wrong order. [`laws/read_pdf.py`](laws/read_pdf.py) repairs them, but a few words may still be damaged.
- A checked quote proves that the words are in the law, not that the AI understood them. Read the article.

## Run it

You need Node 22 and a free Cloudflare account.

```bash
npx wrangler dev -c server/wrangler.jsonc --port 8788   # the server; asks you to sign in to Cloudflare
cd site && npm install && npm run dev                   # the site, on http://localhost:5180
node --test tests/*.test.mjs                            # the tests that need no AI
```

The other three AI services are optional. Each needs a key, saved as a secret of the Worker and never in this repository:

```bash
npx wrangler secret put GROQ_KEY -c server/wrangler.jsonc         # same for OPENROUTER_KEY and BAZAARLINK_KEY
```

To put the site on Vercel, import this repository and choose `site` as the root directory.

To rebuild the laws, download the PDF files listed in `laws/sources.py`, then run `make_articles.py`, `embed.py`, `build.py` and `words.mjs` in `laws/`.

## Author

Mohammed Fakir, [@Symooomzip](https://github.com/Symooomzip)
