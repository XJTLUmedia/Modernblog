# ModernBlog · Read an article beside a quiz

[**Try the free demo**](https://xjtlumedia.github.io/Modernblog/#install) · [Download the extension](https://xjtlumedia.github.io/Modernblog/modernblog-extension.zip) · [Open the editor](https://xjtlumedia.github.io/Modernblog/studio.html) · [Get version 1.2.0](https://github.com/XJTLUmedia/Modernblog/releases/tag/widget-v1.2.0)

ModernBlog turns an article into a short quiz in your browser. Check an answer and choose **Find in article** to highlight the sentence behind it. You can revisit missed questions with spaced review. No signup or API key is required.

[![A graded CSS selector question on the left and the matching paragraph highlighted in the article on the right](docs/side-by-side.png)](https://xjtlumedia.github.io/Modernblog/#install)

## Try it

- **Read a public article.** [Open the generator](https://xjtlumedia.github.io/Modernblog/#install), choose a suggested article or enter a link and select **Generate quiz**. The optional Jina Reader setting shares the public URL with that service. [Import guide](docs/publishing.md#generate-a-quiz-from-a-link)
- **Study a page you have open.** [Install the unpacked extension](docs/publishing.md#browser-extension). Open an article, sign in if needed and click ModernBlog. Supported browsers keep the original on the right. The quiz updates as the page reveals more paragraphs. It can only use readable text.
- **Use it offline.** [Download the static site](https://github.com/XJTLUmedia/Modernblog/releases/download/widget-v1.2.0/modernblog-widget-v1.2.0.zip), extract it and open `index.html` for the bundled lesson or `studio.html` to edit a quiz.

[Site coverage](docs/learning-widget-plan.md#live-site-coverage) records the pages checked across 48 sites. Reddit and Medium showed verification screens in the clean browser. Paid subscriber accounts remain unverified.

## Add a quiz to your site

Put this line in your article layout once. You do not need to write questions or maintain a quiz file.

```html
<script defer src="https://xjtlumedia.github.io/Modernblog/modern-quiz-auto.js"></script>
```

[See the script on an ordinary article](https://xjtlumedia.github.io/Modernblog/automatic-quizzes.html) · [Watch the walkthrough](https://xjtlumedia.github.io/Modernblog/walkthrough.mp4)

| You want to… | Use |
| --- | --- |
| Add a quiz to every post | The script above. It looks for the main article and appends up to three questions. |
| Generate a quiz from a link or file | [Open the generator](https://xjtlumedia.github.io/Modernblog/#install). Choose **Edit this quiz** to review the result. |
| Quiz a page in the current tab | [Install the unpacked Chrome extension](docs/publishing.md#browser-extension), open an article and click the toolbar button. |
| Check questions before publishing | Save a draft from the extension or a script with `data-review`. Open the file in the [editor](https://xjtlumedia.github.io/Modernblog/studio.html), revise it and export the approved embed. |
| Host everything yourself | [Download the automatic script](https://xjtlumedia.github.io/Modernblog/modern-quiz-auto.js) or get the full static site from [Releases](https://github.com/XJTLUmedia/Modernblog/releases/latest). |
| Use a browser bundler | Install the release package below and import `modernblog-quiz/auto` from your browser entry point. |

```sh
npm install https://github.com/XJTLUmedia/Modernblog/releases/download/widget-v1.2.0/modernblog-quiz-1.2.0.tgz
```

## How it works

The generator uses visible paragraphs, emphasized terms, inline code and [YAKE keyword ranking](https://doi.org/10.1016/j.ins.2019.09.013). When a page lacks a clear article container it tries [Mozilla Readability](https://github.com/mozilla/readability) on a detached text copy. It can ask about a definition, a named item or a missing phrase. Correct answers and alternatives come from the page. A question must match one source paragraph.

The automatic bundle is about **49 KiB gzipped**, including the reader and [FSRS](https://github.com/open-spaced-repetition/ts-fsrs) review scheduling. It sends no article text to a model. Readers can check the original passage, revisit missed questions or clear their progress. Schedules are local to the current site and browser.

Automatic questions work best on prose with distinct technical terms. Short pages, ambiguous feeds and code-only material can yield no quiz. Wording and alternatives can be weak. Check important material in the editor. Answer keys ship with the page, so use this for practice.

For reviewed quizzes, the [reader alone](https://xjtlumedia.github.io/Modernblog/modern-quiz.js) is about 23 KiB gzipped. The editor supports manual questions, local drafts and optional AI-assisted drafts.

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
