'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  explainError,
  normalizeMessage,
  stripLocationPrefix,
  toPlainText,
  shortTitle,
  messageText,
  codeText,
} = require('../src/explain');

test('TypeScript: cannot find name', () => {
  const exp = explainError({
    message: "src/app.ts(10,5): error TS2304: Cannot find name 'usrName'.",
    languageId: 'typescript',
    code: 'TS2304',
    severity: 0,
  });
  assert.equal(exp.id, 'js.cannot-find-name');
  assert.match(exp.title, /usrName/);
  assert.match(exp.fix, /import/i);
  assert.equal(exp.code, 'TS2304');
  assert.equal(exp.severity, 'error');
  assert.equal(exp.language, 'TypeScript');
});

test('Python: missing module suggests pip install', () => {
  const exp = explainError({
    message: "ModuleNotFoundError: No module named 'requests'",
    languageId: 'python',
  });
  assert.equal(exp.id, 'py.module-not-found');
  assert.match(exp.title, /requests/);
  assert.match(exp.fix, /pip install requests/);
});

test('Python: indentation error mentions indenting the block', () => {
  const exp = explainError({
    message: 'IndentationError: expected an indented block',
    languageId: 'python',
  });
  assert.equal(exp.id, 'py.indent-expected');
  assert.match(exp.fix, /indent/i);
});

test('Rust: type mismatch captures expected and found types', () => {
  const exp = explainError({
    message: 'error[E0308]: mismatched types expected `i32`, found `&str`',
    languageId: 'rust',
  });
  assert.equal(exp.id, 'rust.mismatched-types-detail');
  assert.match(exp.title, /i32/);
  assert.match(exp.title, /&str/);
});

test('C++: undefined reference is explained as a linker problem', () => {
  const exp = explainError({
    message:
      "/usr/bin/ld: main.o: in function 'main': main.cpp:(.text+0x1f): undefined reference to 'greet()'",
    languageId: 'cpp',
  });
  assert.equal(exp.id, 'cpp.undefined-reference');
  assert.match(exp.title, /greet/);
  assert.match(exp.fix, /link/i);
});

test('Java: helpful NullPointerException names the expression', () => {
  const exp = explainError({
    message:
      'Exception in thread "main" java.lang.NullPointerException: Cannot invoke "String.length()" because "name" is null',
    languageId: 'java',
  });
  assert.equal(exp.id, 'java.npe-helpful');
  assert.match(exp.title, /name/);
  assert.match(exp.title, /String\.length\(\)/);
});

test('SQL: missing table', () => {
  const exp = explainError({ message: 'sqlite3.OperationalError: no such table: users' });
  assert.equal(exp.id, 'sql.sqlite-no-table');
  assert.match(exp.title, /users/);
});

test('JSON: parse error points at the position', () => {
  const exp = explainError({
    message: "Unexpected token } in JSON at position 42",
    languageId: 'json',
  });
  assert.equal(exp.id, 'json.unexpected-token');
  assert.match(exp.title, /42/);
});

test('YAML: tabs are explained', () => {
  const exp = explainError({
    message: "found character '\\t' that cannot start any token",
    languageId: 'yaml',
  });
  assert.equal(exp.id, 'yaml.tab');
  assert.match(exp.fix, /spaces/i);
});

test('Git: merge conflict names the file', () => {
  const exp = explainError({ message: 'CONFLICT (content): Merge conflict in src/index.js' });
  assert.equal(exp.id, 'git.merge-conflict');
  assert.match(exp.title, /src\/index\.js/);
});

test('Go: unused variable', () => {
  const exp = explainError({
    message: 'main.go:9:2: declared and not used: result',
    languageId: 'go',
  });
  assert.equal(exp.id, 'go.declared-not-used');
  assert.match(exp.title, /result/);
});

test('unknown errors still get an explanation and keep the original', () => {
  const raw = 'Widget subsystem exploded with frobnicator code 0xDEADBEEF at /home/me/app/out/widget.js';
  const exp = explainError({ message: raw });
  assert.equal(exp.matched, false);
  assert.equal(exp.id, 'generic.fallback');
  assert.equal(exp.confidence, 'low');
  assert.ok(exp.title.length > 0);
  assert.ok(exp.what.length > 0);
  assert.ok(exp.why.length > 0);
  assert.ok(exp.fix.length > 0);
  assert.equal(exp.raw, raw);
  assert.match(exp.cleaned, /widget\.js/);
  assert.doesNotMatch(exp.cleaned, /0xDEADBEEF/);
});

test('ANSI escape codes are removed', () => {
  const exp = explainError({ message: '\u001b[31mKeyError: \'user_id\'\u001b[0m', languageId: 'python' });
  assert.equal(exp.id, 'py.key-error');
  assert.match(exp.title, /user_id/);
  assert.doesNotMatch(exp.title, /\u001b/);
  assert.doesNotMatch(exp.cleaned, /\u001b/);
});

test('location prefixes are stripped for display', () => {
  assert.equal(stripLocationPrefix('src/app.ts(10,5): error TS2304: Cannot find name x'), 'error TS2304: Cannot find name x');
  assert.equal(stripLocationPrefix('main.py:3:1 - error: something'), 'error: something');
  assert.equal(stripLocationPrefix('plain message'), 'plain message');
});

test('multi-line messages are normalized to one line', () => {
  assert.equal(normalizeMessage('first line\r\n\r\n   second\tline  '), 'first line second line');
});

test('captures containing backticks are sanitized', () => {
  const exp = explainError({ message: "Cannot find name 'weird`name'", languageId: 'typescript' });
  assert.equal(exp.id, 'js.cannot-find-name');
  assert.match(exp.title, /weird'name/);
  assert.doesNotMatch(exp.title, /`/);
});

test('language filtering stops JS-specific patterns from claiming Python errors', () => {
  const exp = explainError({ message: "Cannot find name 'x'", languageId: 'python' });
  assert.notEqual(exp.id, 'js.cannot-find-name');
});

test('toPlainText strips markdown formatting', () => {
  assert.equal(toPlainText('Use `foo()` and **bar** [link](https://x)'), 'Use foo() and bar link');
});

test('shortTitle truncates with an ellipsis', () => {
  const short = shortTitle({ title: 'a'.repeat(100) }, 10);
  assert.equal(short.length, 10);
  assert.ok(short.endsWith('…'));
});

test('messageText and codeText accept every diagnostic shape', () => {
  assert.equal(messageText('hello'), 'hello');
  assert.equal(messageText({ value: '# hello' }), '# hello');
  assert.equal(messageText(undefined), '');
  assert.equal(codeText('TS1234'), 'TS1234');
  assert.equal(codeText(42), '42');
  assert.equal(codeText({ value: 'E0308' }), 'E0308');
  assert.equal(codeText(undefined), '');
});

test('explainError never throws on odd input', () => {
  const inputs = [undefined, null, '', 42, { message: null }, { message: '   ' }, { message: '💥'.repeat(5000) }];
  for (const input of inputs) {
    const exp = explainError(input);
    assert.equal(typeof exp.title, 'string');
    assert.equal(typeof exp.fix, 'string');
    assert.equal(typeof exp.severity, 'string');
  }
});
