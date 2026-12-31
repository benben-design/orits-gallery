---
name: phase-run
description: The working procedure for a phase brief, started with /phase-run followed by the brief.
argument-hint: [brief]
disable-model-invocation: true
---

# phase-run

The brief is the text after `/phase-run`. It says what to build; this says how. The rules still apply in full.

The branch question comes first, before entering plan mode, as `workflow.md` asks. The approved plan is the go-ahead that `workflow.md` asks for before writing code.

1. **Plan, then stop.** Read the whole brief. Enter plan mode, read the code it touches, and present a plan that covers every task in the brief: a few lines per task, a list and not an essay, as the planning rule in `workflow.md` asks. No edits until Ben approves it.
2. **Task by task.** Implement in the brief's order. Run each task's acceptance check and get it passing before starting the next. For a UI task the check includes desktop and phone width.
3. **Two failed fixes, stop.** If two fixes for the same problem fail, do not try a third: stop and report what was tried and what each attempt showed.
4. **Decisions are not yours.** If the work needs a decision on the data model, the architecture or the payment flow that the brief does not cover, stop and ask.
5. **Fresh review.** When every task passes, spawn a subagent with a fresh context, not a fork. Give it only the brief and the diff (`git diff HEAD`, plus the contents of new untracked files). It reports real gaps, not style preferences, in two separate lists: gaps against the brief and gaps against the rules. Fix the real gaps and re-run their checks.
6. **Summary.** End with exactly these five headings, short, each followed by its points, or "אין" when it has none:
   - נבנה
   - החלטות שלא בבריף
   - בדיקות שהורצו ותוצאות
   - מיגרציות חדשות
   - שאלות פתוחות
