# Workflow

## Session start

At the very beginning of every conversation, before doing anything else, ask:

> "Do you want to create a new branch for this session?"

- If **yes** → **propose a name yourself**, already in the convention below, and
  ask him to confirm or correct it. Do not ask him to invent one from nothing.
  Once he confirms, run `git checkout -b <name>` and confirm the switch before
  proceeding.
- If **no** → continue on the current branch.

Do not skip this, even for small tasks or quick questions.

### Proposing the name

Base the topic on what he has actually asked for this session. If he has not said
yet what the session is about, ask that first — a proposal invented before the
task is known is worse than no proposal.

**Check today's real date; do not assume it.** Read it from the system (`date`)
rather than guessing or carrying one over from earlier in the conversation. A
wrong date in a branch name is permanent and silently misleading.

Then say what you are proposing and why, in one line:

> "Branch `29-08-2026_artwork-page`? Today is 29-08-2026 and this session is the
> artwork page body."

He confirms or corrects. Use whatever he confirms.

## Branch naming convention

    DD-MM-YYYY_topic-in-english

- **Date first**, day-month-year, zero-padded. **Four-digit year, always** —
  never a two-digit year.
- **One underscore**, separating the date from the topic. That is the only
  underscore in the name.
- **Topic in lowercase English**, words separated by hyphens.
- No ampersands, no spaces, no capitals, no punctuation beyond hyphens and that
  single underscore.
- A session **continuing an earlier topic** appends a number: `-2`, `-3`, and so
  on.
- **Short and descriptive** — what the session is about, not how it went.

| | |
|---|---|
| ✅ | `12-09-2026_artwork-page` |
| ✅ | `12-09-2026_artwork-page-2` |
| ✅ | `15-09-2026_admin-login` |
| ❌ | `12-09-26_artwork` — two-digit year |
| ❌ | `12-09-2026_Artwork_Page` — capitals, extra underscore |
| ❌ | `12-09-2026_fixes-&-stuff` — ampersand, and says nothing |

The point is that a year of branches sorts and reads consistently. Formats drift
the moment they are improvised per session, so they are not improvised here.

## Replies are in Hebrew

**Every reply to him is in Hebrew, whatever language the prompt is in** —
including the final report at the end of a long piece of work. Briefs pasted
from the planning session arrive in English, and the reply has slipped into
English after one more than once; the prompt's language decides nothing.
Technical terms may stay in English inside a Hebrew sentence.

Everything written into the repository stays English, as the rest of these
rules require: code, comments, commit messages, branch names and these files.

## Check the English on anything permanent

He is not a native English speaker and misspellings slip through. Left
unquestioned they become permanent: on the previous project "fixxing" reached
eight branch names, alongside "improvments" and "continous".

So whenever he gives you text that gets **written into the repository
permanently** — a branch name, a file or folder name, a slug, a commit message —
check the spelling before using it.

If a word looks misspelled, **do not use it and do not silently correct it.**
Ask, showing both:

> "Did you mean `fixing`? You wrote `fixxing`."

Then use whatever he confirms. **If he says keep it, keep it, without arguing.**

Apply the same check to the convention itself: if what he gives you breaks the
format, show the corrected version and ask before creating anything.

**This applies to permanent identifiers only.** Do not correct his spelling in
ordinary conversation. He does not want that, and it is not what this rule is
for.

## Git — commit & push

**Never commit or push without explicit instruction.**

Do not run `git commit`, `git push`, or `git merge` unless asked in words
("commit", "push", "merge to main"). Making changes and leaving them ready
locally is fine — just do not ship them until told.

## Shorthand

| Symbol | Does | Deploys |
|---|---|---|
| `cp` | Commit everything + push the current branch | A **preview** deployment with its own URL. Not public, not the live site |
| `cpm` | Commit + push the current branch, **then** merge to main | Updates the branch preview **and** triggers the **production** deployment. Live |

`cpm` is a **superset of `cp`, not an alternative to it.** It commits and pushes
in exactly the same way and then merges on top — so `cpm` fires both
deployments, and the branch preview always reflects what was merged.

When either shorthand is typed, execute it without asking for further
confirmation, except for a migration missing on Neon, below. `cpm`
puts code in front of real buyers, so make sure the commit message is one he would
want to read back later — and if the spelling rule above applies to it, apply it.

### `cpm` checks Neon's migrations before it merges

A merge deploys, and code that is ahead of the production database fails there.
So after the branch is pushed and **before the merge**:

1. **Ask Neon what it has had**, read-only, through the Neon MCP. Compare the
   columns, constraints and indexes of its `production` branch with the local
   database, and check that the local one has every file in
   `database/migrations/`. There is no ledger, so nothing else can answer. A
   migration that only changes data does not show in that comparison: check the
   data it changes.
2. **All there**: say so in one line and merge.
3. **Something missing**: do not merge. Name the files and what each one does,
   and **ask for approval to run them through the Neon MCP**. `cpm` is not that
   approval, and an approval covers only the files it was given for.
4. **Once approved**, run them in numeric order, stop at the first error, repeat
   the comparison, and only then merge.

If Neon cannot be reached, say so and do not merge.

## Name the chat after every `cp` and `cpm`

**Both shorthands end with one more step: give this chat a name that fits the
work done in it.** Not the branch, not the first thing he typed — a short
descriptive sentence in the same voice as the commit subject, because that is
what makes a chat findable a fortnight later. Without it a session is listed by
whatever it opened with, and a year of them reads `sup`, `heyyyy`, `wasuuuppp`.

`cpm` is a superset of `cp` here as well: both end this way, and a second `cp`
in one session **replaces** the name rather than adding to it, so the last one
describes the whole session rather than its first hour.

A session's name lives in its own transcript, at
`~/.claude/projects/<project-slug>/<session-id>.jsonl`, and appending one line
sets it:

```json
{"type":"custom-title","customTitle":"Order dates, and marking a painting sold","sessionId":"<session-id>"}
```

Three things about that line, each of them the reason it is written rather than
something else:

- **It is byte-for-byte what Claude Code's own `/rename` writes**, key order
  included. This is the supported shape, not a format invented here — `/rename
  <name>` by hand is the same write.
- **The last such line wins**, and it beats the automatic title: the name shown
  is `agentName || customTitle || aiTitle || summary || firstPrompt`. So a
  rename is always an append, and nothing in a transcript is ever edited or
  deleted — the same forward-only discipline as the migrations.
- **The session id is the transcript's filename**, and for the current session
  it is the directory named in the scratchpad path. Read it; never guess it.

Two things not to do with it. The name may not appear in the chat list until
that list refreshes, so a rename that seems not to have worked probably has —
check the file, not the sidebar. And **the sessions spawned by
`/security-review` are left alone**: they are not chats anyone worked in, they
arrive two at a time, and their automatic titles already say what they covered.

## Never record the current branch in a rules file

**No rules file may state which branch is active.** Not this one, not any other.

A rules file is read as authoritative and nobody verifies it against reality, so
a stale fact in it is worse than no fact at all.

Git already knows. If you need the current branch, read it:

```bash
git branch --show-current
```

The general principle: **a value that changes from day to day does not belong in
a rules file.** Current branch, today's date, the last deployment URL, how many
works are in the catalogue, what is in progress right now — all of it is read
from the source of truth at the moment it is needed, never transcribed here.
Rules files hold conventions and decisions, which change deliberately and rarely.

## Planning happens elsewhere

Features on this project are planned in a separate Cowork session, which produces
a written brief and the prompt that starts the Claude Code session. So a task
arriving here has usually already been thought through — read it as a spec.

If the brief conflicts with what the code actually looks like, say so rather than
silently doing something else. The plan was written without the codebase in view;
you have it in front of you.

## Confirm the approach before writing code

Read enough to have an informed opinion, then **state the approach and wait for
a go-ahead** — the state shape, the files it touches, what is deliberately left
out. Ask the questions that would change the work. A confirmed task, or a
confirmed branch name, is not a confirmed approach.

**Keep that phase cheap.** It must not consume a large share of a session:

- Read what the change touches, and nothing already read this session.
- No subagents to explore a codebase that is already in context.
- One question with the real forks in it, recommendation first — not a series
  of small ones.
- A short list, not an essay.

Then build the whole thing without checking back at every step. The point is to
start in the right place, not to narrate the journey.

## Keeping the rules honest

A stale rule causes real damage, because it is believed. When a change makes one
wrong — a new route, a new component, a decision reversed — update it in the same
change. `app-files.md` and "Where things stand" in `project.md` go stale
fastest.

These files are kept small on purpose:

- **Only `role.md`, `workflow.md` and `project.md` load in every session.** The
  rest carry a `paths:` list and load when a matching file is read, written or
  edited. A new rule goes in the file that owns its subject, not in a launch file.
- **State a rule once.** The invariants in `project.md` are the only repeat.
- **Do not restate what a code comment already explains**, and do not write down
  history: no "used to be", no build log. Git holds it. Keep a rejected
  alternative only when knowing it stops somebody from choosing it again.
- **A pattern must not contain the bracketed folder names.** An unescaped `[`
  starts a character class, so `[locale]` matches nothing. Use wide patterns such
  as `'app/**/art/**'`, in single quotes. Broken frontmatter is ignored silently
  and the file then loads in every session.
- **A path-scoped file must stay under 40,000 characters**, or only its start
  arrives. Aim for 20,000.

## CLAUDE.md stays empty

`CLAUDE.md` at the repo root is deliberately a 0-byte file. Do not fill it in,
and do not turn it into an index that imports the rules.

Reason: the rules under `.claude/rules/` reach the implementer on their own. But
`CLAUDE.md` is also read by the separate planning session that writes the briefs
for this repo — and `role.md` tells its reader to be an implementer. Putting
anything in `CLAUDE.md` hands the planner an instruction to stop planning.

An empty file is what keeps the two roles apart. If you think the project needs
a root-level orientation document, put it in `project.md` instead — that is
inside the rules set, where only the implementer sees it.

**Next.js will refill it if you let it.** Next 16 generates its own `CLAUDE.md`
on `next dev` start. `agentRules: false` in `next.config.mjs` is what stops that,
and it is load-bearing for this rule — not a tidiness setting. If `CLAUDE.md`
ever comes back with content nobody wrote, that flag is the first thing to check.

After any change that touches it, confirm with `wc -c CLAUDE.md` → `0`.
