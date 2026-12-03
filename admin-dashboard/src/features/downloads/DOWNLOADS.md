# downloads

CSV reports for a market and a date range.

- **Route:** `/downloads`
- **Who can use it:** `view` on the `downloads` screen. Each report has its own access rule.
- **Permission screen:** `downloads`

## Rules

- No chat text and no full emails in any file.
- **20 downloads an hour** per person. Every download is written to the audit log.
- Each report in `DOWNLOAD_REPORTS` (`config/constants.js`) says who may get it: everyone, people with access to a screen (payments and profit need `revenue`, reported messages need `reports`), or owners only (deletions, consents, audit log).
  A developer's reported-messages file only contains their own tickets.

## Folder

| Path | What it is |
| --- | --- |
| `pages/DownloadsPage.jsx` | Filters, notice, and the list of reports you may download |
| `components/` | `DownloadFilters` (market, Today / 7 / 30 days, or your own dates), `DownloadNotice`, `ReportsList`, `downloadRange.js` |
| `hooks/useDownloads.js` | `useDownloadInfo`, `useDownload` |
| `api.js` | `getDownloadInfo` (newest day with data, downloads used, limit), `downloadReport` |
| `mock.js` / `reports.js` | Mock only: `reports.js` builds each report's rows (`BUILDERS`) and the file is created in the browser |

## Backend calls

`GET /downloads/info`, `GET /downloads/:id?market=&from=&to=` (returns the CSV, checks access, writes the audit entry)

## Good to know

- To add a report: add it to `DOWNLOAD_REPORTS`, add a builder in `reports.js`, and make the real endpoint return the same columns.
