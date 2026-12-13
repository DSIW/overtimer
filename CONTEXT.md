# Overtimer

A personal time tracker that shows today's remaining work time and the overtime balance. The behaviour is specified in `specs/overtimer.allium`.

## Sub-domains

`lib/domain/` has one folder per sub-domain. `npm run deps` enforces what each may depend on; every one may use `shared/` (date and duration helpers).

| Folder | Owns | May depend on |
|---|---|---|
| `tracking/` | time logs, validity rules, time ranges | nothing |
| `accounting/` | workdays, daily target, overtime balance, forecast, timer state | `tracking/` |
| `insights/` | breaks, streaks, chart data | `tracking/`, `accounting/` |
| `backup/` | rejected backup files | `tracking/` |

## Glossary

- **Time log**: one stretch of work with a start and, once stopped, an end. Both lie on the same day.
- **Running time log**: a time log without an end. There is at most one.
- **Workday**: the done time logs of one calendar day.
- **Daily target**: the work time expected on a workday (8 hours).
- **Overtime / undertime**: how far a workday is above / below the daily target.
- **Overtime balance**: overtime and undertime summed over all workdays. Today counts only once it exceeds the daily target.
- **Pause**: the time since the last stop today.
- **Break**: a gap between two time logs of the same day.
- **Time range**: the part of the history the table shows.
- **Backup**: an exported file with all time logs.
