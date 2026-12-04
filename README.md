# orgchart-md

[![CI](https://github.com/isatimur/orgchart-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/orgchart-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/orgchart-md)](https://github.com/isatimur/orgchart-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-0d1b14)](https://isatimur.github.io/orgchart-md/)

Turn a team list into a clear org chart you can print or share.

![An org chart for a fictional 12-person startup in the startup theme](site/shots/startup.jpg)

orgchart-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/orgchart-md/

## What it does

- Reads a team list from YAML, CSV or JSON: name, role, manager, team, location.
- Draws a tidy tree. Wide teams wrap into columns. A horizontal layout is there too.
- Shows team colours, open roles, dotted-line reports, a legend and photos or initials.
- Splits a large org into pages, with "continued on page N" links.
- Checks the list first: reporting loops, missing managers and duplicate names stop the render, with a fix.
- Makes a one-page team directory from the same list.
- Prints on A4, US Letter or A3. Escapes all text. Arabic and Hebrew run right to left.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/orgchart-md
/plugin install orgchart-md@orgchart-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/orgchart-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/orgchart-md render team.yaml --out chart.html
```

## Ask your agent

> Here is our team list. Make an org chart I can print for Friday's all-hands.

The skill will:

1. Ask for anything missing, such as who reports to whom.
2. Write the list as YAML, CSV or JSON.
3. Validate it and fix every problem it finds.
4. Show the chart in several themes, so you can pick one.
5. Render the page and open it for you to print.

The skill never invents people, roles or reporting lines.

## A team file

```yaml
title: Tidepool Labs
people:
  - name: Maya Okonkwo
    role: CEO
  - name: Jonas Weber
    role: CTO
    reports_to: Maya Okonkwo
    team: Engineering
  - role: Senior backend engineer
    reports_to: Jonas Weber
    vacancy: true
```

A CSV works too. Put `# title: My team` lines first, then a header row such as `name,role,reports_to,team,location`.

## Themes

| | |
| --- | --- |
| **corporate**: white cards, a colour band per team, IBM Plex | **startup**: chunky outlines, hard shadows, bright colours |
| **charity**: soft green page, rounded cards, marigold thread | **government**: serif names, square boxes, a double rule |
| **dashboard**: near-black grid, glowing team bars | |

More in [skills/orgchart-md/references/themes.md](skills/orgchart-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/orgchart-md.mjs <command>`.

```text
orgchart-md validate <team.yaml|csv|json>
orgchart-md render   <team file> [--view chart|directory] [--theme <id>] [--paper a4|letter|a3]
                     [--orientation landscape|portrait] [--layout vertical|horizontal] [--out chart.html]
orgchart-md preview  <team file> [--themes a,b,c] [--out previews.html]
orgchart-md pdf      <chart.html> [--out chart.pdf]    # only when Playwright is installed
orgchart-md themes
```

The input format is in [skills/orgchart-md/references/schema.md](skills/orgchart-md/references/schema.md) and [schema/orgchart-md.schema.json](schema/orgchart-md.schema.json). The examples in [examples/](examples/) are fictional.

## Develop

```bash
npm test             # engine, XSS, CLI and repo tests (node --test, no dependencies)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x paper x view prints on the pages it claims (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
