---
name: orgchart-md
description: Turn a team list into a clear org chart the user can print or share, as one HTML file (A4, US Letter or A3) with team colours, open roles, dotted lines, a legend, page links for big orgs and a team directory. Use when the user wants an org chart, a reporting structure, a team chart, a who-reports-to-whom diagram or a staff directory from a list, a spreadsheet or a description of a team.
license: MIT
metadata:
  author: isatimur
  version: "0.1.0"
  homepage: https://isatimur.github.io/orgchart-md/
  repository: https://github.com/isatimur/orgchart-md
---

# orgchart-md

Turn the user's team list into an org chart. The output is one HTML file. The user opens it and prints it, or saves it as PDF.

## Run the engine

The engine is one zero-dependency Node script in this skill's folder. It needs Node 20 or newer.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/orgchart-md.mjs" help
```

If `${CLAUDE_SKILL_DIR}` is empty in your agent, use the folder that holds this SKILL.md: `node "<skill-folder>/scripts/orgchart-md.mjs" help`. Keep the quotes; the command works in bash and zsh. In a clone of the repository, `node cli/orgchart-md.mjs` runs the same engine.

Below, `ENGINE` stands for the full path to `scripts/orgchart-md.mjs`.

## Rules

- **Never invent people, roles, locations or reporting lines.** Use only what the user gives. Ask for what is missing.
- **Keep the user's words.** Fix spelling. Do not add titles or claims.
- **Keep the user's files.** Do not overwrite or delete their spreadsheet or notes.
- Write the labels in the user's language. Set `lang` so Arabic, Hebrew, Persian and Urdu run right to left.

## Workflow

### 1. Collect the people

Get, for each person: name, role, and who they report to. Team, location and photo are optional. Ask in one message for what is missing. Ask which roles are open (a `vacancy`) and who has a dotted-line manager.

If the user has a spreadsheet, export it as CSV. The columns `name, role, reports_to, team, location` map straight over. Use the file as it is.

If the user says "no questions", take the defaults: theme `corporate`, paper `a4`, landscape, vertical layout. Say which defaults you took.

### 2. Write the team file

Write `team.yaml` (or `.csv` or `.json`) next to the user's files. Every field is in [references/schema.md](references/schema.md).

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

### 3. Validate

```bash
node "ENGINE" validate team.yaml
```

Fix every error and run it again. Typical errors: a manager's name that is not in the list, a duplicate name, a reporting loop. Read the warnings too: long names may be cut, and several top people sit side by side.

### 4. Show the themes

Skip this step when the user named a theme. Otherwise render three themes side by side and ask the user to pick one. The themes are in [references/themes.md](references/themes.md).

```bash
node "ENGINE" preview team.yaml --themes corporate,startup,charity --out team-previews.html
```

Open the file: `open` on macOS, `xdg-open` on Linux, `start` on Windows.

### 5. Render and open

```bash
node "ENGINE" render team.yaml --theme corporate --paper a4 --out chart.html
node "ENGINE" render team.yaml --view directory --out directory.html
```

The chart is landscape. The directory is portrait. Large teams continue on more pages, with "continued on page N" links. Use `--layout horizontal` to grow the tree left to right.

Open the file. To print: margins "None", "Background graphics" on, scale 100%.

`node "ENGINE" pdf chart.html --out chart.pdf` writes a PDF when Playwright is installed. If it is not, the command says so; tell the user to print from the browser instead.

## Report back

Tell the user the output path, the theme, the paper, the page count and any warnings. Keep it short.

## Troubleshooting

- **Text looks small.** The chart is big, so the scale shrank. Split the org into two files, or use `--paper a3`.
- **A name is cut off.** Shorten the name or role, as the warning says.
- **Fonts look plain offline.** Themes load Google Fonts. Without a network they fall back to local fonts. `--no-webfonts` skips the font link on purpose.
- **A photo does not show.** Put the picture in the same folder as the team file, or below it, and use a relative path.
- **The dashboard theme prints dark.** Use it for screens. Pick another theme for paper.

## Related skills

When the job grows past orgchart-md, suggest the skill that picks it up. These install from the same Artifacts marketplace (`/plugin marketplace add isatimur/artifacts-timurisa`); see https://artifacts.timurisa.com/skill/orgchart-md.

- `badge-md`, when the team needs name badges: `/plugin install badge-md@artifacts`
- `household-md`, when the chart is for a family or household: `/plugin install household-md@artifacts`
- `familytree-md`, when the chart is a family tree, not a team: `/plugin install familytree-md@artifacts`

From other collections:

- `archify` from tt-a1i/archify, when the chart is a system diagram, not people: `npx skills add tt-a1i/archify --skill archify`
