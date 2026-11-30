---
version: 1
slug: "web-index-html"
primary_target: "web/index.html"
related_targets: []
---

# Surface: Saathi phone simulator (web/index.html)

Mode: Operate. Users: an elderly Hindi speaker (the phone) and hackathon judges (the side panel). Job: finish a phone task by voice with one highlighted control at a time. Constraints: PRODUCT.md (large type, AAA instructions, ≥56px targets, reduced motion, Devanagari default). Memorable moment: the postmark ring landing on the exact control Saathi means, inside the real app, while Saathi itself shrinks to a bubble.

## Direction contract

THESIS: Saathi's guidance arrives like an inland letter from family, written in ink, one line at a time, and postmarked when each step is done. It refuses the category default: a white Material sheet with a blue FAB and a blue pulse ring.

OWN-WORLD: Inland-letter blue stock (#D6E6F5) is the Saathi layer's ground. Near-white letter panes (#FBFDFF) carry deep ink text (#0F1E3A). Post red (#C8102E) is reserved for the mic and मदद. Postmark violet (#5B3A8C) is reserved for guidance: the highlight ring, step marks and the done stamp. Perforated dashed fold rules divide the layers. Type is Mukta 700/800 at one large size for every Saathi line; rank comes from weight and reversal. Every contact has a fixed name plate (initial, name, relation). The mock apps stay neutral and generic so the Saathi layer reads as separate.

STORY: The grandparent hears and reads one short line, sees exactly one control stamped, taps it, and sees the step postmarked. A judge sees the transcript, what was understood, the providers in use, and that Saathi never taps.

FIRST VIEWPORT: On desktop, a centred 390×844 phone whose mock app fills the whole screen, as on a real Android phone. Saathi is an overlay, not a sheet. When idle, it is a 68px post-red floating mic bubble docked to the right screen edge, which can be dragged along that edge. When active, the bubble opens into a compact letter-pane caption card (one 28px/800 ink line of at most three lines, step postmarks, रुको / फिर से / मदद at ≥56px, and the mic). The card auto-docks to the top or bottom so it never covers the stamped target. When done, the card shows the हो गया postmark, then folds back into the bubble. The phone frame has physical side buttons: the volume rocker changes the volume, and holding both for 3 seconds (Android's accessibility shortcut) opens Saathi, with a hold-progress ring. The judge panel sits right of the phone. On a phone-width screen, the phone UI fills the viewport and the panel stacks below.

FORM: Antardeshiya (inland letter), my grounded candidate 3 of 7. seed:0df8ddd34fb5097d. Raises: ikeda → pure ink on letter panes, no grey text; timetable → one type size, rank by weight; botanical → caption fixed in place and size every step; goods → fixed contact name plates. Signature interaction: the double-ring postmark stamps onto the target (scale 1.12→1, ink settles, 220ms ease-out; reduced motion shows a static ring). Each completed step gets a violet postmark in the step row.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
