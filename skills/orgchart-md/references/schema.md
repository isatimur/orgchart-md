# Team file

A team file holds a title and a list of people. Use YAML, CSV or JSON. The JSON Schema is in [../schema.json](../schema.json).

## Top-level fields

| Field | Required | Type | What it holds |
| --- | --- | --- | --- |
| `title` | yes | text, 80 characters | The organisation or team name. |
| `people` | yes | list, 1 to 500 | One entry per person. See below. |
| `subtitle` | no | text, 120 | A line under the title, such as a date. |
| `footer` | no | text, 120 | One line at the foot of every page. |
| `theme` | no | `corporate`, `startup`, `charity`, `government`, `dashboard` | Default `corporate`. See [themes.md](themes.md). |
| `paper` | no | `a4`, `letter`, `a3` | Default `a4`. |
| `orientation` | no | `landscape`, `portrait` | Charts default to landscape. The directory defaults to portrait. |
| `layout` | no | `vertical`, `horizontal` | Vertical grows down. Horizontal grows left to right. |
| `wrap` | no | whole number, 2 to 12 | People per column before a team wraps. Default 6. |
| `legend` | no | true or false | Default true. |
| `lang` | no | language tag | Default `en`. `ar`, `he`, `fa` and `ur` run right to left. |
| `teams` | no | map of team name to `#rrggbb` | Fixed colours for some teams. Others come from the theme. |
| `labels` | no | map | Override the words the page prints. Keys: `org_chart`, `page`, `of`, `continued_from`, `more`, `open_role`, `legend_open`, `legend_dotted`, `legend_more`, `dotted_to`, `directory`, `count`, `reports_to`, `no_team`. English and Arabic are built in. |

Any other field is an error.

## A person

| Field | Required | What it holds |
| --- | --- | --- |
| `name` | yes, except for an open role | Full name. Unique in the list. Matching ignores case and extra spaces. |
| `role` | no (yes for an unnamed open role) | Job title, up to 80 characters. Aim for 44 or fewer. |
| `reports_to` | no | The exact name of the manager. Leave it out for the top person. |
| `team` | no | Sets the colour band and the legend entry. |
| `location` | no | City or office. |
| `photo` | no | A `.png`, `.jpg`, `.webp`, `.gif` or `.svg` next to the team file or below it. Without it, the card shows initials. |
| `vacancy` | no | `true` for an open role. A vacancy may leave out `name`. |
| `dotted_to` | no | A dotted-line manager, or a list of them. |

## CSV

Optional header lines first, as `# key: value`. Then a header row, then one person per row.

```csv
# title: Northfield Primary School
# theme: corporate
name,role,reports_to,team,location,vacancy,dotted_to
Eleanor Whitcombe,Head Teacher,,Leadership,Main office,,
,Year 6 teacher (cover),Owen Pritchard,Teaching,Juniors,yes,
```

Column names `manager`, `title`, `department` and `office` also work. Separate several dotted-line names with `|`.

## YAML

Plain maps, lists, quoted or plain text, numbers, true or false, and `[a, b]` lists. Anchors, `|` blocks and `{}` maps are not supported; use JSON for those.

```yaml
title: Tidepool Labs
people:
  - name: Maya Okonkwo
    role: CEO
  - name: Jonas Weber
    role: CTO
    reports_to: Maya Okonkwo
    dotted_to: [Priya Nair]
```

## What validate checks

- Every person has a name (or is an open role with a role).
- Names are unique.
- Every `reports_to` and `dotted_to` names someone in the list. A near miss gets a "Did you mean" hint.
- No one reports to themselves, and no reporting loop exists.
- Someone is at the top. More than one top person is a warning: the chart shows them side by side.
- Photos exist and sit in the team folder. A missing photo is a warning.
- Long names and roles warn, because they may be cut on a card.
