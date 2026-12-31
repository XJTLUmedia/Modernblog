# ModernBlog · Read an article beside a quiz

[**Try the live quiz (no setup)**](https://xjtlumedia.github.io/Modernblog/#sample-lesson) · [Generate a quiz](https://xjtlumedia.github.io/Modernblog/#install) · [Download the extension](https://xjtlumedia.github.io/Modernblog/modernblog-extension.zip) · [Open the editor](https://xjtlumedia.github.io/Modernblog/studio.html) · [Download the offline site](https://github.com/XJTLUmedia/Modernblog/archive/refs/heads/gh-pages.zip)

ModernBlog turns articles, lecture notes and PDFs into quizzes in your browser. Choose **Find in article** after answering to highlight the evidence. No signup or API key is required.

**New in 1.6.0** · [Open a scanned English PDF](https://xjtlumedia.github.io/Modernblog/#install) and check uncertain text alongside the reading. Automatic questions and retries now check the answer choices against the source and skip unclear matches. [How the checks work](docs/learning-widget-plan.md#source-checks-and-scanned-pdfs-in-16)

[![A graded CSS selector question on the left and the matching paragraph highlighted in the article on the right](docs/side-by-side.png)](https://xjtlumedia.github.io/Modernblog/#install)

## Try it

**Start without uploading anything.** [Open the sample HTTP caching quiz](https://xjtlumedia.github.io/Modernblog/#sample-lesson). Answer one question, intentionally try a wrong answer if you want to see the feedback flow, and choose **Find in article**. Then use the follow-up quiz and **Review schedule**. Already convinced? [Use your own notes](https://xjtlumedia.github.io/Modernblog/#install).

- **Study your own material.** Choose **Open file** for a PDF, Markdown, text, HTML or saved draft. [PDF.js](https://github.com/mozilla/pdf.js) reads selectable text. Image-only pages use [Tesseract](https://github.com/robertknight/tesseract-wasm) locally. The file stays on your device.

- **Read a public article.** [Open the generator](https://xjtlumedia.github.io/Modernblog/#install), choose a suggested article or enter a link and select **Generate quiz**. The optional Jina Reader setting shares the public URL with that service. [Import guide](docs/publishing.md#generate-a-quiz-from-a-link)
- **Study a page you have open.** [Install the unpacked extension](docs/publishing.md#browser-extension). Open an article, sign in if needed and click ModernBlog. Supported browsers keep the original on the right. The quiz updates as the page reveals more paragraphs. It can only use readable text.
- **Use it offline.** [Download the current Pages build](https://github.com/XJTLUmedia/Modernblog/archive/refs/heads/gh-pages.zip), extract it and open `index.html` for the bundled lesson or `studio.html` to edit a quiz.

[Site coverage](docs/learning-widget-plan.md#live-site-coverage) records the pages checked across 48 sites. Reddit and Medium showed verification screens in the clean browser. Paid subscriber accounts remain unverified.

## Add a quiz to your site

Put this line in your article layout once. You do not need to write questions or maintain a quiz file.

```html
<script defer src="https://xjtlumedia.github.io/Modernblog/modern-quiz-auto.js"></script>
```

[See the script on an ordinary article](https://xjtlumedia.github.io/Modernblog/automatic-quizzes.html) · [Watch the walkthrough](https://xjtlumedia.github.io/Modernblog/walkthrough.mp4)

| You want to… | Use |
| --- | --- |
| Add a quiz to every post | The script finds the main article, adjusts the quiz length to the reading and lets readers change it. |
| Generate a quiz from a link or file | [Open the generator](https://xjtlumedia.github.io/Modernblog/#install). Choose **Edit this quiz** to review the result. |
| Quiz a page in the current tab | [Install the unpacked Chrome extension](docs/publishing.md#browser-extension), open an article and click the toolbar button. |
| Check questions before publishing | Save a draft from the extension or a script with `data-review`. Open the file in the [editor](https://xjtlumedia.github.io/Modernblog/studio.html), revise it and export the approved embed. |
| Host everything yourself | [Download the automatic script](https://xjtlumedia.github.io/Modernblog/modern-quiz-auto.js) or [the full static site](https://github.com/XJTLUmedia/Modernblog/archive/refs/heads/gh-pages.zip). |
| Use a browser bundler | [Build the package](#build-from-source) with `npm run widget:pack`, install the generated tarball in your app and import `modernblog-quiz/auto` from your browser entry point. |

## Practice and review

[Save quizzes by subject](https://xjtlumedia.github.io/Modernblog/#my-quizzes), mix questions across readings, try **Recall first** or take an untimed **Practice exam**. Review mistakes, uncertain answers and starred questions. [Student guide and research](docs/student-study.md)

Open **Choose passages** to focus on a section. Select **Detailed questions only** to skip fill-in-the-blanks or **Uncited only** for material the current quiz missed. Generate the quiz again to apply your selection.

Check your score and open **Review answers** for corrections. **Follow-up quiz** revisits missed questions with a different prompt when available. First attempts stay separate from retries. **Review schedule** shows when to practice each question again.

Scores, stars and review dates stay in this browser. Reopen the same article, saved quiz or draft to resume. For temporary imports, uncheck **Keep scores, stars and review dates** before importing. **Reset progress** clears that quiz’s history. **Remove** in the library deletes the saved questions and excerpts separately.

## How it works

The generator uses [Compromise](https://github.com/spencermountain/compromise) to identify English subjects, verbs and noun phrases. It looks for explicit relationships, pairs comparable choices from the selection, and can ask readers to apply a numerical limit to nearby values. [Wink](https://github.com/winkjs/wink-distance) helps filter similar sentences. [YAKE](https://doi.org/10.1016/j.ins.2019.09.013), emphasized terms and inline code supply additional candidates. On unmarked publisher pages it can use [Mozilla Readability](https://github.com/mozilla/readability) on a detached text copy. Each question and its follow-up share one quotation from a unique paragraph.

The automatic bundle is about **199 KiB gzipped**, including the language parser, reader and [FSRS](https://github.com/open-spaced-repetition/ts-fsrs) review scheduling. The generator loads PDF.js when you open a PDF. English OCR loads only when needed. The offline ZIP includes the engine and language data.

For wording questions, only the keyed choice may occur in the cited sentence. A fill-in-the-blank must have exactly one offered completion in the full reading. Explicit comparisons and calculations use the stated relationship or numbers. The generator can return fewer questions when the evidence is insufficient. Check source accuracy and OCR before sharing. Answer keys ship with the page, so use this for practice.

For reviewed quizzes, the [reader alone](https://xjtlumedia.github.io/Modernblog/modern-quiz.js) is about 31 KiB gzipped. The editor supports manual questions, follow-ups, local drafts and optional AI-assisted drafts.

[Publishing guide](docs/publishing.md) · [Research and implementation plan](docs/learning-widget-plan.md) · [Live editor with generated questions](https://xjtlumedia.github.io/Modernblog/studio.html?tutorial=auto)

## Build from source

Use Node.js 22.17 or newer in the Node 22 line and npm. To build the widget, editor, extension and static site without initializing the blog database, run these commands from the repository root.

```sh
npm ci --ignore-scripts
npm run widget:build
```

Open `public/learn/index.html` directly or serve `public/learn/` over HTTP. For a local preview use `python -m http.server 8080 --bind 127.0.0.1 --directory public/learn` and open [localhost](http://127.0.0.1:8080/).

Run `npm run widget:pack` to build the static ZIP, the unpacked extension folder and the installable browser package in `build/`. The extension ZIP is in `public/learn/`. The npm package includes two browser scripts, declarations, package metadata, a README and a license. No application dependencies or installation hooks are included.

The original [Next.js blog and MCP server](docs/blog-platform.md) remain available. Existing posts keep their reflection prompts or reviewed quizzes. Posts with no saved questions get automatic practice where the article supports it.

## Feedback

[Did the widget work on your site?](https://github.com/XJTLUmedia/Modernblog/issues/new?template=publisher-feedback.yml) Tell us your publishing tool and where you got stuck. A public article link is welcome if you can share it. Leave private article text and credentials out of issues.

[MIT license](LICENSE) · [Third-party notices](https://xjtlumedia.github.io/Modernblog/licenses.txt)

<p align="center">
  <a href="https://tools.launchllama.co/products/modernblog" target="_blank" rel="noopener noreferrer"><img src="https://tools.launchllama.co/featured-badge.png?v=2" alt="Launch Llama Tools" width="200" height="52" /></a>
  <a href="https://launchmcp.co/mcp/servers/xjtlumedia/modernblog?utm_source=badge&amp;utm_medium=referral" target="_blank" rel="nofollow noopener noreferrer"><img src="https://launchmcp.co/featured-badge.png?v=1" alt="Featured on Launch MCP" width="200" height="52" /></a>
</p>
