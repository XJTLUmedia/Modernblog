# Publishing with ModernBlog

## Local packages

Extract the widget ZIP before opening `index.html`. The tutorial, both quiz modes and the editor work directly from the extracted files. For a self-hosted installation, download the script beside the embed and copy both to the target site. Locally built pages default to their bundled scripts. Links to GitHub Pages and the tagged release point to the published version, which can differ from your checkout.

## Choose what to quiz

The quiz starts with the whole readable article. The summary shows the number of selected passages and how many the questions cite. A short quiz can cover several parts of a long reading without quoting every paragraph.

1. Open **Choose passages** above the questions. In the editor the same control appears beneath the source text.
2. Choose **Only** beside a heading, combine sections with their checkboxes, or expand a heading and check individual paragraphs. **Clear** starts an empty selection. On longer readings the search field filters headings and text. While searching, **Only** selects the matches in that group. A question number beside a passage marks an existing citation.
3. **Select all** restores the full reading. Where the page has additional prose, **Article only** returns to the detected article and **All page text** includes those extra passages. **Uncited only** selects the passages the current quiz did not cite. It can be used repeatedly to work through the reading.
4. Leave **Questions** on **Auto** or request 1–25. Enable **Detailed questions only** to exclude fill-in-the-blanks on both first attempts and retries. Choose **Generate quiz**. The generator uses the selected passages for questions, choices and explanations. It can also apply a stated rule or rate to a new value. If there is too little material, choose more passages or turn off the filter. In the editor, confirm before replacing existing questions.

The generator and extension keep the controls on your device. The extension follows changes in visible text and tracks custom selections by their wording. If selected passages disappear, reselect them or wait for them to return. A saved draft can only offer the passages it contains. Reopen the original article to select additional text.

## Generate a quiz from a link

Open the [automatic quiz generator](https://xjtlumedia.github.io/Modernblog/#install), enter the public HTTPS address of an article, and choose **Generate quiz**. Read the extracted text beside the questions. Drag the divider or focus it and use the arrow keys. Enter resets the width. Narrow windows stack the two panes. After checking an answer, choose **Find in article** to see the matching passage. **Open original article** takes you to the publisher.

| Source | How ModernBlog reads it |
| --- | --- |
| English MDN articles | The [MDN source repository](https://github.com/mdn/content) on GitHub, with a copy on [jsDelivr](https://www.jsdelivr.com/) if the source host is unavailable. |
| Wikipedia, Wikibooks, Wikisource and Wikivoyage | The relevant language edition’s [article API](https://www.mediawiki.org/wiki/API:Parsing_wikitext). |
| GitHub | A public repository’s root README.md or a linked Markdown or text file through raw GitHub or its [contents API](https://docs.github.com/en/rest/repos/contents). |
| Hugging Face | The public Markdown file in the [official blog repository](https://github.com/huggingface/blog) for a top-level blog post. |
| DEV and WordPress.com | The [Forem API](https://developers.forem.com/api/v1) or the [public post endpoint](https://developer.wordpress.com/docs/api/1.1/get/sites/%24site/posts/slug%3A%24post_slug/). |
| Stack Overflow | The linked answer or, for a question URL, the [highest-voted answer](https://api.stackexchange.com/docs/answers-on-questions). The source link points to that answer. |
| Hacker News | The [official item API](https://github.com/HackerNews/API) for the numeric ID in the link. A link-only post needs the linked article. |
| Bluesky | The public [Bluesky API](https://docs.bsky.app/docs/advanced-guides/api-directory) for the selected post, excluding replies. |
| Mastodon.social | The [public status endpoint](https://docs.joinmastodon.org/methods/statuses/#get) for the selected account and post. Use the original page for posts behind a content warning. |
| Other sites | The browser requests HTML, Markdown or text directly. Some sites limit [cross-origin access](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS) or need JavaScript to display the article. |

URL imports contact the source or its public content provider without sending site cookies or a referrer. Use a public link. Pages with restricted access, redirects, very large documents and temporary service limits can prevent import. Remove unnecessary query parameters to use the public source integrations.

**Optional reader.** Turn on **Use Jina Reader** before generating or use the one-time retry after a browser read failure. This sends the public article URL to [Jina Reader](https://jina.ai/reader/), which retrieves the page. The option starts off. Links with query strings are excluded. Never submit a private link or access token. The browser generates and checks questions locally.

**Already reading a page?** Click the [extension](#browser-extension) on the open article. It works with the visible text, including on many sites that block cross-site imports. Use **Save draft with source passages** there and **Open file** in the generator. You can also open HTML, text or Markdown up to 2 MiB, PDFs up to 32 MiB and 350 pages, or saved drafts up to 8 MiB. The PDF, Markdown and plain text limit is 500,000 characters. Files and pasted text are processed locally.

**Scanned PDFs.** The generator runs [local English OCR](student-study.md#study-a-scanned-pdf) on image-only pages. The extension reads webpages. For PDFs, use **Open file** on the generator. When hosting the full generator, keep `ocr.js`, `pdf.js` and `pdf.worker.js` alongside `index.html`. The embedded reader and extension do not need these files.

**Keep the result.** Use **Save to My quizzes** on the generator to keep questions, cited paragraphs and their headings in this browser. The [student guide](student-study.md) covers subject filters and mixed practice. Reopening the same draft or generating identical questions also restores progress. Change the questions to start a separate imported session. Turn off **Keep scores, stars and review dates** before importing for a temporary session.

**Edit this quiz** transfers the draft to another tab on the same site. **Save draft** saves it to JSON. Both include questions, follow-ups and cited passages by default. Check **Include all selected text** first to retain the other chosen paragraphs and headings for later practice. The draft's `coverage` field records the selection size and one-based cited positions within it. The generator and editor accept draft files up to 8 MiB, including older drafts without coverage information. Protect saved files and respect the source’s permissions before sharing.

## Scores and spaced review

Choose **Practice** for feedback after each question, **Recall first** to try answering before viewing choices, or **Practice exam** to revise and submit a shuffled set together. Only checked or submitted answers count. **I don’t know** and submitted blanks count as missed. Stars can be saved before answering. **I’m unsure** marks the answer for extra practice even when correct.

The running score counts checked answers in the current round. **See results** shows the percentage and number correct. The **First attempts** score keeps the first recorded result for each question you have answered. Correcting a mistake leaves that score unchanged.

Choose **Follow-up quiz** to practice only questions whose latest answer was wrong. A second prompt can ask about another aspect of the same evidence. With no second prompt, try to recall the answer before choosing **Show choices**. A correct answer removes the item from the missed list.

Open **Review schedule** to see each item's last outcome and due date. **Review due** starts with the oldest due items. **Practice all** starts a full round at any time. Each check updates the same FSRS card for the question, including checks in follow-up rounds.

The importer belongs to the generator page. The one-script embed and the extension do not send the article to a reader service.

## Automatic generation

Install once in the page layout for the articles you want to cover.

```html
<script defer src="https://xjtlumedia.github.io/Modernblog/modern-quiz-auto.js"></script>
```

The [publishing article](https://xjtlumedia.github.io/Modernblog/automatic-quizzes.html) uses this automatic installation with draft downloads enabled. The [interactive lesson](https://xjtlumedia.github.io/Modernblog/) uses the same script and an explicit placement.

| Setting | Behavior |
| --- | --- |
| No options | Consider the whole visible article. Adjust the number of questions to the text length and sections, up to 12. Leave the page alone if it already has a quiz or there is insufficient material. |
| `data-source` | CSS selector for a single article body. Use the first match. An invalid or missing selector never falls back to the whole page. |
| `data-count` | Set an initial request of 1–25 questions. Fewer appear if the text cannot support them. |
| `data-quiz-ignore` | Put on a container in the article to exclude it and its descendants. |
| `data-id` | Override the quiz ID. Keep it unique within a site, especially if several articles share one path. The default derives a short label from the site, path and first heading. |
| `data-review` | Add a JSON draft download. Cited paragraphs are included by default. Readers can opt to include all selected passages. Anyone who can access the page can use it. |
| `ephemeral` | Practice without saving progress in the browser. |
| `theme` | Use `light` or `dark`. The reader follows the device by default. |
| `data-manual` | Register the elements without inserting a quiz. Use an explicit placement or a reviewed quiz. |

For a specific placement, include the automatic script and place a `<modern-quiz-auto></modern-quiz-auto>` element where the questions belong. Set its options on the element itself. Set `data-source` to the selector of the article. Set `data-quiet` on a placement to hide an empty state. A placeholder normally shows an explanation and a retry control if generation fails. Keep the article and the widget in the same document. For a single-page app, DOM changes trigger a debounced refresh. Call the element’s `refresh()` method for changes that only affect visibility.

**What it reads.** The detector prefers an article or a main reading region. It filters hidden content and common navigation, comments, forms, footers, sidebars and code blocks. It can use Readability on a detached, text-only copy. Plain pages can supply prose even without an article tag. An explicit publisher selector or a supported discussion post limits the source to that region. Dynamic layouts and unusual markup can defeat these heuristics. ModernBlog reads the current document. It does not crawl linked pages, extract text from images, access other tabs or reach into iframes. Automatic generation is tuned for English prose.

**How it asks.** A local English parser looks for explicit conditions, reasons, actions and definitions. The generator favors different relationships and parts of the reading, filters similar sentences, and pairs alternative answers of the same kind where possible. For supported limits it computes nearby values to check the boundary. Questions need a unique quotation in the original reading. Term completion is a fallback. Review each prompt and its alternatives before publishing.

**Reviewed release.** Save a draft from a private preview with `data-review` or from the extension. Open the JSON file in the [editor](https://xjtlumedia.github.io/Modernblog/studio.html). The saved draft includes supporting paragraphs. Check the original article as well, correct each choice and explanation, approve, then copy the HTML. Remove the automatic placement on that article. The automatic script already registers the reader, so omit the second script if the site layout already loads it.

## Browser extension

The [extension ZIP](https://xjtlumedia.github.io/Modernblog/modernblog-extension.zip) is a development build for Chromium. Unpacked installations do not update automatically. Read the [extension privacy policy](https://xjtlumedia.github.io/Modernblog/extension-privacy.html).

1. Unzip the download to a folder you can keep. The folder should contain `manifest.json`.
2. Open `chrome://extensions` in Chrome. Enable Developer mode, choose **Load unpacked** and select that folder. Managed browsers can restrict this.
3. Open the original article. Sign in or complete the site’s verification if needed. Wait until you can read the article and click **ModernBlog · Quiz this article**. If the page includes a ModernBlog quiz, the extension takes you to it.
4. In a compatible [split view](https://developer.chrome.com/blog/split-view-api-extensions), the quiz opens on the left and the original tab stays on the right. Older browsers, pinned tabs and some groups use a panel on the page. Narrow windows can place the panel below the article. **Hide quiz** and **Show quiz** change the on-page layout.
5. Use **Choose passages** to change the selection or question count. After grading, choose **Find in article** to highlight the source. **Refresh** reads the visible text again. Use **Save draft with source passages** for the editor. **Close quiz** stops observation and leaves the original open.

### Signed-in articles and changing pages

ModernBlog reads the open page as you see it. When a publication reveals new paragraphs in the same document, the quiz refreshes automatically. After a full navigation or a sign-in redirect, click the extension on the article again if necessary. A visible preview can only produce questions about that preview. Posts made of links, short questions, screenshots or video may lack enough text. Page permissions, closed frames and human verification can also prevent reading. Never send a private or subscriber URL to an external reader.

The extension requests [activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab) and [scripting](https://developer.chrome.com/docs/extensions/reference/api/scripting) only. It loads packaged code after a click. A native split uses a local extension page and an isolated script in the selected tab. The on-page panel uses the site’s storage and can be seen by its scripts. Treat downloaded drafts like the original article.

The heading and opening passage identify the article. A change to either can start a new schedule. The split tab and the on-page panel store progress separately. Use **Reset progress** on the results or welcome screen to clear the current schedule. Site data can contain records from previous versions.

## Static HTML and Markdown

Use the editor's HTML in a trusted page template or a custom HTML block that permits scripts and custom elements. If your Markdown renderer removes scripts, include the reader once in your layout, then emit the element from a template or shortcode. GitHub repository Markdown removes interactive scripts. Use a web host such as GitHub Pages for the article.

For **MkDocs**, put `modern-quiz.js` in your documentation directory, add it to `extra_javascript` and put each quiz JSON in the site's assets. Reference the JSON with a URL relative to the generated page, including any project subdirectory. For **Astro**, put both files in `public/` and load the external script with `is:inline` in the layout. Use a raw custom element in an Astro component or permitted HTML block. For **WordPress**, the publishing account and the site must allow custom scripts. Otherwise enqueue the script in the theme and output the element from a trusted block.

For React or Next.js, load the reader in the browser once. Render the custom element with `createElement('modern-quiz', { 'data-quiz': JSON.stringify(quiz) })`. ModernBlog uses this approach in [PostPractice](../src/components/PostPractice.tsx). In the optional blog admin, paste the approved JSON into **Article quiz**. The server checks its quotes against the post Markdown. Text prompts on separate lines preserve the earlier reflection format.

## Reader options

If you install the release tarball, import `modernblog-quiz/auto` for automatic generation or `modernblog-quiz` for reviewed questions from a browser-only entry point. In a server-rendered app, use a dynamic import inside a client lifecycle hook. The package uses browser globals when it registers the element. Keep the custom element and omit the external script when using a bundler.

| Input | Effect |
| --- | --- |
| `src` | HTTP(S) URL for a quiz up to 512 KiB. Requests omit credentials. Cross-origin URLs need a CORS response that permits the page. |
| `data-quiz` | Inline JSON. Use the editor to escape it for HTML. Set exactly one of this and `src`. |
| `theme` | Choose `light` or `dark`. Omit to follow the device preference. |
| `ephemeral` | Boolean attribute. Omit local storage for this instance. Removing the element ends the session. |
| `--modern-accent` | CSS custom property for the accent. Check contrast against the selected theme. |

The editor's hosted snippet uses a script that can change with future releases. Self-host a version from [Releases](https://github.com/XJTLUmedia/Modernblog/releases) to control updates and avoid third-party requests. Under a Content Security Policy, permit your script origin in `script-src` and any quiz JSON origin in `connect-src`. Verify shadow styles with your policy before rollout. The reader needs JavaScript and modern custom element support.

**Passage matching.** The source is visible text, with whitespace collapsed. Use one distinctive section of a paragraph and leave out headings, code blocks, images and HTML markup. The reader searches rendered paragraphs, list items and block quotes in the enclosing article, main region or page. Keep the widget and the article in the same document. If an edit breaks a match or creates multiple matches, feedback still contains the quote and reports the problem. Review quotes again when publishing changes.

**Retention.** Each quiz uses one key named `modernblog:1:<quiz-id>` on the host origin. The reader stores change labels, first and latest outcomes and choice positions, stars, uncertainty, a follow-up flag and FSRS cards. Older records may lack choice positions or a first result. First-attempt scores omit unknown results. Changed questions lose their old schedule. FSRS uses Again for an incorrect or blank answer, Hard for an uncertain correct answer and Good for other correct answers. **Reset progress** clears the current quiz. Private browsing and clearing site data can remove history.

## Author CLI

The CLI uses the same schema and paragraph checks as the editor. It reads a UTF-8 Markdown article and writes to standard output. Use `npm.cmd` in Windows PowerShell if npm's wrapper drops flags. Keep the input and output files separate.

The `auto`, `prompt` and `generate` commands accept `--count` (1–25), `--section` (a Markdown heading, ignoring case) and `--passage` (a passage number starting at 1). Repeat either selection flag to combine passages and sections. The signed-in `/api/ai/recall-questions` endpoint and `ai_recall_questions` tool accept the same choices as `count`, `sections` and `passageNumbers`, with arrays for the latter two. Invalid selections produce an error. Without these options ModernBlog uses the full article and adjusts the question count automatically.

| Command after `npm run --silent widget:author --` | Result |
| --- | --- |
| `auto article.md` | Generate a local draft from the article without a model or network request. |
| `prompt article.md` | Print a prompt containing the article paragraphs. No network request. |
| `generate article.md` | Send those paragraphs to the configured model. Write a draft wrapped in a `draft` field that the reader cannot load directly. |
| `publish article.md reviewed.json --approve` | Validate a reviewed draft or quiz and print publishable JSON. |
| `html article.md reviewed.json --approve` | Print a static embed for a self-hosted reader next to the article. |

Generation uses the OpenAI Node SDK with a Chat Completions endpoint supporting JSON object output. Set `MODERNBLOG_AI_MODEL` and `MODERNBLOG_AI_KEY` in the authoring environment only. The default API base is `https://api.openai.com/v1`. Set `MODERNBLOG_AI_URL` to an approved HTTPS base or local loopback endpoint to change it. The selected provider receives the article paragraphs and the key. Its pricing and retention policies apply. Never bundle these variables into a site. The CLI makes no fallback request. It rejects missing quotes and invalid structures. A matching quote cannot establish that an answer is true.

Review the output in the editor or your normal code review before approving. To update a quiz, import the JSON and the source Markdown. The editor keeps unfinished work in memory. Export before closing the tab.

## Data contract

The [reader schema](../widget/model.ts) is authoritative. The [live lesson data](../widget/site/cache.json) is a published quiz. Keep version 1, an ID and a title of 1–120 characters. Each quiz contains 1–25 questions. Each has a distinct ID, a prompt of up to 500 characters, 2–6 distinct choices up to 320 characters each, a zero-based integer answer index, an explanation of up to 900 characters and a 10–800 character source quote. IDs start with an ASCII letter or digit and permit letters, numbers, underscores and hyphens, up to 80 characters. Extra fields are rejected.

Each question may include one optional `followUp` object with its own `prompt`, `choices`, `answer` and `explanation` under the same limits. It uses the parent question's ID and quote. Its prompt must differ from the main prompt. Use the 1.4 reader or later for drafts containing follow-ups. Older strict readers reject the additional field. The new reader also accepts earlier quizzes.

## Release procedure

Build with the lockfile. Serve the static directory locally, check the tutorial at narrow and wide widths, complete a question, return to its source, then edit and export the lesson. Publish only the files emitted by [the build](../widget/build.mjs) to the Pages branch. Run `npm run widget:pack`. Attach the two scripts, the static site ZIP, the extension ZIP and the browser package to the tagged release. The application environment and databases are independent of this deployment.
