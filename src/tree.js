'use strict';

const path = require('path');
const vscode = require('vscode');
const { explainError, toPlainText, truncate, messageText, codeText } = require('./explain');

const MAX_ISSUES_PER_FILE = 200;
const MAX_CACHE_ENTRIES = 4000;

const SEVERITY_RANK = { error: 0, warning: 1, info: 2, hint: 3 };

function severityName(severity) {
  return ['error', 'warning', 'info', 'hint'][severity] || 'error';
}

function isWorkspaceUri(uri) {
  return uri && (uri.scheme === 'file' || uri.scheme === 'untitled');
}

function languageIdFor(uri) {
  const key = uri.toString();
  const document = vscode.workspace.textDocuments.find((doc) => doc.uri.toString() === key);
  return document ? document.languageId : '';
}

function severityIcon(severity) {
  switch (severity) {
    case 'error':
      return new vscode.ThemeIcon('error', new vscode.ThemeColor('errorForeground'));
    case 'warning':
      return new vscode.ThemeIcon('warning', new vscode.ThemeColor('editorWarning.foreground'));
    case 'info':
      return new vscode.ThemeIcon('info', new vscode.ThemeColor('editorInfo.foreground'));
    default:
      return new vscode.ThemeIcon('lightbulb');
  }
}

function tooltipForIssue(issue) {
  const { explanation, diagnostic } = issue;
  const md = new vscode.MarkdownString();
  md.appendMarkdown(`**${escapeInline(explanation.title)}**\n\n`);
  md.appendMarkdown(`${explanation.what}\n\n`);
  md.appendMarkdown(`**Why:** ${explanation.why}\n\n`);
  md.appendMarkdown(`**Fix:** ${explanation.fix}\n\n`);
  md.appendMarkdown('---\n');
  md.appendMarkdown(`_Original: ${escapeInline(truncate(toPlainText(messageText(diagnostic.message)), 200))}_`);
  return md;
}

function escapeInline(text) {
  return String(text || '').replace(/([\\`*_{}[\]()#+\-.!|])/g, '\\$1');
}

/**
 * Collects every diagnostic visible in the workspace, explains it once, and
 * keeps the result indexed by file and line.
 */
class IssueStore {
  constructor() {
    this._onDidChange = new vscode.EventEmitter();
    this.onDidChange = this._onDidChange.event;
    this.files = [];
    this.byUri = new Map();
    this.total = 0;
    this.errors = 0;
    this.warnings = 0;
    this.others = 0;
    this.cache = new Map();
  }

  dispose() {
    this._onDidChange.dispose();
  }

  clear() {
    this.files = [];
    this.byUri.clear();
    this.total = 0;
    this.errors = 0;
    this.warnings = 0;
    this.others = 0;
    this._onDidChange.fire();
  }

  refresh() {
    const config = vscode.workspace.getConfiguration('clearerror');
    const showWarnings = config.get('showWarnings', true);
    const files = [];
    let errors = 0;
    let warnings = 0;
    let others = 0;

    for (const [uri, diagnostics] of vscode.languages.getDiagnostics()) {
      if (!isWorkspaceUri(uri)) continue;
      const languageId = languageIdFor(uri);
      const items = [];

      for (const diagnostic of diagnostics) {
        if (items.length >= MAX_ISSUES_PER_FILE) break;
        const severity = severityName(diagnostic.severity);
        if (severity === 'hint') continue;
        if (!showWarnings && severity !== 'error') continue;

        const message = messageText(diagnostic.message);
        const code = codeText(diagnostic.code);
        const explanation = this._explainCached(message, code, diagnostic.source, languageId, severity);
        items.push({ uri, diagnostic, explanation, severity });
      }

      if (!items.length) continue;

      items.sort(
        (a, b) =>
          SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
          a.diagnostic.range.start.line - b.diagnostic.range.start.line ||
          a.diagnostic.range.start.character - b.diagnostic.range.start.character
      );

      for (const item of items) {
        if (item.severity === 'error') errors += 1;
        else if (item.severity === 'warning') warnings += 1;
        else others += 1;
      }

      const file = { uri, items };
      files.push(file);
    }

    files.sort((a, b) => {
      const byName = path.basename(a.uri.fsPath).localeCompare(path.basename(b.uri.fsPath));
      return byName !== 0 ? byName : a.uri.fsPath.localeCompare(b.uri.fsPath);
    });

    this.files = files;
    this.byUri.clear();
    for (const file of files) this.byUri.set(file.uri.toString(), file);
    this.total = errors + warnings + others;
    this.errors = errors;
    this.warnings = warnings;
    this.others = others;
    this._onDidChange.fire();
  }

  _explainCached(message, code, source, languageId, severity) {
    const key = `${languageId}\u0000${code}\u0000${source}\u0000${severity}\u0000${message}`;
    const hit = this.cache.get(key);
    if (hit) return hit;
    if (this.cache.size >= MAX_CACHE_ENTRIES) this.cache.clear();
    const explanation = explainError({ message, code, source, languageId, severity });
    this.cache.set(key, explanation);
    return explanation;
  }

  getFile(uri) {
    return this.byUri.get(uri.toString());
  }

  getItemsAt(uri, line) {
    const file = this.getFile(uri);
    if (!file) return [];
    return file.items.filter(
      (item) => line >= item.diagnostic.range.start.line && line <= item.diagnostic.range.end.line
    );
  }
}

class ErrorTreeProvider {
  constructor(store) {
    this.store = store;
    this._onDidChangeTreeData = new vscode.EventEmitter();
    this.onDidChangeTreeData = this._onDidChangeTreeData.event;
  }

  dispose() {
    this._onDidChangeTreeData.dispose();
  }

  refresh() {
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element) {
    return element;
  }

  getChildren(element) {
    if (!element) return this.store.files.map((file) => this._fileNode(file));
    if (element.nodeType === 'file') return element.file.items.map((issue) => this._issueNode(issue));
    if (element.nodeType === 'issue') return this._detailNodes(element.issue);
    return [];
  }

  _fileNode(file) {
    const item = new vscode.TreeItem(path.basename(file.uri.fsPath), vscode.TreeItemCollapsibleState.Expanded);
    item.id = `file:${file.uri.toString()}`;
    item.description = `${file.items.length} problem${file.items.length === 1 ? '' : 's'}`;
    item.resourceUri = file.uri;
    item.tooltip = file.uri.fsPath;
    item.contextValue = 'clearerror.file';
    item.nodeType = 'file';
    item.file = file;
    return item;
  }

  _issueNode(issue) {
    const { explanation, diagnostic, uri } = issue;
    const line = diagnostic.range.start.line;
    const item = new vscode.TreeItem(explanation.title, vscode.TreeItemCollapsibleState.Collapsed);
    item.id = `issue:${uri.toString()}:${line}:${diagnostic.range.start.character}:${explanation.id}`;
    item.description = `Ln ${line + 1}${explanation.code ? ` · ${explanation.code}` : ''}`;
    item.iconPath = severityIcon(issue.severity);
    item.tooltip = tooltipForIssue(issue);
    item.contextValue = 'clearerror.issue';
    item.command = {
      command: 'clearerror.openIssue',
      title: 'Go to problem',
      arguments: [uri, diagnostic.range],
    };
    item.nodeType = 'issue';
    item.issue = issue;
    return item;
  }

  _detailNodes(issue) {
    const { explanation } = issue;
    const details = [
      { key: 'what', label: "What's wrong", icon: 'info', text: explanation.what },
      { key: 'why', label: 'Why it happens', icon: 'question', text: explanation.why },
      { key: 'fix', label: 'How to fix it', icon: 'lightbulb', text: explanation.fix },
      {
        key: 'raw',
        label: 'Original message',
        icon: 'output',
        text: explanation.raw || '(empty)',
      },
    ];
    return details.map((detail) => {
      const item = new vscode.TreeItem(detail.label, vscode.TreeItemCollapsibleState.None);
      item.description = truncate(toPlainText(detail.text), 90);
      item.tooltip = new vscode.MarkdownString(detail.text);
      item.iconPath = new vscode.ThemeIcon(detail.icon);
      item.contextValue = 'clearerror.detail';
      item.nodeType = 'detail';
      item.id = `detail:${issue.uri.toString()}:${issue.diagnostic.range.start.line}:${detail.key}`;
      return item;
    });
  }
}

module.exports = { IssueStore, ErrorTreeProvider, severityName };
