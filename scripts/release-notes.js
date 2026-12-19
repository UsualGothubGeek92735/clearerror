#!/usr/bin/env node
'use strict';

/**
 * Build detailed release notes from git history.
 *
 *   node scripts/release-notes.js v1.2.3 > RELEASE_NOTES.md
 *
 * Used by the auto-release workflow and by scripts/release.sh.
 */

const { execFileSync } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '..');
const pkg = require(path.join(root, 'package.json'));
const { catalog } = require(path.join(root, 'src', 'catalog.js'));

const version = (process.argv[2] || pkg.version).replace(/^v/, '');
const tag = `v${version}`;
const repoUrl = ((pkg.repository && pkg.repository.url) || 'https://github.com/UsualGothubGeek92735/clearerror').replace(/\.git$/, '');

function git(args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
}

function previousTag() {
  const tags = git(['tag', '-l', 'v*', '--sort=-v:refname'])
    .split('\n')
    .map((t) => t.trim())
    .filter(Boolean)
    .filter((t) => t !== tag);
  return tags[0] || '';
}

const GROUPS = {
  feat: '✨ New features',
  fix: '🐛 Fixes',
  perf: '⚡ Performance',
  docs: '📚 Documentation',
  test: '🧪 Tests',
  refactor: '♻️ Refactoring',
  build: '📦 Build',
  ci: '🤖 CI',
  chore: '🧹 Maintenance',
  style: '💅 Style',
  other: '🔧 Other changes',
};

const ORDER = ['feat', 'fix', 'perf', 'docs', 'test', 'refactor', 'build', 'ci', 'chore', 'style', 'other'];

function main() {
  const prev = previousTag();
  const range = prev ? `${prev}..HEAD` : 'HEAD';
  const log = git(['log', range, '--no-merges', '--pretty=format:%s%x00%h']);

  const groups = new Map(ORDER.map((key) => [key, []]));
  let commitCount = 0;

  for (const line of log.split('\n')) {
    if (!line.trim()) continue;
    const [subject, hash] = line.split('\u0000');
    commitCount += 1;
    if (/^chore(\(release\))?: /i.test(subject)) continue;

    const conventional = /^(\w+)(?:\(([^)]*)\))?!?:\s*(.+)$/.exec(subject);
    let key = 'other';
    let text = subject;
    let scope = '';
    if (conventional && GROUPS[conventional[1]]) {
      key = conventional[1];
      scope = conventional[2] || '';
      text = conventional[3];
    }
    groups.get(key).push(`${scope ? `**${scope}:** ` : ''}${text} (${hash})`);
  }

  const files = prev
    ? git(['diff', '--name-only', `${prev}..HEAD`]).split('\n').filter(Boolean)
    : git(['ls-files']).split('\n').filter(Boolean);

  const lines = [];
  lines.push(`# ClearError ${tag}`);
  lines.push('');
  lines.push(
    prev
      ? `Changes since [${prev}](${repoUrl}/releases/tag/${prev}) — ${commitCount} commit${commitCount === 1 ? '' : 's'}, ${files.length} file${files.length === 1 ? '' : 's'} touched.`
      : `The first release of ClearError: ${commitCount} commit${commitCount === 1 ? '' : 's'}.`
  );
  lines.push('');

  for (const key of ORDER) {
    const items = groups.get(key);
    if (!items.length) continue;
    lines.push(`## ${GROUPS[key]}`);
    lines.push('');
    for (const item of items) lines.push(`- ${item}`);
    lines.push('');
  }

  lines.push('## 📦 Install');
  lines.push('');
  lines.push('Download the `.vsix` below, then either:');
  lines.push('');
  lines.push('```bash');
  lines.push(`code --install-extension clearerror-${version}.vsix`);
  lines.push('```');
  lines.push('');
  lines.push('or open VS Code → Extensions → `…` → **Install from VSIX…**');
  lines.push('');
  lines.push('## 📊 This release');
  lines.push('');
  lines.push(`- ${catalog.length} built-in explanation patterns`);
  lines.push('- Works with every language: explanations are built from any diagnostic VS Code can show');
  lines.push('- Zero runtime dependencies');
  lines.push('');
  lines.push(`**Full changelog:** ${prev ? `${repoUrl}/compare/${prev}...${tag}` : `${repoUrl}/commits/${tag}`}`);
  lines.push('');

  process.stdout.write(lines.join('\n'));
}

main();
