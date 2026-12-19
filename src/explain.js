'use strict';

const { catalog } = require('./catalog');

const ANSI_ESCAPE = /\x1b\[[0-9;]*[A-Za-z]/g;

const LANGUAGE_NAMES = {
  javascript: 'JavaScript',
  javascriptreact: 'JavaScript',
  typescript: 'TypeScript',
  typescriptreact: 'TypeScript',
  python: 'Python',
  java: 'Java',
  csharp: 'C#',
  cpp: 'C++',
  c: 'C',
  rust: 'Rust',
  go: 'Go',
  ruby: 'Ruby',
  php: 'PHP',
  sql: 'SQL',
  shellscript: 'Shell',
  bash: 'Bash',
  zsh: 'Zsh',
  powershell: 'PowerShell',
  json: 'JSON',
  jsonc: 'JSON',
  yaml: 'YAML',
  xml: 'XML',
  html: 'HTML',
  css: 'CSS',
  scss: 'SCSS',
  less: 'LESS',
  markdown: 'Markdown',
  dockerfile: 'Dockerfile',
  git: 'Git',
  perl: 'Perl',
  lua: 'Lua',
  kotlin: 'Kotlin',
  swift: 'Swift',
  dart: 'Dart',
  scala: 'Scala',
  r: 'R',
  julia: 'Julia',
  haskell: 'Haskell',
  elixir: 'Elixir',
  clojure: 'Clojure',
  zig: 'Zig',
  vue: 'Vue',
  svelte: 'Svelte',
};

const KNOWN_LANGUAGES = new Set(Object.keys(LANGUAGE_NAMES));

function languageName(languageId, source) {
  if (languageId && LANGUAGE_NAMES[languageId]) return LANGUAGE_NAMES[languageId];
  if (source) return source;
  return 'code';
}

function truncate(text, maxLength) {
  const value = String(text == null ? '' : text);
  if (value.length <= maxLength) return value;
  return `${value.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

/** Collapse a possibly multi-line message into one normalized line. */
function normalizeMessage(raw) {
  return String(raw == null ? '' : raw)
    .replace(ANSI_ESCAPE, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Remove leading location prefixes such as `src/app.ts(10,5):` or `main.py:3:1 -`. */
function stripLocationPrefix(text) {
  return String(text || '')
    .replace(/^(?:[A-Za-z]:)?[^\s:()]+\.\w+\(\d+,\d+\):\s*/, '')
    .replace(/^(?:[A-Za-z]:)?[^\s:()]+\.\w+:\d+(?::\d+)?\s*[-:]\s*/, '')
    .replace(/^\[[^\]]{1,24}\]\s*/, '')
    .trim();
}

/** Diagnostic messages are strings, but some tools send `{ value }` objects. */
function messageText(message) {
  if (typeof message === 'string') return message;
  if (message && typeof message.value === 'string') return message.value;
  return message == null ? '' : String(message);
}

/** Diagnostic codes can be strings, numbers, or `{ value }` objects. */
function codeText(code) {
  if (code == null) return '';
  if (typeof code === 'string' || typeof code === 'number') return String(code);
  if (typeof code === 'object' && code.value != null) return String(code.value);
  return '';
}

function extractCode(text, code) {
  const explicit = codeText(code);
  if (explicit) return explicit;
  const match = /\b(TS\d{4}|CS\d{4}|E\d{4}|[A-Z]{2,6}\d{3,5})\b/.exec(String(text || ''));
  return match ? match[1] : '';
}

function normalizeSeverity(severity) {
  if (typeof severity === 'number') {
    return ['error', 'warning', 'info', 'hint'][severity] || 'error';
  }
  const value = String(severity || '').toLowerCase();
  if (value === 'warning' || value === 'warn') return 'warning';
  if (value === 'information' || value === 'info') return 'info';
  if (value === 'hint') return 'hint';
  return 'error';
}

function languageAllows(entryLanguages, languageId) {
  if (!entryLanguages) return true;
  if (!languageId || !KNOWN_LANGUAGES.has(languageId)) return true;
  return entryLanguages.includes(languageId);
}

function findMatch(text, languageId) {
  if (!text) return null;
  for (const entry of catalog) {
    if (!languageAllows(entry.languages, languageId)) continue;
    const match = entry.match.exec(text);
    if (match) return { entry, match };
  }
  return null;
}

function sanitizeCapture(value) {
  return String(value)
    .replace(/`/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
}

/** Fill {1}, {2}… placeholders in a catalog template with regex captures. */
function fill(template, match) {
  if (!template) return '';
  return template.replace(/\{(\w+)\}/g, (whole, key) => {
    let value;
    if (/^\d+$/.test(key)) {
      value = match[Number(key)];
    } else if (match.groups) {
      value = match.groups[key];
    }
    if (value == null || value === '') return '';
    return sanitizeCapture(value);
  });
}

function renderEntry(entry, match) {
  return {
    title: fill(entry.title, match),
    what: fill(entry.plain, match),
    why: fill(entry.why, match),
    fix: fill(entry.fix, match),
  };
}

const STACK_FRAME = /\s+at\s+(?:[\w$]+(?:\.[\w$<>]+)+\s*(?:\([^)]*\))?|[\w$<>]+\s*\([^)]*\))/g;
const LONG_PATH = /(?:[A-Za-z]:)?(?:[\w.@-]+[\\/]){2,}[\w.@-]+\.\w+/g;
const HEX_ADDRESS = /\b0x[0-9a-fA-F]{4,}\b/g;

/** Strip the noisiest parts (stack frames, huge paths, addresses) from a message. */
function cleanMessage(text) {
  let out = String(text || '').replace(ANSI_ESCAPE, '');
  out = out.replace(STACK_FRAME, ' ');
  out = out.replace(LONG_PATH, (p) => p.split(/[\\/]/).pop());
  out = out.replace(HEX_ADDRESS, '0x…');
  out = out.replace(/\s{2,}/g, ' ').replace(/\s+([,.;:])/g, '$1').trim();
  return truncate(out, 400);
}

function fallbackTitle(cleaned, language) {
  if (!cleaned) return `A ${language} problem was reported`;
  const firstSentence = cleaned.split(/(?<=[.!?])\s/)[0] || cleaned;
  let title = firstSentence.replace(/[.:;,\s]+$/, '');
  title = title.replace(/^(?:Uncaught\s+)?(?:Error|Exception):\s*/i, '');
  return truncate(title || `A ${language} problem was reported`, 90);
}

function fallbackExplanation(context) {
  const { cleaned, language, severity } = context;
  let why = 'This message does not match one of ClearError\'s known patterns, so here is what can be read from it. Tool messages often mix the real problem with file paths and internal details.';
  let fix = 'Start with the line the problem points to and the first part of the message: it usually names the file, symbol or type involved. If a file or module is mentioned, check the path exists. If two types are mentioned, compare them at that line.';

  if (/expected/i.test(cleaned) && /(found|got)/i.test(cleaned)) {
    why = 'The tool expected one thing and got another. That mismatch (type, token, or value) is the actual problem.';
    fix = 'Find the "expected … found …" part of the message and make the code at that position produce what is expected, or update the expectation if it is out of date.';
  } else if (/(not found|no such|does not exist|cannot find|undefined reference|unresolved)/i.test(cleaned)) {
    why = 'Something the code refers to cannot be found: a file, module, package, symbol or dependency.';
    fix = 'Check the spelling and the path, make sure the package is installed, and confirm the file or symbol is in the project or on the path the tool searches.';
  } else if (/(type|assignable|convert|mismatch|incompatible)/i.test(cleaned)) {
    why = 'Two things have incompatible types at this point.';
    fix = 'Compare the two types named in the message and convert one of them, or fix the declaration that has the wrong type.';
  }

  return {
    id: 'generic.fallback',
    matched: false,
    confidence: 'low',
    title: fallbackTitle(cleaned, language),
    what: cleaned
      ? `The ${language} tool reported: “${truncate(cleaned, 320)}”`
      : `A ${language} problem was reported without a message.`,
    why,
    fix,
    raw: context.raw,
    cleaned,
    code: context.code,
    languageId: context.languageId,
    language,
    severity,
  };
}

/**
 * Explain one error message.
 *
 * @param {string|{message: string, code?: string, source?: string, languageId?: string, severity?: string|number}} input
 * @returns {{id: string, matched: boolean, confidence: string, title: string, what: string, why: string, fix: string, raw: string, cleaned: string, code: string, languageId: string, language: string, severity: string}}
 */
function explainError(input) {
  const options = typeof input === 'string' ? { message: input } : input || {};
  const raw = String(options.message == null ? '' : options.message);
  const normalized = normalizeMessage(raw);
  const stripped = stripLocationPrefix(normalized);
  const languageId = typeof options.languageId === 'string' ? options.languageId : '';
  const source = typeof options.source === 'string' ? options.source : '';
  const code = extractCode(normalized, options.code);
  const severity = normalizeSeverity(options.severity);
  const language = languageName(languageId, source);

  const hit =
    findMatch(normalized, languageId) ||
    (stripped !== normalized ? findMatch(stripped, languageId) : null);

  if (hit) {
    return {
      id: hit.entry.id,
      matched: true,
      confidence: 'high',
      ...renderEntry(hit.entry, hit.match),
      raw,
      cleaned: stripped || normalized,
      code,
      languageId,
      language,
      severity,
    };
  }

  return fallbackExplanation({
    raw,
    normalized,
    stripped,
    cleaned: cleanMessage(stripped || normalized),
    code,
    languageId,
    language,
    severity,
  });
}

/** Turn a markdown-ish explanation into a single plain-text line. */
function toPlainText(markdown) {
  return String(markdown || '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_~`#>]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** A short version of the verdict, suitable for inline hints. */
function shortTitle(explanation, maxLength = 60) {
  const plain = toPlainText(explanation.title);
  return truncate(plain, maxLength);
}

module.exports = {
  explainError,
  normalizeMessage,
  stripLocationPrefix,
  cleanMessage,
  toPlainText,
  shortTitle,
  truncate,
  languageName,
  messageText,
  codeText,
};
