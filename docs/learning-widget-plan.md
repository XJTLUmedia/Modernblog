# ModernBlog learning widget

Decision and implementation plan · updated 29 December 2026

## Product decision

Serve authors who already publish technical tutorials in Markdown. Give them a way to check what readers remember without migrating their sites or asking readers for credentials. A reader should be able to read the whole article, make a choice, see a correction, locate the evidence, and revisit missed questions. A publisher should be able to inspect every claim before publishing.

Early feedback raised four problems. Migrating a blog is costly, readers do not want API keys, incorrect answers can teach mistakes and readers forget details over time. Judge the design by whether publishers can deploy it successfully and readers can verify the answers.

## Source checks and scanned PDFs in 1.6

The [generator](../widget/generate.ts) uses fixed questions about the author's words and explicit numerical or comparison rules. The [evidence checks](../widget/evidence.ts) require a unique anchor in the full reading. Only selected passages can supply options. The generator rejects co-occurring alternatives, aliases, abbreviations, overlapping phrases and close inflections using [Wink Porter2](https://github.com/winkjs/wink-porter2-stemmer). After the choices are shuffled it checks that only the keyed answer occurs in the cited sentence. For a blank, exactly one offered completion must reconstruct the quotation anywhere in the reading. These checks run on the retry too. For calculations and direct comparisons, the answer follows from the stated rule.

[Research on distractors](https://arxiv.org/abs/2402.01512), [question filtering](https://arxiv.org/abs/2010.09598), [Learning to Distract](https://doi.org/10.1145/3340531.3411997) and an [item-writing study](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=3177765) motivate separating candidate generation from acceptance. The checks establish a textual or numerical key. They cannot establish the truth of the source or catch every possible paraphrase. When a check fails, the generator omits the candidate instead of filling a quota.

[PDF.js](https://github.com/mozilla/pdf.js) extracts selectable text. For scans, [Tesseract](https://research.google/pubs/an-overview-of-the-tesseract-ocr-engine/) runs in a local worker through [tesseract-wasm](https://github.com/robertknight/tesseract-wasm) using [English trained data](https://github.com/naptha/tessdata). The [recognizer](../widget/ocr.ts) keeps low-confidence text visible for correction. A sentence needs a mean word score of at least 0.90, a minimum of 0.72 and at least 0.86 for words with digits. If less than half the text qualifies, the entire page requires review. These are engineering cutoffs, not probabilities. The offline package includes the worker, language data and PDF image decoders.

## Detailed questions and review in 1.4

The [relationship extractor](../widget/details.ts) reuses [Compromise](https://github.com/spencermountain/compromise) tags and verb roots. It looks for explicit conditions, time order, reasons, actions and purposes. The generator pairs details of the same kind from different statements, rejects known ambiguous prompts and can ask the reverse question after a miss. For a supported numeric bound it computes nearby values and checks whether equality qualifies. It keeps a single source quote for both prompts.

[Heilman and Smith](https://aclanthology.org/N10-1086/) motivate producing several candidates before ranking. [Desai et al.](https://aclanthology.org/W18-3701/) examine discourse relationships in comprehension questions. [Pedagogical content selection](https://arxiv.org/abs/2110.04123) and [diverse selection](https://aclanthology.org/2023.eacl-srw.13/) inform filtering. We use [Wink's Jaccard distance](https://github.com/winkjs/wink-distance) on content words alongside section and question-type coverage. The cutoffs and weights are engineering choices. Word overlap can miss paraphrases or hide distinct related statements.

The [reader](../widget/reader.ts) separates round scores from first attempts. A wrong answer adds one item to a focused follow-up quiz. Both prompts update one [FSRS card](../widget/progress.ts). [Research on feedback](https://pubmed.ncbi.nlm.nih.gov/18491500/) supports correcting errors after multiple-choice questions. The [SSRN study of retrieval between reading blocks](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=4952927) concerns a different setting. Neither study establishes a learning benefit for this particular generator.

### Local verification on 28 December 2026

With up to five questions requested per document, the local generator returned 48 questions across ten articles. All 48 quotations occurred in exactly one source block. Of these questions, 38 had no blank to fill and 31 included a second prompt. The rest use recall before showing the original choices on a retry. The sample covered MDN on [Promises](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise), [HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching), [the cascade](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascade/Introduction) and [closures](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures), React on [component design](https://react.dev/learn/thinking-in-react) and [state](https://react.dev/learn/state-as-a-snapshot), Kubernetes on [core concepts](https://kubernetes.io/docs/concepts/overview/) and [services](https://kubernetes.io/docs/concepts/services-networking/service/), and the Rust book on [ownership](https://doc.rust-lang.org/book/ch04-01-what-is-ownership.html) and [borrowing](https://doc.rust-lang.org/book/ch04-02-references-and-borrowing.html).

These are checks of structure and source matching on the Markdown versions. The articles also informed tuning. The counts do not measure semantic accuracy. Distractors can still be weak, especially for code identifiers. The caching tutorial's five automatic questions all had separate follow-ups. Local Chromium and WebKit runs checked scores, follow-ups, persistence, passage navigation and due reviews using an advanced browser clock.

## Article coverage and passage selection in 1.3

The [passage reader](../widget/passages.ts) collects the readable text of the current document in order, including the end of long articles. The [selection controls](../widget/source-picker.ts) show what is available, what is selected and which paragraphs the questions cite. The default uses the article. Readers can include additional page text, restrict the quiz to sections or paragraphs, or work through uncited passages. A draft saves only cited text unless the reader opts to keep the entire selection.

For long elements such as a plain-text document, the [source highlighter](../widget/highlight.ts) uses [dom-anchor-text-position](https://github.com/tilgovi/dom-anchor-text-position) to locate a unique quote in the original document. The [CSS Custom Highlight API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Custom_Highlight_API) lets the reader mark that range without rewriting the article.

The [generator](../widget/generate.ts) scores eligible sentences in consecutive batches. It uses [Compromise](https://github.com/spencermountain/compromise) for English part-of-speech tags alongside [yake-ts](https://github.com/jayf0x/yake-ts) and the document’s formatting. It gives distinct headings a turn when the quiz is long enough. Shorter quizzes draw from successive ranges of the reading. Questions, answer choices and context come from the selection. The complete reading is used to reject ambiguous source links.

[Steuer et al.](https://arxiv.org/abs/2110.04123) study which sentences and answers make useful questions. [Hadifar et al.](https://aclanthology.org/2023.eacl-srw.13/) consider relevance and topic diversity across educational documents. [Carbonell and Goldstein](https://doi.org/10.1145/290941.291025) study redundancy in ranked results. These ideas inform the coverage rules. The automatic question count and the use of headings are product choices. [Kubik et al.](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=4952927) study retrieval practice between reading blocks in a university course. The learning effects of this widget have yet to be measured.

## Automatic generation in 1.1

The first version still required authors to write or import every quiz. Version 1.1 makes the one-script install the starting point. The extension lets readers try the same feature before a site adopts it. The reviewed reader remains available to publishers who need control over wording.

| Stage | Implementation | Acceptance condition |
| --- | --- | --- |
| Detect | [Article selection](../widget/detect.ts) ranks semantic containers and filters common page furniture. The fallback runs [Mozilla Readability](https://github.com/mozilla/readability) on detached text nodes. | A single eligible article yields visible paragraphs. A missing explicit selector or ambiguous feed yields no automatic panel. |
| Generate | [Question generator](../widget/generate.ts) combines emphasized terms, code, literal definitions and [YAKE](https://doi.org/10.1016/j.ins.2019.09.013) via [yake-ts](https://github.com/jayf0x/yake-ts). It ranks sentences, chooses alternatives from the same document, checks one unique source per question and applies the shared schema. | No model, network request, author-supplied JSON or reader credentials. Regeneration is deterministic for the same segmentation, article and settings. |
| Place | [Automatic runtime](../widget/auto-runtime.ts) appends one element or fills a chosen placement. DOM changes trigger a debounced refresh. A reviewed embed takes priority. | An article added after navigation receives one quiz. A question can focus its original paragraph and return. |
| Review | The extension and publisher review mode save a draft with supporting paragraphs. The [editor](../widget/studio.ts) also generates drafts when opening Markdown. The CLI has a local `auto` command. | Importing a saved draft recovers its answers and evidence. Editing invalidates approval for a reviewed export. Automatic quizzes identify themselves as generated. |
| Integrate | [Blog integration](../src/components/PostPractice.tsx) uses automatic generation for posts without saved practice material. [Extension](../widget/extension/manifest.json) runs only after a toolbar action. | Older quizzes keep working. A second extension click focuses the same widget. No always-on access to browsing activity. |
| Distribute | Build both scripts, a static ZIP, a browser package and a separate extension ZIP. Publish a live lesson, [an article using the script](https://xjtlumedia.github.io/Modernblog/automatic-quizzes.html), a short recording and a [publisher feedback form](https://github.com/XJTLUmedia/Modernblog/issues/new?template=publisher-feedback.yml). | Verify downloads against an isolated build, then collect first-hand feedback on which sites work and where embedding fails. |

**Tradeoffs.** [Chrome Quizzer](https://github.com/edvilme/chrome-quizzer) and [Saar AI](https://github.com/deepak-terse/saar-ai) demonstrate on-device generation with a browser model. [Transformers.js](https://github.com/huggingface/transformers.js) can run local models. We chose extractive questions so the main experience works on browsers without a downloaded model. The TypeScript YAKE port is small and relatively new. Its version is pinned and it is only one signal for ranking terms.

[Research on distractors](https://aclanthology.org/2024.emnlp-main.799/) and [cloze question generation](https://arxiv.org/abs/2004.09853) identifies a real difficulty in selecting plausible alternatives that remain incorrect. A unique source sentence is useful evidence of wording. It cannot certify that a question is unambiguous. The [SSRN essay corpus study](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=3087215) draws on annotated learner mistakes. We do not have that data for technical tutorials. Keep automatic mode for low-stakes practice and ask authors to review important material.

## Automatic generation on the installation page

1. The [generator](../widget/generator.ts) accepts a link, a paste, a file or an extension draft. A new request cancels the prior one. It renders the extracted article beside temporary practice questions and keeps the publisher installation at [the embed section](https://xjtlumedia.github.io/Modernblog/#embed).
2. The [URL importer](../widget/web-article.ts) resolves public source APIs before general cross-origin requests. Optional [Jina Reader](https://github.com/jina-ai/reader) retrieval requires an explicit choice. Keep queries and private links out of this service. The extension remains a separate option for pages the user has open.
3. [Extraction](../widget/import-article.ts) uses [parse5](https://github.com/inikulin/parse5) and Mozilla Readability. Rebuild a detached document with structural tags only, discard page scripts and resource URLs, and display the resulting prose as text. Parse Markdown tables with [micromark](https://github.com/micromark/micromark-extension-gfm-table) so table rows never become questions.
4. Reuse the question generator, answer validation and passage lookup. Store only review metadata for imports unless the user chooses a temporary session. On request, [transfer a draft](../widget/save-draft.ts) to the editor through a short-lived same-origin [BroadcastChannel](https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API) or a user-saved file.
5. Check real article imports, opt-in boundaries, source navigation, cancellation, mobile layout, offline review and export. Publish the static assets through the Pages branch. Keep store distribution and promotion separate from the website update.

## Evidence and reuse decisions

| Existing work | What it provides | Decision |
| --- | --- | --- |
| [Quizdown.js](https://github.com/bonartm/quizdown-js) | In-page Markdown quizzes with hints | Good interaction precedent, archived in 2025. Avoid depending on its runtime. |
| [MkDocs Quiz](https://github.com/ewels/mkdocs-quiz) | Markdown authoring, local progress and multiple choice in MkDocs | Recommend to publishers already satisfied with MkDocs. Our first integration must also work in plain HTML and Next.js. |
| [Orbit](https://github.com/andymatuschak/orbit) | Embedded prompts and synchronized repetition | Cross-device scheduling is valuable but adds service dependencies. Keep state on the publishing origin. |
| [SurveyJS](https://github.com/surveyjs/survey-library) | General form and quiz engine | Prefer for full assessments. A single radio group with an author-selected index needs no form engine, expression interpreter or rich text renderer. |
| [Lit](https://github.com/lit/lit), [Valibot](https://github.com/open-circle/valibot) | Custom element rendering, scoped styles and runtime data validation | Bundle in the browser file. Native controls supply keyboard behavior. Use the same schema at publication and load. |
| [mdast parser](https://github.com/syntax-tree/mdast-util-from-markdown), [text extraction](https://github.com/syntax-tree/mdast-util-to-string) | Markdown nodes and visible text | Use for authoring and matching evidence. Keep the parser out of the reader download. |
| [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) | Existing spaced repetition scheduler | Use the Node 20-compatible v5 series. Map misses to Again and correct choices to Good. This mapping is a product choice. |

[Yang et al.](https://pubmed.ncbi.nlm.nih.gov/33683913/) found classroom benefits from retrieval practice. [Butler and Roediger](https://pubmed.ncbi.nlm.nih.gov/18491500/) found corrective feedback reduces errors from multiple-choice distractors. [A data science course study](https://arxiv.org/abs/2507.05629) cautions that generated questions still require human review. [ACM research on navigating scientific papers](https://doi.org/10.1145/3555629) motivates making passage navigation explicit. [Research on mobile learning features](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=4787947) concerns a different audience and does not establish blog adoption. These findings inform the design. They do not establish a learning gain for this widget.

## Original delivery sequence

| Phase | Implementation | Exit criterion |
| --- | --- | --- |
| 1. Contract | Versioned quiz data with a stable ID, title, question IDs, choices, correct index, explanation and visible source quote. Validate counts, duplicates, length and bounds. | Broken content produces a useful message. Unreviewed material cannot be exported as a published quiz through the editor. |
| 2. Reader | Ship one self-contained script defining a custom element. Accept an inline data attribute or static JSON URL. Render one question at a time, give immediate feedback, link to the passage, show results and allow repeat practice. | A static page supports keyboard use and multiple independent embeds. No AI call, account, third-party telemetry or reader key. |
| 3. Retention | Store versioned FSRS cards and recent outcomes per quiz on the host origin. Allow review of missed or due questions, replay and local reset. | Changed questions invalidate stale progress. Blocked or corrupted storage does not prevent practice. |
| 4. Authors | Parse Markdown to choose a source paragraph. Support manual composition and optional AI-assisted drafts through a transferable prompt. Validate returned evidence against the article. Review, preview and export an embed or JSON. | Every published question has a correction and a source. Re-editing invalidates approval. The static editor never requests an API key. |
| 5. Host integration | Render blog body first. Allow published quiz JSON in the existing recall column and preserve string-array questions for older posts. Restore complete admin editing data. | Old posts remain readable. The widget uses no database. The optional blog requires a session and post revision migration. |
| 6. Distribution | Build an interactive tutorial, editor, integration instructions and downloadable script. Publish only the static output to GitHub Pages. Add a tagged release, clear repository description, topics and direct demo link. | Verify deployed bytes, mobile layout, source navigation, export and a clean second host before announcing. |

## Release checks and remaining evidence

The 1.1 walkthrough covered the live tutorial in Chromium and WebKit, article highlighting and return, keyboard input, retry, saved progress, draft import and invalidation after edits. An isolated Chromium profile loaded the extension package and exercised toolbar activation, deduplication, closing and draft import. A clean dependency install and production build produced the same widget bundle hashes as the working tree.

A manual content review used public documentation from [MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching), [Python](https://docs.python.org/3/tutorial/datastructures.html), [SQLite](https://www.sqlite.org/whentouse.html), [React](https://react.dev/learn/thinking-in-react), [Git](https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F), [GitHub](https://docs.github.com/en/get-started/start-your-journey/about-github-and-git) and [NASA](https://science.nasa.gov/earth/facts/). These were isolated snapshots with external assets disabled. For the local 1.1.1 build, a second pass covered 15 documentation pages, including [Kubernetes](https://kubernetes.io/docs/concepts/overview/), [Django](https://docs.djangoproject.com/en/5.2/topics/db/transactions/) and [PostgreSQL](https://www.postgresql.org/docs/current/tutorial-transactions.html). The 45 questions each matched a single passage. Source navigation worked on all 45 in automatic mode and after loading the same questions in the standalone reader. This checks navigation and matching only. The review exposed weak answer choices and led to stronger filters. It does not establish accuracy, adoption or a learning benefit. Ask consenting publishers which questions they keep, edit or discard and why. Evaluate delayed recall separately from installations.

### Article imports and blocked pages

The browser checks for this change covered the installation page on Chromium and WebKit, editing through a second tab, local file processing, draft reimport and cancellation. Live article checks included a direct React page, MDN’s GitHub source, the Wikipedia API, DEV, WordPress.com, GitHub, Stack Overflow, and opt-in Jina Reader requests for Python, PostgreSQL and Django documentation. These observations depend on the public sites and their current responses.

In a clean Chromium profile with the unpacked extension, the browser’s extension action generated three questions each on Python, PostgreSQL, MDN and Wikipedia. All 12 answer links highlighted one matching paragraph, and each site produced a downloadable draft. This pass exposed layout problems on grid pages and changes to bibliography links. The placement now favors the reading column, and the detector excludes bibliographies. It does not establish that every public or signed-in site can be read.

## Reading beside the original in 1.2

The installation page builds the quiz on the left and renders the imported text on the right. [Split.js](https://github.com/nathancahill/split) handles resizing. The keyboard divider has arrow controls and an Enter reset. Narrow screens stack the panes. An imported copy cannot reflect a private browser session. Use the extension for a live article.

1. A toolbar click grants temporary access to one tab through [activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab). The [worker](../widget/extension/worker.js) uses [native split view](https://developer.chrome.com/blog/split-view-api-extensions) where available. The [study page](../widget/study.ts) verifies that the two tabs are paired before it [reads the article](../widget/capture.ts). Other Chromium versions can place an [on-page panel](../widget/toolbar-layout.ts) beside the text or below it.
2. Keep the active post separate from navigation, ads, replies and recommendations. Public URL imports can use [Hacker News](https://github.com/HackerNews/API), [Bluesky](https://docs.bsky.app/docs/advanced-guides/api-directory), [Mastodon](https://docs.joinmastodon.org/methods/statuses/#get) and [MediaWiki](https://www.mediawiki.org/wiki/API:Parsing_wikitext). The optional external reader requires an explicit choice. A [multi-type content extraction benchmark](https://arxiv.org/abs/2605.21097) and [work on discussion structure](https://dl.acm.org/doi/10.1145/3686913) motivated checking more than article-shaped pages.
3. [Watch for changes](../widget/watch.ts) to visible prose while the quiz is open. Ignore invisible line breaks and soft hyphens. Verify the quotation before grading and highlighting. Rebuild the quiz when the article changes. After a cross-origin sign-in redirect the reader can click again on the original tab. No credentials, cookie permissions or paid-content retrieval service are involved.
4. Keep drafts local. The split view stores progress in the extension and the in-page mode stores progress on the publisher’s origin. The [privacy guide](../widget/site/extension-privacy.html) explains removal and saved excerpts.

## Live site coverage

Observed on 26 December 2026 using [ModernBlog 1.2.0](https://xjtlumedia.github.io/Modernblog/#install) and the [published download](https://xjtlumedia.github.io/Modernblog/modernblog-extension.zip). The [Pages revision](https://github.com/XJTLUmedia/Modernblog/commit/2d49374673c8e0c611e343082d3ae0066427ec1c) includes the public importer changes. Each row represents a sampled page. Counts refer to graded questions on the linked pages. The two columns overlap.

- **Extension.** 46 sites, 136 answers. Used the unpacked ZIP in a clean Edge 160 profile with native split view. Verified the paired tabs, quiz on the left, original on the right, unique matching highlights, return to the question, score, downloaded draft contents and closing without closing the original. Rechecked the two panes at 703 pixels each.
- **Website.** 39 sites, 115 answers. 21 sites used the default settings and 18 used the optional Jina Reader. Direct means the browser read the URL. Published source means a public API or repository supplied the text. Jina Reader receives the public link with consent. Each run checked the right-hand reading pane, the answer links, score and saved draft. A dash means no successful result is claimed for that route.
- **Changes while reading.** On a real public Substack article in an isolated browser, hiding and restoring an existing paragraph changed the visible count from 22 to 21 to 22. Questions changed, the original returned and an article reload reconnected. This checks rendered text updates. Paid subscriber accounts were unavailable.
- **Browser controls.** Checked Chromium 148 at six widths from 320 to 1440 pixels, WebKit at 390 pixels, a wrong answer, reader cancellation, drag and keyboard resizing, editor transfer and draft restoration. A public link blocked by cross-origin restrictions made no requests to Jina before consent. The older Chromium panel also completed source jumps on real pages.

| Sampled source | Extension | Website | Website route |
| --- | ---: | ---: | --- |
| [Substack](https://on.substack.com/p/start-basics) | 3 | 3 | Opt-in reader |
| [DEV Community](https://dev.to/tolobayo/javascript-event-loop-everything-you-need-to-know-explained-in-simple-terms-fg0) | 3 | 3 | Published source |
| [WordPress.com](https://en.blog.wordpress.com/2026/12/24/awesome-site-day-website-examples/) | 3 | 3 | Published source |
| [Hacker News](https://news.ycombinator.com/item?id=34880402) | 2 | 2 | Published source |
| [Rust users forum](https://users.rust-lang.org/t/unifying-borrow-and-reborrow-conceptually-via-access/66065) | 3 | — | — |
| [Lobsters](https://lobste.rs/s/z8rowj/how_do_you_keep_track_things_you_learn) | 3 | 3 | Opt-in reader |
| [Discourse Meta](https://meta.discourse.org/t/understanding-discourse-for-new-users/96331) | 3 | — | — |
| [Bluesky](https://bsky.app/profile/bsky.app/post/3n4uxvt5rns2s) | 2 | 2 | Published source |
| [Mastodon.social](https://mastodon.social/@simonbs/115586440327839520) | 3 | 3 | Published source |
| [GitHub](https://github.com/mozilla/readability) | 3 | 3 | Published source |
| [Wikipedia](https://en.wikipedia.org/wiki/Spaced_repetition) | 3 | 3 | Published source |
| [Python](https://docs.python.org/3/tutorial/datastructures.html) | 3 | 3 | Opt-in reader |
| [MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise) | 3 | 3 | Published source |
| [React](https://react.dev/learn/thinking-in-react) | 3 | 3 | Direct |
| [PostgreSQL](https://www.postgresql.org/docs/current/tutorial-transactions.html) | 3 | 3 | Opt-in reader |
| [Django](https://docs.djangoproject.com/en/5.2/topics/db/transactions/) | 3 | 3 | Opt-in reader |
| [Kubernetes](https://kubernetes.io/docs/concepts/overview/) | 3 | 3 | Opt-in reader |
| [SQLite](https://www.sqlite.org/whentouse.html) | 3 | 3 | Opt-in reader |
| [Git](https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F) | 3 | 3 | Direct |
| [NASA Science](https://science.nasa.gov/earth/facts/) | 3 | 3 | Opt-in reader |
| [web.dev](https://web.dev/articles/howbrowserswork) | 3 | 3 | Opt-in reader |
| [W3C Web Accessibility Initiative](https://www.w3.org/WAI/fundamentals/accessibility-intro/) | 3 | 3 | Direct |
| [Go Blog](https://go.dev/blog/slices-intro) | 3 | 3 | Opt-in reader |
| [Chrome for Developers](https://developer.chrome.com/blog/split-view-api-extensions) | 3 | 3 | Opt-in reader |
| [freeCodeCamp](https://www.freecodecamp.org/news/javascript-closures-explained-with-example/) | 3 | 3 | Direct |
| [DigitalOcean](https://www.digitalocean.com/community/tutorials/understanding-hoisting-in-javascript) | 3 | 3 | Opt-in reader |
| [CSS-Tricks](https://css-tricks.com/snippets/css/a-guide-to-flexbox/) | 3 | — | — |
| [Atlassian](https://www.atlassian.com/git/tutorials/what-is-git) | 3 | 3 | Opt-in reader |
| [Hugging Face](https://huggingface.co/blog/how-to-generate) | 3 | 3 | Published source |
| [Node.js](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick) | 3 | 3 | Opt-in reader |
| [Open Source Guides](https://opensource.guide/how-to-contribute/) | 3 | 3 | Direct |
| [Stanford Encyclopedia of Philosophy](https://plato.stanford.edu/entries/logic-classical/) | 3 | 3 | Opt-in reader |
| [Harvard CS50](https://cs50.harvard.edu/x/2025/notes/0/) | 3 | 3 | Opt-in reader |
| [Chromium](https://www.chromium.org/developers/design-documents/multi-process-architecture/) | 3 | 3 | Opt-in reader |
| [Julia](https://docs.julialang.org/en/v1/manual/types/) | 3 | 3 | Direct |
| [MongoDB](https://www.mongodb.com/docs/manual/core/document/) | 3 | 3 | Opt-in reader |
| [Our World in Data](https://ourworldindata.org/data-insights/life-expectancy-has-increased-at-all-ages) | 3 | — | — |
| [Wikivoyage](https://en.wikivoyage.org/wiki/Kyoto) | 3 | 3 | Published source |
| [Wikibooks](https://en.wikibooks.org/wiki/Digital_Photography/Introduction) | 3 | 3 | Published source |
| [European Space Agency](https://www.esa.int/Science_Exploration/Space_Science/Mars_Express/Dark_meets_light_on_Mars) | 3 | — | — |
| [NOAA Ocean Service](https://oceanservice.noaa.gov/facts/coralmadeof.html) | 3 | — | — |
| [US National Park Service](https://www.nps.gov/yell/learn/nature/hydrothermal-features.htm) | 3 | 3 | Direct |
| [Project Gutenberg](https://www.gutenberg.org/files/11/11-h/11-h.htm) | 3 | — | — |
| [OpenStax](https://openstax.org/books/astronomy-2e/pages/1-6-a-tour-of-the-universe) | 3 | — | — |
| [The Rust Programming Language](https://doc.rust-lang.org/book/ch04-01-what-is-ownership.html) | 3 | — | — |
| [Wikisource](https://en.wikisource.org/wiki/Gettysburg_Address_%28Lincoln_Memorial%29) | 3 | 3 | Published source |
| [Stack Overflow](https://stackoverflow.com/questions/11227809/why-is-processing-a-sorted-array-faster-than-processing-an-unsorted-array) | — | 3 | Published source |
| [Andrej Karpathy’s blog](https://karpathy.github.io/2015/05/21/rnn-effectiveness/) | — | 3 | Direct |

**Access limits.** Reddit showed human-verification or network access screens. Medium, Lemmy.world, Cloudflare and Smarthistory returned access restrictions in the clean browser. No quiz from a challenge was counted. The live extension can only work once the selected tab is permitted and has enough readable text. Stack Overflow’s published API supplied an answer even though the article page itself denied access. An earlier Hugging Face reader request failed. Both the original article and a second post passed through the official repository after the fix. Some network requests timed out on earlier runs and succeeded on retry. The counts describe these checks only. Uptime, learning outcomes and question quality require separate evaluation.

## Boundaries and operations

- Treat article and model output as untrusted text. Match a real paragraph after whitespace normalization, never insert publisher HTML, and avoid user-supplied script paths in exports. Answer keys are public, so use this for self-study only.
- A browser can search ordinary rendered paragraphs on its own page. If a renderer changes the wording or isolates the text in an iframe, show the quotation and explain the missing match. Never silently point at an unrelated paragraph.
- Prefer self-hosting for production. An optional remote JSON file requires CORS. A reader's local schedule stays on that browser and origin. No fingerprinting, contact collection, background notifications or automated outreach.
- Keep an explicit allowlist for Pages. Do not include the monolith's local environments, databases, git history, logs or credentials. Roll back by redeploying the last known good static release. Preserve existing quiz data when updating the widget.
- Defer cross-device sync, WordPress packaging, hosted AI billing, a hosted model proxy and LMS grading until actual adopters request them.
