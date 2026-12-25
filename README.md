# ModernBlog · Turn any article into a quiz

**Add one script to your blog or docs.** ModernBlog detects the article, generates a short quiz in the browser and takes readers back to the paragraph behind each answer. Readers can retry mistakes and return when a question is due. No reader signup, API key or application server is required.

[Try the live quiz](https://xjtlumedia.github.io/Modernblog/) · [Watch 21 seconds](https://xjtlumedia.github.io/Modernblog/walkthrough.mp4) · [See the script on an ordinary article](https://xjtlumedia.github.io/Modernblog/automatic-quizzes.html) · [Download the browser extension](https://xjtlumedia.github.io/Modernblog/modernblog-extension.zip)

## Installation

Put this line in your article layout once. You do not need to write questions or maintain a quiz file.

```html
<script defer src="https://xjtlumedia.github.io/Modernblog/modern-quiz-auto.js"></script>
```

[![An article about HTTP caching with questions generated from its paragraphs](docs/preview.png)](https://xjtlumedia.github.io/Modernblog/)

Choose **Automatic** and **Author reviewed** in the demo to compare the two workflows.

| You want to… | Use |
| --- | --- |
| Add a quiz to every post | The script above. It looks for the main article and appends up to three questions. |
| Try a page you don't own | [Install the unpacked Chrome extension](docs/publishing.md#browser-extension), open an article and click the toolbar button. |
| Check questions before publishing | Save a draft from the extension or a script with `data-review`. Open the file in the [editor](https://xjtlumedia.github.io/Modernblog/studio.html), revise it and export the approved embed. |
| Host everything yourself | [Download the automatic script](https://xjtlumedia.github.io/Modernblog/modern-quiz-auto.js) or get the full static site from [Releases](https://github.com/XJTLUmedia/Modernblog/releases/latest). |
| Use a browser bundler | Install the release package below and import `modernblog-quiz/auto` from your browser entry point. |

```sh
npm install https://github.com/XJTLUmedia/Modernblog/releases/download/widget-v1.1.0/modernblog-quiz-1.1.0.tgz
```

## How it works

The generator uses visible paragraphs, emphasized terms, inline code and [YAKE keyword ranking](https://doi.org/10.1016/j.ins.2019.09.013). When a page lacks a clear article container it tries [Mozilla Readability](https://github.com/mozilla/readability) on a detached text copy. It can ask about a definition, a named item or a missing phrase. Correct answers and alternatives come from the page. A question must match one source paragraph.

The automatic bundle is about **45 KiB gzipped**, including the reader and [FSRS](https://github.com/open-spaced-repetition/ts-fsrs) review scheduling. It sends no article text to a model. Readers can check the original passage, revisit missed questions or clear their progress. Schedules are local to the current site and browser.

Automatic questions work best on prose with distinct technical terms. Short pages, ambiguous feeds and code-only material can yield no quiz. Wording and alternatives can be weak. Check important material in the editor. Answer keys ship with the page, so use this for practice.

For reviewed quizzes, the [reader alone](https://xjtlumedia.github.io/Modernblog/modern-quiz.js) is about 21 KiB gzipped. The editor supports manual questions, local drafts and optional AI-assisted drafts.

[Publishing guide](docs/publishing.md) · [Research and implementation plan](docs/learning-widget-plan.md) · [Live editor with generated questions](https://xjtlumedia.github.io/Modernblog/studio.html?tutorial=auto)

## Build from source

Use Node.js 22 LTS and npm. To build the widget, editor, extension and static site without initializing the blog database, run these commands from the repository root.

```sh
npm ci --ignore-scripts
npm run widget:build
```

Serve `public/learn/` over HTTP. For a local preview use `python -m http.server 8080 --bind 127.0.0.1 --directory public/learn` and open [localhost](http://127.0.0.1:8080/).

Run `npm run widget:pack` to create the installable browser package in `build/`. Its contents are the two self-contained scripts, declarations, package metadata, README and license. No application dependencies or installation hooks are included.

The original [Next.js blog and MCP server](docs/blog-platform.md) remain available. Existing posts keep their reflection prompts or reviewed quizzes. Posts with no saved questions get automatic practice where the article supports it.

## Feedback

[Did the widget work on your site?](https://github.com/XJTLUmedia/Modernblog/issues/new?template=publisher-feedback.yml) Tell us your publishing tool and where you got stuck. A public article link is welcome if you can share it. Leave private article text and credentials out of issues.

[MIT license](LICENSE) · [Third-party notices](https://xjtlumedia.github.io/Modernblog/licenses.txt)
