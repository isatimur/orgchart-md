# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-04

First release.

### Added

- Agent skill `orgchart-md` for Claude Code, Cursor, Codex and other agents. The skill asks for missing people and reporting lines, writes a team file, validates it, shows theme previews and renders the chart.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `pdf` and `themes`.
- Team files in YAML, CSV or JSON: name, role, reports_to, team, location, photo, vacancy and dotted_to.
- A tidy tree layout, vertical or horizontal, with wide teams wrapped into columns.
- Team colour bands, open-role cards, dotted-line reports, a legend, photos and initials avatars.
- Pagination: large orgs split into sub-trees with "continued on page N" links.
- A team directory view.
- Validation of reporting loops, missing managers, duplicate names and more, with a fix in every message.
- Print-ready HTML for A4, US Letter and A3, landscape or portrait.
- Five themes: `corporate`, `startup`, `charity`, `government` and `dashboard`.
- Right-to-left charts for Arabic, Hebrew, Persian and Urdu, with built-in Arabic labels. All user text is escaped.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/orgchart-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/orgchart-md/releases/tag/v0.1.0
