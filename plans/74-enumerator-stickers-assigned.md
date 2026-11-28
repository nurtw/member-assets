# 74 — enumerator-stickers-assigned

## Item
The enumerator's Home shows their own stickers assigned: imported register and new stock, in
all and on the chosen day.

## Source
The owner's voice note of 28 November 2026, `QUESTIONS.md` **GOV-28** (accepted as
recommended). Extends item 68's `GET /reports/my-work` (GOV-26). PRD Requirement 9.14,
revision 1.23 when built.

## Goal
Beside "vehicles onboarded" and "members registered", the enumerator sees "Stickers
assigned", with "imported register" and "new stock" beneath, since their account was made and
on the day chosen on Home's date picker.

## Approach
1. Contracts: `OwnWorkCounts.stickersAssigned: { total, imported, added }`, the same shape as
   `OnboardedVehicles` and the dashboard's sticker counts (VEH-41: never a scheme's name).
2. API: in `ReportService.myWork`, count stickers whose `attachedByUserId` is the caller, by
   `attachedAt` (Lagos day for the day figure), grouped through `stickerOrigin` and
   `stickerOriginGroup`. Every attachment counts, replacements included. Still `@SignedIn()`,
   still the caller's own actions only.
3. Web: a third block in `dashboard-counts.tsx`'s own-work section, with the same labels as
   the onboarded figures. Say once, small, that a replacement counts too, so the figure may be
   higher than vehicles onboarded.
4. Tests: e2e: an officer who attaches a register sticker, a stock sticker, and a replacement
   sees 3 (1 imported, 2 added); another officer's attachments are not counted; `my-work`
   still carries no declared figure. Web unit test for the block.

## Files likely touched
`packages/contracts/src/report.ts`, `apps/api/src/report/report.service.ts`,
`apps/api/test/report.e2e-spec.ts`, `apps/web/src/components/dashboard-counts.tsx`, `PRD.md`,
`CLAUDE.md`, `docs/reference/openapi.json` (if the response is documented).

## Out of scope
Area sticker counts for enumerators (GOV-25 keeps them to officers who oversee). The officer
history (item 75).

## Definition of done
- [x] Home shows the enumerator's stickers assigned, imported and new, in all and on the day.
- [x] Replacements count; other officers' attachments never do.
- [x] e2e, web, typecheck, lint pass; PRD 1.23 and `CLAUDE.md`.
