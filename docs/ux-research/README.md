# Bakery UX Research Pack

This pack defines role-based UX surveys for internal bakery workflows and a statistical scoring model for product decisions.

## Objective

Measure real usability quality for:
- Admin workflows
- Cashier workflows
- Manager workflows

Avoid generic "looks good" feedback by collecting task-based, principle-based, and outcome-based evidence.

## 10 UX Principles for This Bakery System

1. Role clarity: users instantly understand what matters for their role.
2. Workflow fit: screens match real bakery sequence of work.
3. Status visibility: users always know what the system is doing.
4. Error prevention: risky mistakes are blocked before submission.
5. Recovery control: users can quickly recover from mistakes.
6. Consistency: labels, controls, and behavior stay predictable.
7. Cognitive load: decision effort is low in high-pressure moments.
8. Data trust: numbers, totals, and branch context feel reliable.
9. Efficiency: common tasks are fast with minimal taps/clicks.
10. Accessibility: readable, keyboard-friendly, low-ambiguity UI.

## Measurement Model

- Scale: 1-7 Likert (`1=Strongly Disagree`, `7=Strongly Agree`).
- Principle coverage: each principle has 2 statements per role survey.
- Task metrics captured per scenario:
  - Completion (`0/1`)
  - Time to complete (seconds)
  - Errors (count)
  - Assistance needed (`0/1`)

## Scoring

- Principle score (0-100):
  - `((mean_likert - 1) / 6) * 100`
- Role UX Index:
  - mean of all 10 principle scores for that role.
- Global Bakery UX Index:
  - `0.45 * cashier_index + 0.30 * manager_index + 0.25 * admin_index`

Use different weights if your operational volume differs by role.

## Statistical Rules

- Minimum sample per cycle:
  - Cashier: 20
  - Manager: 15
  - Admin: 12
- Reliability check:
  - Cronbach alpha per role should be `>= 0.70`.
- Release comparison:
  - Use Mann-Whitney U if non-normal.
  - Use Welch t-test if near-normal.
  - Report effect size:
    - `r` (Mann-Whitney) or `Cohen's d` (t-test).
- Significance:
  - `p < 0.05` and effect size `>= 0.30` before claiming improvement.

## Decision Thresholds

- Principle score < 65: critical redesign required.
- Principle score 65-74: improve next sprint.
- Principle score 75-84: acceptable, monitor.
- Principle score >= 85: strong.
- Task completion < 90%: blocked flow.
- Median completion time increase > 15%: regression.

## Study Cadence

- Run full survey every release candidate.
- Run short pulse (top 8 questions) weekly for active branches.
- Keep trend dashboard by role and branch.

## Files

- `docs/ux-research/surveys/admin-survey.md`
- `docs/ux-research/surveys/cashier-survey.md`
- `docs/ux-research/surveys/manager-survey.md`
- `docs/ux-research/surveys/common-short-pulse.md`
- `docs/ux-research/templates/response-schema.csv`

