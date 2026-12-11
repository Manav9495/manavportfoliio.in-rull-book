# Continuously Updating This Full Book

## One command

```bash
node scripts/update-full-book.mjs --project="/Users/manavtyagi/Documents/My CV"
```

The source project is only read. This book is rebuilt outside it.

## Environment override

```bash
PROJECT_SOURCE="/Users/manavtyagi/Documents/My CV" node scripts/update-full-book.mjs
```

## Generated outputs

- `FULL-BOOK.md`
- `SKILL-INDEX.md`
- `CONTENT-INDEX.md`
- `PROJECT-INVENTORY.md`
- `ASSETS-INDEX.md`
- `BOOK-STATE.json`
- `UPDATES.md`
- `project-snapshot/`
- `skills/`

## Update checklist

- [ ] Source changes saved
- [ ] Source checks run
- [ ] Run updater
- [ ] Inspect generated diffs
- [ ] Review update log
- [ ] Verify no secrets were included
- [ ] Verify no pages, sections, IDs, classes, links, images, skills, references, or docs disappeared
- [ ] Re-render affected pages
- [ ] Re-run accessibility, responsive, SEO, contrast, keyboard, reduced-motion checks

## Notes

The generated update log is append-only. Manual notes can be added. Re-running replaces only generated snapshots and generated inventory chapters; it does not delete manual `UPDATES.md` entries.

No build step is needed for the website. No extra packages are needed for this book.
