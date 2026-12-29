# Archery competition scoring: frontend

The pages for a club's indoor archery competition. Two phones per target record the same arrows independently, and the backend compares them.

## Read first

Both files are in the [backend repo](https://github.com/Storjord/scoring-backend), often cloned next to this one as `../Scoring-backend`.

- [`docs/qualification-round-spec.md`](https://github.com/Storjord/scoring-backend/blob/main/docs/qualification-round-spec.md) before any change to behaviour. It holds the rules (R1 and up). The work on the pages is tracked in this repo's GitHub Issues.
- [`CONTEXT.md`](https://github.com/Storjord/scoring-backend/blob/main/CONTEXT.md) before naming a component, page or function. Use its terms exactly.

## Rules come from the spec

David competes in archery and owns the rules. When the spec is silent, or a rule is marked **Assumed** and your change depends on it, ask him. General archery knowledge is often wrong for this club. When he answers, update the spec with a pull request in the backend repo.

## Seams, red, green, review, pull request

Each issue is one pull request or more, and leaves something that runs.

1. Before the first test of an issue, list the seams you will test, such as `<App />` with MSW faking the backend. Agree them with David. Test only at those seams.
2. Write one failing test named after the rule, such as `R7 a refused login shows that it was refused`. Run it and see it go red for the expected reason.
3. Write the least code that turns it green.
4. Repeat until the issue's rules are covered, then run `npm run check`.
5. Run `/code-review` and `/security-review` on the branch and fix what they find, keeping the tests green.
6. `npm run check` includes Stryker, which needs every mutant killed. A surviving mutant means a missing test, or code that no test could tell apart from the mutant: add the test, or rewrite the code so that mutant isn't generated. Never exclude a mutant or lower the threshold without asking David.
7. Open a pull request. Aim for under 200 changed lines, tests and generated files not counted. Larger work becomes several pull requests, each one mergeable alone. Go over only when splitting would leave a pull request that makes no sense alone, and say why in the description. In the description, list the rule ids covered and the one place a reviewer should look hardest.

## The pages

- The backend decides every score. The page only shows state, and queues entries while offline.
- Page text is in Norwegian. Code, tests and issues are in English.
- Tests act as a person would, with `user-event`, and check what is on screen and what MSW received.

## Public repo

Invent all names in tests and screenshots. Real scores and club members stay in the backend's database. No secret belongs in this repo: everything in the built page is public.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for Storjord/ds-scoring-frontend, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default triage labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` and `wontfix`. See `docs/agents/triage-labels.md`.
