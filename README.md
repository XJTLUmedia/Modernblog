# ModernBlog · Quizzes for technical articles

**Add a short, source-linked quiz to a blog or documentation page.** Readers can check an answer, jump back to the paragraph that explains it and practice missed questions later. Keep your current publishing setup.

[Try the HTTP caching lesson](https://xjtlumedia.github.io/Modernblog/) · [Edit the lesson](https://xjtlumedia.github.io/Modernblog/studio.html?tutorial=cache) · [Build your own quiz](https://xjtlumedia.github.io/Modernblog/studio.html) · [Download the script](https://xjtlumedia.github.io/Modernblog/modern-quiz.js)

[![The caching tutorial and its three-question ModernBlog quiz](docs/preview.png)](https://xjtlumedia.github.io/Modernblog/)

## Installation

1. Paste your Markdown into the [editor](https://xjtlumedia.github.io/Modernblog/studio.html). Write a question or import a draft from an AI tool.
2. Select the right answer, explain it and choose a supporting quote. The editor checks that the quote occurs in exactly one paragraph. Check the facts yourself before approving.
3. Choose **Copy HTML** and paste the embed after your article. The default snippet loads the reader from GitHub Pages. You can also host the script yourself.

For a self-hosted installation, save [modern-quiz.js](https://xjtlumedia.github.io/Modernblog/modern-quiz.js) and your exported `quiz.json` alongside the article, then insert these lines in the page template.

```html
<script defer src="./modern-quiz.js"></script>
<modern-quiz src="./quiz.json"></modern-quiz>
```

Include the script once per page. Use a unique quiz ID for each article on a site. See [integration notes](docs/publishing.md) for Markdown sites, Astro, React, Next.js, themes, storage and troubleshooting.

**Using a bundler?** Install the browser-only package from the GitHub release, then add `import 'modernblog-quiz'` to your client entry point. This package registers the same element. Omit the separate script tag.

```sh
npm install https://github.com/XJTLUmedia/Modernblog/releases/download/widget-v1.0.1/modernblog-quiz-1.0.1.tgz
```

## What readers get

- Each question has one correct answer and an immediate explanation. **Find in article** highlights the supporting paragraph. The quotation is always available in the feedback.
- Revisit unanswered, missed or due questions. The browser schedules practice with [FSRS](https://github.com/open-spaced-repetition/ts-fsrs). Readers can reset their own history.
- The standalone reader is about **21 KiB gzipped**, including its dependencies and license notices. No reader account, API key, AI inference, analytics script or database is required.

This is a practice tool. Answer keys ship with the page. Progress lives on the current browser and site, with an in-memory fallback when storage is unavailable.

## Authoring from Markdown

The browser editor works locally. The optional AI workflow prepares a prompt for the tool you choose. You decide what content to share. For direct generation or checking an approved quiz in a documentation build, use the [author CLI](docs/publishing.md#author-cli).

## Build from source

Use Node.js 22 LTS and npm. To build just the static site without initializing the blog database, run these commands from the repository root.

```sh
npm ci --ignore-scripts
npm run widget:build
```

Serve `public/learn/` over HTTP. For local preview you can run `python -m http.server 8080 --bind 127.0.0.1 --directory public/learn` and open [localhost](http://127.0.0.1:8080/).

Run `npm run widget:pack` to build the installable tarball in `build/`. Its contents are the reader, type declaration, package metadata, README and license. No application dependencies or installation hooks are included.

The original [Next.js blog and MCP server](docs/blog-platform.md) remain available. Existing posts keep their reflection prompts. New posts can accept the editor's approved quiz JSON.

## Feedback

If you use ModernBlog, [tell us which publishing tool you use](https://github.com/XJTLUmedia/Modernblog/issues/new) and what made embedding difficult. A public article link is welcome if you can share it. Please leave private article text and credentials out of issues.

[Design and research](docs/learning-widget-plan.md) · [MIT license](LICENSE) · [Third-party notices](https://xjtlumedia.github.io/Modernblog/licenses.txt)
