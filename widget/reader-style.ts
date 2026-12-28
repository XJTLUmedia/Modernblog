import { css } from 'lit'

export const styles = css`
  :host {
    display: block;
    min-width: 0;
    container-type: inline-size;
    --accent: var(--modern-accent, #5734c7);
    --paper: #fff;
    --ink: #201b36;
    --dim: #625d74;
    --edge: #e1dfeb;
    --tint: #f5f2ff;
    --right: #ecfaf3;
    --positive: #17654b;
    --wrong: #fff0eb;
    --negative: #993623;
    font:
      400 16px/1.5 ui-sans-serif,
      system-ui,
      sans-serif;
    color: var(--ink);
    text-align: start;
    letter-spacing: normal;
    text-transform: none;
    overflow-wrap: anywhere;
  }
  @media (prefers-color-scheme: dark) {
    :host(:not([theme='light'])) {
      --paper: #211e30;
      --ink: #fcfaff;
      --dim: #cbc5d9;
      --edge: #534c61;
      --tint: #322948;
      --accent: var(--modern-accent, #c5b6ff);
      --right: #16392e;
      --positive: #9ef6c6;
      --negative: #ffc1ae;
      --wrong: #492827;
      --button-text: #191133;
      color-scheme: dark;
    }
  }
  :host([theme='dark']) {
    --paper: #211e30;
    --ink: #fcfaff;
    --dim: #cbc5d9;
    --edge: #534c61;
    --tint: #322948;
    --accent: var(--modern-accent, #c5b6ff);
    --right: #16392e;
    --positive: #9ef6c6;
    --negative: #ffc1ae;
    --wrong: #492827;
    --button-text: #191133;
    color-scheme: dark;
  }
  :host([theme='light']) {
    color-scheme: light;
  }
  * {
    box-sizing: border-box;
  }
  .box {
    border: 1px solid var(--edge);
    border-radius: 22px;
    padding: clamp(18px, 6cqi, 32px);
    background: var(--paper);
    box-shadow: 0 8px 28px -14px #281f5626;
  }
  header,
  header div,
  .buttons,
  .primary,
  label {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  header,
  .primary {
    justify-content: space-between;
  }
  header div {
    color: var(--accent);
    font-weight: 750;
    line-height: 1.3;
  }
  svg,
  header span,
  input {
    flex: none;
  }
  header span {
    font:
      600 13px/1.4 ui-monospace,
      monospace;
    color: var(--dim);
  }
  .bar {
    display: flex;
    gap: 5px;
    margin: 15px 0 8px;
  }
  i {
    flex: 1;
    background: var(--edge);
    height: 4px;
    border-radius: 5px;
  }
  i.on {
    background: var(--accent);
  }
  .hit { color: var(--positive); }
  .miss { color: var(--negative); }
  i.hit, i.miss { background: currentColor; }
  .score[role='status'] {
    margin: 0;
    font-size: 13px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .tool-line + h2, .topic + h2 { margin-top: 10px; }
  .tool-line, .modes {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    flex-wrap: wrap;
  }
  .tool-line { margin: 0 0 8px; }
  .tool-line .link, .tool-line .star, .uncertain {
    font-size: 14px;
    min-height: 34px;
    padding: 5px 0;
  }
  .tool-line .star { padding: 4px 12px; border-color: var(--edge); background: var(--paper); color: var(--accent); }
  .tool-line .star[aria-pressed='true'] { background: var(--accent); color: var(--button-text, white); }
  .modes {
    margin-top: 14px;
    background: var(--tint);
    padding: 4px;
    border-radius: 12px;
    gap: 3px;
  }
  .modes button {
    flex: 1 1 auto;
    padding: 8px 6px;
    border-radius: 8px;
    font-size: 13px;
    color: var(--dim);
    background: transparent;
  }
  .modes button[aria-pressed='true'] {
    color: var(--accent);
    background: var(--paper);
    box-shadow: 0 1px 4px #15094c1a;
  }
  .topic { font-size: 13px; font-weight: 650; color: var(--dim); }
  .box .uncertain {
    color: var(--ink);
    background: none;
    border: none;
    font-size: 14px;
    font-weight: 550;
    padding: 4px 0;
    gap: 6px;
    min-height: 34px;
    width: fit-content;
  }
  .exam-list { margin-bottom: 18px; }
  .exam-list button { text-align: left; width: 100%; }
  .exam-list li { padding: 0; border: 0; }
  .exam-list span { display: block; }
  .exam-list .change { color: var(--accent); font-size: 14px; margin-top: 5px; }
  .clear { margin-inline-start: 14px; }
  .exam-buttons { margin-bottom: 10px; }
  .exam-buttons button { flex: 1 1 auto; }
  textarea {
    width: 100%;
    resize: vertical;
    font: inherit;
    font-size: 16px;
    padding: 12px;
    background: var(--paper);
    color: var(--ink);
    border-radius: 10px;
    border: 1px solid var(--dim);
  }
  .written { padding: 12px; background: var(--tint); border-radius: 9px; white-space: pre-wrap; }
  textarea + p.small { margin: 0 0 12px; }
  .report { padding-block: 4px; }
  .report ul { padding: 0; margin: 0; list-style: none; }
  .report .small { margin: 4px 0 8px; }
  .report p { margin-block: 6px; }
  .report summary, .schedule summary { padding: 6px 0; }
  .report li { padding-top: 12px; }
  .report .tool-line { margin: 0 0 6px; }
  .report b { font-size: 15px; }
  .report .hit, .report .miss { font-weight: 650; }
  .report .link { font-size: 14px; }
  .targets button { font-size: 14px; padding: 9px 12px; }
  h2 {
    margin: 20px 0;
    font-size: clamp(19px, 5cqi, 24px);
    font-weight: 690;
    line-height: 1.3;
    letter-spacing: -0.035em;
  }
  fieldset {
    display: grid;
    gap: 10px;
    padding: 0;
    border: 0;
    margin: 0 0 12px;
    min-inline-size: 0;
  }
  label {
    cursor: pointer;
    padding: 13px 15px;
    line-height: 1.45;
    min-height: 52px;
    border-radius: 12px;
    font-size: 15px;
    font-weight: 500;
    border: 1px solid var(--edge);
    gap: 12px;
  }
  label span {
    flex: 1;
    min-width: 0;
  }
  input {
    margin: 0;
    width: 17px;
    height: 17px;
    accent-color: var(--accent);
  }
  fieldset:disabled label {
    cursor: default;
  }
  fieldset:not(:disabled) label:hover,
  .active {
    border-color: var(--accent);
    background: var(--tint);
  }
  .right {
    background: var(--right);
    border-color: var(--positive);
    color: var(--positive);
  }
  .wrong {
    background: var(--wrong);
    border-color: var(--negative);
    color: var(--negative);
  }
  button {
    font: inherit;
    color: var(--button-text, #fff);
    font-size: 15px;
    font-weight: 650;
    line-height: 1.4;
    border: 1px solid transparent;
    cursor: pointer;
    padding: 12px 17px;
    background: var(--accent);
    border-radius: 11px;
  }
  .primary {
    width: 100%;
    min-height: 48px;
  }
  button:disabled {
    background: var(--tint);
    color: var(--dim);
    cursor: default;
  }
  button:enabled:hover {
    filter: brightness(0.93);
  }
  .primary span {
    font-size: 21px;
    line-height: 1;
  }
  .outline {
    border-color: var(--edge);
    background: var(--paper);
    color: var(--ink);
  }
  .link {
    background: transparent;
    color: var(--accent);
    padding: 5px 0;
    border-radius: 2px;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .reset {
    margin-top: 14px;
    color: var(--dim);
    font-size: 14px;
  }
  .feedback {
    margin: 0 0 18px;
    font-size: 15px;
  }
  .feedback p {
    margin: 0.4em 0;
  }
  blockquote {
    margin: 12px 0 6px;
    padding: 10px 15px;
    background: var(--tint);
    border-inline-start: 3px solid var(--accent);
  }
  .buttons {
    flex-wrap: wrap;
    margin-top: 18px;
  }
  .result, .schedule-title {
    display: flex;
    gap: 8px 16px;
    align-items: center;
    flex-wrap: wrap;
  }
  .result { margin-bottom: 12px; }
  .grade {
    color: var(--accent);
    font-size: clamp(38px, 13cqi, 56px);
    line-height: 1;
    font-variant-numeric: tabular-nums;
    letter-spacing: -.06em;
  }
  .result small, .summary, .baseline, .recall {
    display: block;
    margin: 3px 0 0;
    letter-spacing: normal;
    font-weight: 500;
    font-size: 15px;
    color: var(--dim);
  }
  .baseline { color: var(--ink); font-weight: 600; }
  .follow { margin-top: 18px; }
  .recall { margin: 0 0 18px; }
  .schedule {
    margin-top: 20px;
    padding: 15px 16px;
    border-radius: 14px;
    background: var(--tint);
  }
  .schedule-title {
    font-weight: 700;
    justify-content: space-between;
  }
  .schedule-title span {
    color: var(--accent);
    font-size: 14px;
  }
  .schedule p.small { margin: 4px 0; }
  .schedule button, details { margin-top: 10px; }
  details { font-size: 14px; }
  summary {
    color: var(--accent);
    font-weight: 650;
    cursor: pointer;
  }
  ol { margin: 0; padding: 0; list-style: none; }
  li { margin: 12px 0; padding-top: 10px; border-top: 1px solid var(--edge); }
  li div { margin-top: 4px; }
  li span, .correction { font-weight: 650; }
  li time { color: var(--dim); }
  .small,
  [role='status'] {
    color: var(--dim);
    font-size: 14px;
    display: block;
    margin: 10px 0 0;
  }
  :focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }
  .back {
    position: fixed;
    z-index: 10000;
    right: 20px;
    bottom: 20px;
    box-shadow: 0 3px 15px #17122333;
  }
  @container (max-width:340px) {
    label {
      font-size: 14px;
      padding: 11px;
      gap: 8px;
    }
    header {
      font-size: 14px;
    }
    .bar {
      gap: 2px;
    }
  }
`
