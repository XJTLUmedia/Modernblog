# ModernBlog · Read an article beside a quiz

[**Generate a quiz**](https://xjtlumedia.github.io/Modernblog/#install) · [Download the extension](https://xjtlumedia.github.io/Modernblog/modernblog-extension.zip) · [Open the editor](https://xjtlumedia.github.io/Modernblog/studio.html) · [Download the offline site](https://github.com/XJTLUmedia/Modernblog/archive/refs/heads/gh-pages.zip)

ModernBlog turns an article into a short quiz in your browser. Check an answer and choose **Find in article** to highlight the sentence behind it. You can revisit missed questions with spaced review. No signup or API key is required.

**New in 1.3.0** · The first quiz considers the whole readable article. Open **Choose passages** to search by heading or text, check individual paragraphs, or use **Only** beside a section. Choose **Uncited only** to practice material the current quiz missed.

[![A graded CSS selector question on the left and the matching paragraph highlighted in the article on the right](docs/side-by-side.png)](https://xjtlumedia.github.io/Modernblog/#install)

## Try it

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

## How it works

The generator uses visible paragraphs, emphasized terms, inline code, [Compromise](https://github.com/spencermountain/compromise) for English noun phrases and [YAKE keyword ranking](https://doi.org/10.1016/j.ins.2019.09.013). On unmarked publisher pages it can use [Mozilla Readability](https://github.com/mozilla/readability) on a detached text copy. Questions spread across headings or consecutive parts of the reading. Correct answers, alternatives and explanations use the chosen passages. A question must match one source paragraph.

The automatic bundle is about **183 KiB gzipped**, including the language parser, reader and [FSRS](https://github.com/open-spaced-repetition/ts-fsrs) review scheduling. Text processing stays on the device. Readers can check the original passage, revisit missed questions or clear their progress. Schedules are local to the current site and browser.

Automatic questions work best on prose with distinct technical terms. Short pages, ambiguous feeds and code-only material can yield no quiz. Wording and alternatives can be weak. Check important material in the editor. Answer keys ship with the page, so use this for practice.

For reviewed quizzes, the [reader alone](https://xjtlumedia.github.io/Modernblog/modern-quiz.js) is about 25 KiB gzipped. The editor supports manual questions, local drafts and optional AI-assisted drafts.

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
