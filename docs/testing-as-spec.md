# Testing as specification

- Before adding a test, name the concrete defect it would catch beyond existing checks; omit
  duplicates, implementation restatements, and one-off verification.
- Unit specs (`src/**/*.test.{ts,tsx}`) own logic, hooks, and component behavior.
- Playwright owns what only a built page in a browser shows: hydration, CSP violations, and critical
  flows. Keep it to a few specs, because Renovate merges updates on the strength of these checks.
- Test titles are Japanese.
