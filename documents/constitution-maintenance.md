# Constitution amendments

The supplied version 1.3 took effect August 8, 2025. No section-specific
amendment dates were supplied. The reader labels that date as the source
edition, never as a newly adopted or revised rule.

Formatting, app releases and document uploads do not create amendments.
Record only an actual league rule change, with the league's real dates.

When publishing a revised constitution:

1. Preserve the original Word file and `constitution-v1.3-baseline.json`.
2. Import the new source under its own versioned filename; keep the original
   source edition available in the amendment archive.
3. Append a record to `CONSTITUTION_AMENDMENTS` in
   `js/constitution-revisions.js`, with these fields:
   `id`, `targetId` (existing article/section ID), `version`, `revisedOn`,
   `effectiveOn`, `summary`, `previous`, and `next`.
4. Use explicit ISO dates (`YYYY-MM-DD`). `revisedOn` is the actual revision
   date; `effectiveOn` is when the rule takes effect. They may differ.
5. `previous` and `next` each contain the complete `title`, `heading` and
   `blocks` for that article/section. Preserve every historical record.
6. Run the source importer check and the rulebook/history tests. They replay
   the archive and reject a changed clause without its matching amendment.

The reader displays the latest Revised date at the changed clause, its
effective date, and the previous wording in section history. The book-wide
Amendments index links directly to each affected clause. The source edition
remains available for sections with no recorded changes.

This ledger does not grant editing permissions, approve changes, alter league
settings or replace the league's amendment process.
