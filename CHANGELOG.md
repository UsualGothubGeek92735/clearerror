# Changelog

All notable changes to ClearError are documented here. Releases are automated: every push to `main` publishes a new version, and the format follows [Keep a Changelog](https://keepachangelog.com/) with [Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-12-19

### Added

- Plain-English explanations for diagnostics in every language VS Code can report: what's wrong, why it happens, and how to fix it.
- ClearError activity-bar panel grouping explained problems by file, with expandable details (what/why/fix/original message).
- Hover explanations on lines with problems.
- Optional inline hints at the end of affected lines.
- "ClearError: Explain this problem in plain English" quick fix and editor context-menu command.
- "ClearError: Explain an Error Message…" command for pasting any error, stack trace or compiler output.
- Status bar summary of explained errors and warnings.
- A catalog of 190+ built-in patterns spanning TypeScript/JavaScript, Python, Java, C/C++, C#, Rust, Go, Ruby, PHP, SQL, shell, HTML/CSS, JSON/YAML/XML, Git, npm/Node.js and Docker.
- Generic, language-agnostic fallback: unknown messages are cleaned (ANSI codes, stack frames, long paths, hex addresses) and still get an explanation plus targeted advice.
- Settings for enabling/disabling the extension, inline hints, hover, status bar and warnings.
- Automated GitHub releases with packaged VSIX on every push to `main`.
