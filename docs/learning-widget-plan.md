# ModernBlog learning widget

Decision and implementation plan · 24 December 2026

## Product decision

Serve authors who already publish technical tutorials in Markdown. Give them a way to check what readers remember without migrating their sites or asking readers for credentials. A reader should be able to read the whole article, make a choice, see a correction, locate the evidence, and revisit missed questions. A publisher should be able to inspect every claim before publishing.

Early feedback raised four problems. Migrating a blog is costly, readers do not want API keys, incorrect answers can teach mistakes and readers forget details over time. Judge the design by whether publishers can deploy it successfully and readers can verify the answers.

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

## Delivery sequence

| Phase | Implementation | Exit criterion |
| --- | --- | --- |
| 1. Contract | Versioned quiz data with a stable ID, title, question IDs, choices, correct index, explanation and visible source quote. Validate counts, duplicates, length and bounds. | Broken content produces a useful message. Unreviewed material cannot be exported as a published quiz through the editor. |
| 2. Reader | Ship one self-contained script defining a custom element. Accept an inline data attribute or static JSON URL. Render one question at a time, give immediate feedback, link to the passage, show results and allow repeat practice. | A static page supports keyboard use and multiple independent embeds. No AI call, account, third-party telemetry or reader key. |
| 3. Retention | Store versioned FSRS cards and recent outcomes per quiz on the host origin. Allow review of missed or due questions, replay and local reset. | Changed questions invalidate stale progress. Blocked or corrupted storage does not prevent practice. |
| 4. Authors | Parse Markdown to choose a source paragraph. Support manual composition and optional AI-assisted drafts through a transferable prompt. Validate returned evidence against the article. Review, preview and export an embed or JSON. | Every published question has a correction and a source. Re-editing invalidates approval. The static editor never requests an API key. |
| 5. Host integration | Render blog body first. Allow published quiz JSON in the existing recall column and preserve string-array questions for older posts. Restore complete admin editing data. | Old posts remain readable. Reading does not invoke AI. No database migration. |
| 6. Distribution | Build an interactive tutorial, editor, integration instructions and downloadable script. Publish only the static output to GitHub Pages. Add a tagged release, clear repository description, topics and direct demo link. | Verify deployed bytes, mobile layout, source navigation, export and a clean second host before announcing. |

## Boundaries and operations

- Treat article and model output as untrusted text. Match a real paragraph after whitespace normalization, never insert publisher HTML, and avoid user-supplied script paths in exports. Answer keys are public, so use this for self-study only.
- A browser can search ordinary rendered paragraphs on its own page. If a renderer changes the wording or isolates the text in an iframe, show the quotation and explain the missing match. Never silently point at an unrelated paragraph.
- Prefer self-hosting for production. An optional remote JSON file requires CORS. A reader's local schedule stays on that browser and origin. No fingerprinting, contact collection, background notifications or automated outreach.
- Keep an explicit allowlist for Pages. Do not include the monolith's local environments, databases, git history, logs or credentials. Roll back by redeploying the last known good static release. Preserve existing quiz data when updating the widget.
- Defer cross-device sync, WordPress packaging, hosted AI billing, a hosted model proxy and LMS grading until actual adopters request them.
