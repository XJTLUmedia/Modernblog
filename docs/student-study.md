# Studying with ModernBlog

[Open the generator](https://xjtlumedia.github.io/Modernblog/#install) · [My quizzes](https://xjtlumedia.github.io/Modernblog/#my-quizzes) · [Extension setup](publishing.md#browser-extension)

## Start with your material

1. Choose **Open file** for a PDF, Markdown, plain text, HTML or an exported draft. You can also paste notes or enter a public article URL. File contents stay on your device. URL imports use the [sources and settings in the import guide](publishing.md#generate-a-quiz-from-a-link).
2. Open **Choose passages**. Select headings, PDF pages or individual paragraphs. Choose **Detailed questions only** to avoid fill-in-the-blanks, including on retries. Select **Generate quiz**. The requested number is an upper limit. A short selection can yield fewer questions or none.
3. Select **Save to My quizzes**, name the quiz and optionally add a subject. Only the questions, their cited paragraphs, headings and quiz details are kept in the library. Reopen the source to work through uncited material.
4. To bring a quiz from the browser extension into the library, choose **Save draft with source passages** in the extension, then **Open file** on the generator. Downloaded drafts carry the questions, answer keys and sources. They exclude scores and review dates.

## Study a scanned PDF

Open a PDF up to 32 MiB, 350 pages and 500,000 extracted characters. The generator reads selectable text first. It recognizes printed English on image-only pages in your browser and marks those pages **OCR**. The offline site also includes recognition. Large scans take longer. **Cancel** stops the import.

If a PDF already contains a damaged text layer, select **Run English OCR on every PDF page** before reopening it. Check names, numbers, columns, tables, formulas and hyphenation against the original. Upright printed pages work best. Handwriting, faded type and complex layouts can require manual transcription.

Passages marked **Needs review** are visible but excluded from automatic questions and choices. Select **Check text** in the reading pane, correct the passage and choose **Use checked text and regenerate**. This updates the open reading and keeps your selection. The PDF and previously saved quizzes stay unchanged. Save the new quiz or draft to keep the result. Full-text drafts retain the review flags.

## Choose how to practice

| Mode | What happens | What counts toward the score |
| --- | --- | --- |
| Practice | Pick an answer for immediate feedback and a source quotation. | Checked choices. **I don’t know** counts as missed. |
| Recall first | Think or write a temporary note before revealing choices. | Only the choice or an explicit pass. The note clears as you advance. |
| Practice exam | Answer an untimed, shuffled set. Use **Exam progress** in the generator to jump between questions. Skip questions, change answers and review the checklist before submitting. | Submission grades the whole set. Blanks count as missed. Leaving discards unfinished answers. |

**I’m unsure** flags a response for practice even if correct. **Star** keeps a question on your personal list until you unstar it. Stars can be saved before answering. In the generator, the reading pane folds during recall, exams and mixed practice. Choose **Show reading** to look early or wait for feedback. The practice exam is for self-study. The article and answer key are available in the browser.

## Decide what to do next

- **Review answers** puts mistakes and uncertain answers first. Compare your latest answer with the correction, explanation and quote. **Find in article** takes you to the source. Where several topics are available, open **Progress by topic** and retry weak questions.
- **Follow-up quiz** covers current misses. An alternate prompt uses the same passage where available. Otherwise, try recalling the answer before revealing the choices. A correct retry clears the miss while preserving the original score.
- **Review schedule** lists due dates. [FSRS](https://github.com/open-spaced-repetition/ts-fsrs) uses Again for misses, Hard for an uncertain correct choice and Good for other correct choices. The main question and its follow-up share one schedule. **Review due** starts with the oldest due item.
- **My quizzes** lets you search titles, filter by subject and practice up to 5, 10, 15 or 25 questions across saved sets. Pick due, missed, unsure, starred, new or all questions. Repeated passages appear once per mixed round. Each response updates its original quiz. A question can belong to several groups.
- **Finish practice early** scores only checked answers. **Continue** covers unseen questions. **First attempts** counts the first known result for each practiced question. Older versions may lack a first choice or result.

## Control your data

Turn off **Keep scores, stars and review dates** before a new import for temporary practice. Opening a saved quiz uses its existing history. History stays in local storage for the current browser profile and site. It includes answer positions, outcomes, flags and review scheduling data. Short change labels protect against applying old scores to edited questions.

Explicitly saved quizzes use IndexedDB through [idb-keyval](https://github.com/jakearchibald/idb-keyval). Anyone with access to that profile may be able to read them. There is no account or automatic cross-device sync. On-page panels share the host page’s environment. Use them only on sites you trust.

To delete both progress and saved material, open the original quiz, choose **Reset progress** on the results or welcome screen and confirm. Then choose **Remove** in **My quizzes**. Remove downloaded drafts separately. Clearing browser data can also erase saved work. Keep a draft for important material.

## Why these choices

| Evidence or precedent | Design decision and limit |
| --- | --- |
| A [classroom meta-analysis](https://pubmed.ncbi.nlm.nih.gov/33683913/) synthesized 222 studies. An [ACM computing education paper](https://doi.org/10.1145/3291279.3339411) describes spaced and interleaved practice. | Keep follow-ups and due review separate. Offer mixed sessions with [es-toolkit](https://github.com/toss/es-toolkit) shuffling. The studies do not establish one ideal session length. |
| [Butler and colleagues](https://pubmed.ncbi.nlm.nih.gov/18605878/) found value in feedback on low-confidence correct responses. [Pro-f-quiz](https://arxiv.org/abs/2305.15996) reports student reflections on formative feedback. | Let students revisit a correct guess and check evidence. Self-reports and results from a particular class cannot establish a grade benefit here. |
| [Research on delaying answer options](https://eric.ed.gov/?id=EJ1401428) examined vocabulary learning. [Student feedback preferences](https://doi.org/10.61669/001c.77262) were studied in quantitative assessments. | Offer recall before choices and two feedback timings. No automatic grading of free text. |
| An [SSRN accounting study](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=4787947) considers practice and organization. [Anki](https://docs.ankiweb.net/filtered-decks.html) and [Quizlet](https://help.quizlet.com/hc/en-us/articles/360048803491-Using-Progress-for-targeted-studying) offer targeted study workflows. | Organize readings by subject and mix selected questions. These sources inform design. Demand from ModernBlog users has not been measured. |
| A [survey of distractor generation](https://arxiv.org/abs/2402.01512) discusses alternative quality. [PDF.js](https://github.com/mozilla/pdf.js) and [Tesseract](https://github.com/robertknight/tesseract-wasm) support local extraction. | Questions use exact wording, explicit comparisons or stated numbers. The generator checks the main question and retry separately. Review the original source before sharing. |
