# ADR 0003: web UI decisions and known gaps

Date: 14 Dec 2026. Status: accepted.

**Layout.** Mobile first. Below 1024 px: a top bar with a slide-over menu (a native `<dialog>`, so focus is trapped and Escape closes it), a bottom bar with the four views, and the quick-add field pinned above the bottom bar. At 1024 px and up: a fixed sidebar and the quick-add field at the top of the list. 768 px tablets use the phone layout on purpose; two columns would be too narrow.

**Editing.** Tasks are edited in a native `<dialog>` form (title, notes, due date, priority, project, tags). The design said "edit in place"; a dialog was chosen because the same form works with a touch keyboard and needs no extra state. Inline title editing can be added later.

**Optimistic updates.** Completing a task updates the screen at once and rolls back if the server refuses. Delete removes the row at once and sends the real DELETE after a 5-second Undo window. If the page is closed during that window, nothing is deleted, which is the safe failure.

**Dates.** The browser's own date decides what "Today" looks like in labels such as "Overdue 2 days". The API decides the Today and Upcoming lists using `APP_TIMEZONE`. For one person on one device these agree. They could differ for someone travelling, and v2 should store the zone on the user.

**Themes.** Light, dark, or follow the device. A small inline script sets the class before first paint so there is no flash. Every text and background pair was measured: the lowest ratio is 5.0:1 (success green on white), above the 4.5:1 minimum.

**Keyboard.** `n` new task, `/` search, `1`-`4` views, `j`/`k` move between tasks, `x` completes the focused one. Shortcuts are off while typing in a field or while a dialog is open.

**Known gaps.** No automated end-to-end or axe accessibility run yet (milestone 5). No inline title editing. No drag to reorder. Tag and project rename and delete are not in the UI yet, only create (the API supports delete). Not tested on real iOS Safari or Android Chrome, only in a desktop browser at phone width.
