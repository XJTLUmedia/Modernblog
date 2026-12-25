# Publishing with ModernBlog

## Automatic generation

Install once in the page layout for the articles you want to cover.

```html
<script defer src="https://xjtlumedia.github.io/Modernblog/modern-quiz-auto.js"></script>
```

The [publishing article](https://xjtlumedia.github.io/Modernblog/automatic-quizzes.html) uses this automatic installation with draft downloads enabled. The [interactive lesson](https://xjtlumedia.github.io/Modernblog/) uses the same script and an explicit placement.

| Setting | Behavior |
| --- | --- |
| No options | Use the main visible article. Add up to three questions. Leave the page alone if it already has a quiz or there is insufficient material. |
| `data-source` | CSS selector for a single article body. Use the first match. An invalid or missing selector never falls back to the whole page. |
| `data-count` | Request 1–5 questions. Fewer appear if the text cannot support them. |
| `data-quiz-ignore` | Put on a container in the article to exclude it and its descendants. |
| `data-id` | Override the quiz ID. Keep it unique within a site, especially if several articles share one path. The default derives a short label from the site, path and first heading. |
| `data-review` | Add a button to save a JSON draft including the paragraphs used as evidence. Anyone who can access the page can use it. |
| `ephemeral` | Practice without saving progress in the browser. |
| `theme` | Use `light` or `dark`. The reader follows the device by default. |
| `data-manual` | Register the elements without inserting a quiz. Use an explicit placement or a reviewed quiz. |

For a specific placement, include the automatic script and place a `<modern-quiz-auto></modern-quiz-auto>` element where the questions belong. Set its options on the element itself. Set `data-source` to the selector of the article. Set `data-quiet` on a placement to hide an empty state. A placeholder normally shows an explanation and a retry control if generation fails. Keep the article and the widget in the same document. For a single-page app, DOM changes trigger a debounced refresh. Call the element’s `refresh()` method for changes that only affect visibility.

**What it reads.** The detector prefers an article or a main reading region. It filters hidden content and common navigation, comments, forms, footers, sidebars and code blocks. It can use Readability on a detached, text-only copy. Dynamic layouts and unusual markup can defeat these heuristics. It samples long articles and caps work. It does not read other tabs, follow links, extract text from images or reach into iframes. Automatic generation is tuned for English prose.

**How it asks.** The browser identifies key terms and looks for definitions, named items and short passages that can lose a term without losing their meaning. Alternatives come from other terms on that page. Questions need a unique supporting sentence. No model or remote quiz-generation endpoint is involved. Wording and alternatives can be weak. For high-accuracy teaching material, review each question before publishing.

**Reviewed release.** Save a draft from a private preview with `data-review` or from the extension. Open the JSON file in the [editor](https://xjtlumedia.github.io/Modernblog/studio.html). The saved draft includes supporting paragraphs. Check the original article as well, correct each choice and explanation, approve, then copy the HTML. Remove the automatic placement on that article. The automatic script already registers the reader, so omit the second script if the site layout already loads it.

## Browser extension

The [extension ZIP](https://xjtlumedia.github.io/Modernblog/modernblog-extension.zip) is an unpacked development release for Chromium. It has no store listing or automatic updates.

1. Unzip the download to a folder you can keep. The folder should contain `manifest.json`.
2. Open `chrome://extensions` in Chrome. Enable Developer mode, choose **Load unpacked** and select that folder. Managed browsers can restrict this.
3. Open an ordinary HTTP or HTTPS article, click **ModernBlog · Quiz this article** in the extensions menu and scroll to the quiz if needed. Click again to focus the existing quiz.
4. Use **Save draft with source passages** to review the article’s questions in the editor, or **Close quiz** to remove the injected panel. On a site with a pre-existing ModernBlog quiz, the extension jumps to that quiz instead.

The extension requests [activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab) and [scripting](https://developer.chrome.com/docs/extensions/reference/api/scripting) only. It runs packaged code in the active page after a click. It cannot run on protected browser pages. The page can see the quiz and its local storage. Browser policies can prevent injection. Draft downloads contain excerpts, so treat them like the original article. Share only material you are allowed to share.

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

**Retention.** Each quiz uses one key named `modernblog:1:<quiz-id>` on the host origin. Version 1.1 stores short change labels, the last result and FSRS cards. Older records can contain question text until a new answer is saved or the history is cleared. It stores no user identity or free-text answers. Changed questions lose their old schedule. FSRS uses Again for an incorrect answer and Good for a correct one. The next review appears on the results screen and when returning to the article. There are no notification permissions or cross-device sync. Private browsing and clearing site data can remove history.

## Author CLI

The CLI uses the same schema and paragraph checks as the editor. It reads a UTF-8 Markdown article and writes to standard output. Use `npm.cmd` in Windows PowerShell if npm's wrapper drops flags. Keep the input and output files separate.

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

## Release procedure

Build with the lockfile. Serve the static directory locally, check the tutorial at narrow and wide widths, complete a question, return to its source, then edit and export the lesson. Publish only the files emitted by [the build](../widget/build.mjs) to the Pages branch. Run `npm run widget:pack`. Attach the two scripts, the static site ZIP, the extension ZIP and the browser package to the tagged release. The application environment and databases are independent of this deployment.
