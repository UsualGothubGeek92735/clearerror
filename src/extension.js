'use strict';

const vscode = require('vscode');
const { explainError, shortTitle, messageText, codeText } = require('./explain');
const { IssueStore, ErrorTreeProvider } = require('./tree');

const CONFIG = 'clearerror';
const REPO_URL = 'https://github.com/UsualGothubGeek92735/clearerror';

/** @type {IssueStore | undefined} */
let store;
/** @type {ErrorTreeProvider | undefined} */
let treeProvider;
/** @type {vscode.StatusBarItem | undefined} */
let statusBar;
/** @type {vscode.TextEditorDecorationType | undefined} */
let hintDecoration;
/** @type {NodeJS.Timeout | undefined} */
let refreshTimer;

function activate(context) {
  store = new IssueStore();
  treeProvider = new ErrorTreeProvider(store);

  const treeView = vscode.window.createTreeView('clearerror.errors', {
    treeDataProvider: treeProvider,
    showCollapseAll: true,
  });

  hintDecoration = vscode.window.createTextEditorDecorationType({
    after: {
      margin: '0 0 0 1em',
      color: new vscode.ThemeColor('editorHint.foreground'),
      fontStyle: 'italic',
    },
    rangeBehavior: vscode.DecorationRangeBehavior.ClosedClosed,
  });

  statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  statusBar.command = 'clearerror.focus';

  context.subscriptions.push(
    treeView,
    store,
    treeProvider,
    hintDecoration,
    statusBar,

    vscode.languages.registerHoverProvider('*', { provideHover }),
    vscode.languages.registerCodeActionsProvider(
      '*',
      { provideCodeActions },
      { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }
    ),

    vscode.commands.registerCommand('clearerror.focus', () => vscode.commands.executeCommand('clearerror.errors.focus')),
    vscode.commands.registerCommand('clearerror.refresh', () => refreshAll()),
    vscode.commands.registerCommand('clearerror.explainText', explainTextCommand),
    vscode.commands.registerCommand('clearerror.explainSelection', explainSelectionCommand),
    vscode.commands.registerCommand('clearerror.explainDiagnostic', explainDiagnosticCommand),
    vscode.commands.registerCommand('clearerror.openIssue', openIssue),

    vscode.languages.onDidChangeDiagnostics(() => scheduleRefresh()),
    vscode.window.onDidChangeActiveTextEditor(() => updateHints()),
    vscode.window.onDidChangeVisibleTextEditors(() => updateHints()),
    vscode.window.onDidChangeTextEditorVisibleRanges(() => updateHints()),
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration(CONFIG)) refreshAll();
    })
  );

  refreshAll();
}

function deactivate() {
  if (refreshTimer) {
    clearTimeout(refreshTimer);
    refreshTimer = undefined;
  }
}

function isEnabled() {
  return vscode.workspace.getConfiguration(CONFIG).get('enabled', true);
}

function scheduleRefresh() {
  if (refreshTimer) clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    refreshTimer = undefined;
    refreshAll();
  }, 200);
}

function refreshAll() {
  if (!store || !treeProvider) return;
  if (!isEnabled()) {
    store.clear();
    treeProvider.refresh();
    updateStatusBar();
    clearAllHints();
    return;
  }
  store.refresh();
  treeProvider.refresh();
  updateStatusBar();
  updateHints();
}

// ---------------------------------------------------------------------------
// Status bar
// ---------------------------------------------------------------------------

function updateStatusBar() {
  if (!statusBar) return;
  const config = vscode.workspace.getConfiguration(CONFIG);
  if (!isEnabled() || !config.get('statusBar.enabled', true) || !store || store.total === 0) {
    statusBar.hide();
    return;
  }
  const parts = [];
  if (store.errors) parts.push(`$(error) ${store.errors}`);
  if (store.warnings) parts.push(`$(warning) ${store.warnings}`);
  if (store.others) parts.push(`$(info) ${store.others}`);
  statusBar.text = parts.join('  ') || '$(check)';
  statusBar.tooltip = `${store.total} problem${store.total === 1 ? '' : 's'} explained in plain English. Click to open ClearError.`;
  statusBar.show();
}

// ---------------------------------------------------------------------------
// Inline hints
// ---------------------------------------------------------------------------

function clearAllHints() {
  if (!hintDecoration) return;
  for (const editor of vscode.window.visibleTextEditors) {
    editor.setDecorations(hintDecoration, []);
  }
}

function updateHints() {
  if (!hintDecoration || !store) return;
  const config = vscode.workspace.getConfiguration(CONFIG);
  const enabled = isEnabled() && config.get('inlineHints.enabled', true);
  const maxLength = config.get('inlineHints.maxLength', 60);

  for (const editor of vscode.window.visibleTextEditors) {
    if (!enabled) {
      editor.setDecorations(hintDecoration, []);
      continue;
    }
    const file = store.getFile(editor.document.uri);
    if (!file) {
      editor.setDecorations(hintDecoration, []);
      continue;
    }

    const byLine = new Map();
    for (const issue of file.items) {
      const line = issue.diagnostic.range.start.line;
      if (!byLine.has(line)) byLine.set(line, []);
      byLine.get(line).push(issue);
    }

    const decorations = [];
    for (const [line, issues] of byLine) {
      if (line >= editor.document.lineCount) continue;
      let text = shortTitle(issues[0].explanation, maxLength);
      if (issues.length > 1) text += ` (+${issues.length - 1} more)`;
      decorations.push({
        range: editor.document.lineAt(line).range,
        renderOptions: {
          after: { contentText: `  ← ${text}` },
        },
      });
    }
    editor.setDecorations(hintDecoration, decorations);
  }
}

// ---------------------------------------------------------------------------
// Hover
// ---------------------------------------------------------------------------

function provideHover(document, position) {
  if (!isEnabled() || !store) return undefined;
  if (!vscode.workspace.getConfiguration(CONFIG).get('hover.enabled', true)) return undefined;

  const issues = store.getItemsAt(document.uri, position.line);
  if (!issues.length) return undefined;

  const md = new vscode.MarkdownString();
  md.isTrusted = false;

  for (const issue of issues.slice(0, 5)) {
    const exp = issue.explanation;
    md.appendMarkdown(`**ClearError: ${escapeInline(exp.title)}**\n\n`);
    md.appendMarkdown(`${exp.what}\n\n`);
    md.appendMarkdown(`**Why:** ${exp.why}\n\n`);
    md.appendMarkdown(`**Fix:** ${exp.fix}\n\n`);
    md.appendMarkdown('---\n\n');
  }
  if (issues.length > 5) {
    md.appendMarkdown(`_…and ${issues.length - 5} more problem${issues.length - 5 === 1 ? '' : 's'} on this line._\n\n`);
  }
  md.appendMarkdown(`[Open the ClearError panel](command:clearerror.focus)`);

  return new vscode.Hover(md, issues[0].diagnostic.range);
}

function escapeInline(text) {
  return String(text || '').replace(/([\\`*_{}[\]()#+\-.!|])/g, '\\$1');
}

// ---------------------------------------------------------------------------
// Code actions
// ---------------------------------------------------------------------------

function provideCodeActions(document, _range, context) {
  if (!isEnabled()) return [];
  return (context.diagnostics || []).map((diagnostic) => {
    const explanation = explainError({
      message: messageText(diagnostic.message),
      code: codeText(diagnostic.code),
      source: diagnostic.source,
      languageId: document.languageId,
      severity: diagnostic.severity,
    });
    const action = new vscode.CodeAction(
      `ClearError: Explain “${shortTitle(explanation, 50)}”`,
      vscode.CodeActionKind.QuickFix
    );
    action.command = {
      command: 'clearerror.explainDiagnostic',
      title: 'Explain this problem',
      arguments: [document.uri, diagnostic],
    };
    action.diagnostics = [diagnostic];
    return action;
  });
}

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

async function explainTextCommand() {
  const editor = vscode.window.activeTextEditor;
  const selection = editor && !editor.selection.isEmpty ? editor.document.getText(editor.selection) : '';

  const text = await vscode.window.showInputBox({
    title: 'ClearError: explain an error message',
    prompt: 'Paste an error message, compiler output or exception',
    placeHolder: "e.g. TypeError: Cannot read properties of undefined (reading 'map')",
    value: selection,
    ignoreFocusOut: true,
  });
  if (!text || !text.trim()) return;

  const explanation = explainError({ message: text });
  await showExplanation(explanation, 'Pasted message');
}

async function explainSelectionCommand() {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.selection.isEmpty) {
    vscode.window.showInformationMessage('ClearError: select the error text first.');
    return;
  }
  const text = editor.document.getText(editor.selection);
  if (!text.trim()) return;
  const explanation = explainError({ message: text, languageId: editor.document.languageId });
  const location = `${vscode.workspace.asRelativePath(editor.document.uri)} (selection)`;
  await showExplanation(explanation, location);
}

async function explainDiagnosticCommand(uri, diagnostic) {
  let document;
  if (uri) {
    document = await vscode.workspace.openTextDocument(uri);
  } else {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      vscode.window.showInformationMessage('ClearError: open a file first.');
      return;
    }
    document = editor.document;
    const line = editor.selection.active.line;
    diagnostic = vscode.languages
      .getDiagnostics(document.uri)
      .find((d) => d.range.start.line <= line && d.range.end.line >= line);
    if (!diagnostic) {
      vscode.window.showInformationMessage('ClearError found no problem on this line.');
      return;
    }
  }

  const explanation = explainError({
    message: messageText(diagnostic.message),
    code: codeText(diagnostic.code),
    source: diagnostic.source,
    languageId: document.languageId,
    severity: diagnostic.severity,
  });
  const location = `${vscode.workspace.asRelativePath(document.uri)}:${diagnostic.range.start.line + 1}:${
    diagnostic.range.start.character + 1
  }`;
  await showExplanation(explanation, location);
}

async function openIssue(uri, range) {
  const document = await vscode.workspace.openTextDocument(uri);
  const editor = await vscode.window.showTextDocument(document, { preview: true });
  if (range) {
    editor.selection = new vscode.Selection(range.start, range.start);
    editor.revealRange(range, vscode.TextEditorRevealType.InCenterIfOutsideViewport);
  }
}

// ---------------------------------------------------------------------------
// Explanation document
// ---------------------------------------------------------------------------

function severityLabel(severity) {
  if (severity === 'warning') return 'Warning';
  if (severity === 'info') return 'Info';
  if (severity === 'hint') return 'Hint';
  return 'Error';
}

function renderExplanation(exp, location) {
  const meta = [
    `**${severityLabel(exp.severity)}**`,
    exp.language,
    exp.code ? `\`${exp.code}\`` : '',
    location ? `\`${location}\`` : '',
  ].filter(Boolean);

  const lines = [
    `# ${exp.title}`,
    '',
    `> ${meta.join(' · ')}`,
    '',
    '## What is wrong',
    '',
    exp.what,
    '',
    '## Why it happens',
    '',
    exp.why,
    '',
    '## How to fix it',
    '',
    exp.fix,
    '',
  ];

  if (exp.raw && exp.raw.trim()) {
    lines.push('---', '', '### Original message', '', '```text', exp.raw.trim(), '```', '');
  }

  lines.push(`_Explained by [ClearError](${REPO_URL}). The original message is always shown above, so you can double-check me._`);
  return lines.join('\n');
}

async function showExplanation(explanation, location) {
  const content = renderExplanation(explanation, location);
  const document = await vscode.workspace.openTextDocument({ content, language: 'markdown' });
  await vscode.window.showTextDocument(document, {
    preview: true,
    viewColumn: vscode.ViewColumn.Beside,
  });
}

module.exports = { activate, deactivate };
