---
name: Saathi
description: A voice-first phone helper whose guidance arrives like an inland letter from family, postmarked step by step.
colors:
  stock: "#D6E6F5"
  stock-soft: "#E8F1FA"
  pane: "#FBFDFF"
  ink: "#0F1E3A"
  ink-hover: "#1D3159"
  post: "#C8102E"
  post-deep: "#9E0B23"
  violet: "#5B3A8C"
  violet-deep: "#3E2464"
  ink-line: "rgb(15 30 58 / 0.22)"
  fold: "rgb(91 58 140 / 0.5)"
  os-toast: "#22272E"
typography:
  display:
    fontFamily: "Mukta, Noto Sans Devanagari, Nirmala UI, sans-serif"
    fontSize: "44px"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Mukta, Noto Sans Devanagari, Nirmala UI, sans-serif"
    fontSize: "40px"
    fontWeight: 800
    lineHeight: 1.15
  caption:
    fontFamily: "Mukta, Noto Sans Devanagari, Nirmala UI, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.25
  caption-now:
    fontFamily: "Mukta, Noto Sans Devanagari, Nirmala UI, sans-serif"
    fontSize: "28px"
    fontWeight: 800
    lineHeight: 1.25
  caption-long:
    fontFamily: "Mukta, Noto Sans Devanagari, Nirmala UI, sans-serif"
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1.25
  control:
    fontFamily: "Mukta, Noto Sans Devanagari, Nirmala UI, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.05
  title:
    fontFamily: "Mukta, Noto Sans Devanagari, Nirmala UI, sans-serif"
    fontSize: "19px"
    fontWeight: 800
    lineHeight: 1.2
  body:
    fontFamily: "Mukta, Noto Sans Devanagari, Nirmala UI, sans-serif"
    fontSize: "17px"
    fontWeight: 500
    lineHeight: 1.35
  label:
    fontFamily: "Mukta, Noto Sans Devanagari, Nirmala UI, sans-serif"
    fontSize: "14px"
    fontWeight: 800
    lineHeight: 1.2
  mono:
    fontFamily: "ui-monospace, SF Mono, Menlo, Consolas, monospace"
    fontSize: "15px"
    fontWeight: 500
rounded:
  caption: "6px"
  field: "8px"
  control: "10px"
  tray: "12px"
  panel: "14px"
  card: "16px"
  device: "48px"
  round: "50%"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  gutter: "14px"
  section: "22px"
  stage: "40px"
components:
  saathi-button:
    backgroundColor: "{colors.pane}"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    height: "60px"
  saathi-button-hover:
    backgroundColor: "{colors.stock-soft}"
  help-button:
    backgroundColor: "{colors.post}"
    textColor: "#FFFFFF"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    height: "60px"
  help-button-hover:
    backgroundColor: "{colors.post-deep}"
  mic:
    backgroundColor: "{colors.post}"
    textColor: "#FFFFFF"
    rounded: "{rounded.round}"
    size: "68px"
  bubble:
    backgroundColor: "{colors.post}"
    textColor: "#FFFFFF"
    rounded: "{rounded.round}"
    size: "68px"
  card:
    backgroundColor: "{colors.stock}"
    rounded: "{rounded.card}"
    padding: "14px 10px 10px"
  os-toast:
    backgroundColor: "{colors.os-toast}"
    textColor: "#FFFFFF"
    rounded: "{rounded.card}"
  mic-listening:
    backgroundColor: "{colors.post-deep}"
  caption-pane:
    backgroundColor: "{colors.pane}"
    textColor: "{colors.ink}"
    typography: "{typography.caption}"
    rounded: "{rounded.caption}"
    padding: "10px 14px 12px"
  confirm-yes:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.pane}"
    rounded: "{rounded.tray}"
    height: "80px"
  confirm-yes-hover:
    backgroundColor: "{colors.ink-hover}"
  confirm-no:
    backgroundColor: "{colors.pane}"
    textColor: "{colors.ink}"
    rounded: "{rounded.tray}"
    height: "80px"
  name-plate:
    backgroundColor: "{colors.pane}"
    textColor: "{colors.ink}"
    rounded: "{rounded.tray}"
    padding: "10px 16px 10px 10px"
    height: "76px"
  panel-button:
    backgroundColor: "{colors.pane}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    height: "56px"
    padding: "0 16px"
  panel-button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.pane}"
    rounded: "{rounded.control}"
    height: "56px"
    padding: "0 24px"
  panel-tab-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.pane}"
    rounded: "{rounded.control}"
    height: "50px"
  text-field:
    backgroundColor: "#FFFFFF"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "56px"
    padding: "0 14px"
---

# Design System: Saathi

## Overview

**Creative North Star: "The Inland Letter"**

Saathi's guidance arrives like an Indian inland letter from family: pale blue letter stock, near-white panes written in deep ink, a post-office red for the two things that reach a person (the mic and मदद), and a postmark violet that stamps the one control to touch and then stamps each finished step. The system is built for an elderly Hindi reader with weak eyesight and unsteady hands, so it is large, high-contrast, and plain: Devanagari in Mukta at heavy weights, ink on pane with no grey text, controls no shorter than 56px.

Two worlds share the screen and must stay separate. The Saathi layer (the floating bubble, the caption card and its question sheet, the reminder takeover and the guide ring) wears the letter world. The mock apps above it are deliberately neutral, generic Android greys so the Saathi layer reads as a different hand writing over someone else's app. The judge panel beside the phone uses the same letter world in a quieter register: smaller type, the same ink, panes, perforations and buttons.

The world rejects the category default named in its direction: a white Material sheet with a blue FAB and a blue pulse ring.

**Key Characteristics:**
- Blue letter stock ground, near-white letter panes, deep ink text.
- Post red only for the mic and मदद; postmark violet only for guidance.
- Perforated violet dot rules divide layers instead of solid lines.
- One fixed, large caption pane whose size never changes between steps.
- Double-ring postmarks as the signature mark: the guide ring, step marks, done stamp, reminder seal.
- Authored 24px line icons, 2px stroke, round caps; no emoji, no brand marks.

## Colors

A three-ink letter palette on blue stock: deep ink for reading, post red for reaching a person, postmark violet for guidance.

### Primary
- **Postmark Violet** (violet): the guidance colour. The highlight ring around the target control, its "यहाँ" tag, the step marks, the "हो गया" done stamp, the reminder seal. At 50% (fold) it colours the perforated dot rules.
- **Deep Postmark Violet** (violet-deep): the first frame of the stamp-in animation, where the ink lands darker before it settles.

### Secondary
- **Post Red** (post): the mic button and the मदद button, plus the attention outline that pulses round मदद when Saathi offers it. The setup form's error text also uses it.
- **Deep Post Red** (post-deep): hover and the listening state of the mic and मदद.

### Neutral
- **Inland Stock** (stock): the caption card, its question sheet, the reminder takeover, page background and browser theme colour.
- **Stock Soft** (stock-soft): the universal hover fill for pane buttons, and the setup intro band.
- **Letter Pane** (pane): caption pane, buttons, plates, reminder card, judge panel.
- **Deep Ink** (ink): all text in the Saathi layer and panel, every 2px button border, the focus ring, filled affirmative buttons (हाँ, ले ली, save, selected tab), the device bezel.
- **Ink Hover** (ink-hover): hover on ink-filled buttons.
- **Ink Line** (ink-line): the 1px hairline around the caption pane, reminder card and panel.

### Named Rules
**The Three Inks Rule.** Text is ink. Red means "reach a person". Violet means "Saathi is pointing here" or "this step is done". No colour carries meaning alone: every violet mark is also a ring, double ring or tick shape.

**The Pure Ink Rule.** No grey text anywhere in the Saathi layer or panel. Rank comes from weight and reversal (ink fill with pane text), never from a lighter tint. The only translucent ink is input placeholder text (ink at about 0.66 to 0.68).

**The Neutral Neighbour Rule.** Mock apps use their own grey Android palette and coloured app tiles, never stock, ink, post red or violet, so Saathi always reads as a separate layer.

## Typography

**Display Font:** Mukta (with Noto Sans Devanagari, Nirmala UI, sans-serif), self-hosted at 500, 700 and 800 in Devanagari and Latin subsets.
**Body Font:** Mukta, same stack.
**Label/Mono Font:** ui-monospace stack, only for machine values in the judge panel (intent id, confidence, engine state).

**Character:** One humanist Devanagari family at heavy weights, so a line reads like firm handwriting in ink. Weight 800 is the "now" voice; 700 is the steady voice; 500 is quiet context.

### Hierarchy
- **Display** (800, 44px, 1.05, -0.01em; 36px on phones): the साथी title in the judge panel.
- **Headline** (800, 40px, 1.15): the medicine name on the reminder card.
- **Caption** (700, 28px, 1.25; current sentence at 800): every Saathi line, in a pane fixed at three lines high, scrolling rather than resizing. A line that will not fit three lines (long Roman Hinglish) drops to 26px, never below 24px.
- **Control** (700 to 800, 24px; yes/no 32px, reminder actions 30px, plates 26px): Saathi-layer button labels.
- **Title** (800, 19px, 1.2): judge panel section headings and setup legends.
- **Body** (500 to 700, 16 to 17px, 1.35 to 1.45, max 60 to 62ch): panel prose, transcript lines, facts.
- **Label** (800, 14 to 15px): transcript speaker column, fact terms, field labels. Sentence case, never uppercase.

### Named Rules
**The Fixed Caption Rule.** The caption pane keeps one size (28px, 26px only for an overlong line) and one height on every step; emphasis shifts by weight (700 to 800). The card docks top or bottom, away from the stamped target.

**The Weight Not Size Rule.** Within a layer, rank comes from weight and ink reversal. Larger sizes belong only to the few single-purpose surfaces (confirm, reminder) where one answer is asked for.

## Layout

On desktop a two-column stage centres a 390 by 844 phone beside a judge panel up to 560px wide, 40px apart, with the phone sticky and vertically centred. Below 1024px the panel drops under the phone (max 620px). At 500px and below the bezel disappears: the phone UI fills the viewport (100dvh) and the panel follows full-width with no radius.

Inside the phone, the mock app fills the whole screen above the Android nav bar, as on a real phone. Saathi is an overlay. Idle, it is a 68px post-red bubble docked to a screen edge (draggable, snapping to the nearer edge, sliding off any stamped target). Active, the bubble morphs (clip-path circle, 240ms ease-out; instant under reduced motion) into a caption card 8px in from the screen edges: perforated rule, caption pane, a row of 34px step marks, then three equal buttons plus a 68px mic (6px gaps). The card docks to the top (under the status bar) or the bottom (over the nav bar), whichever side is away from the target, and never overlaps the stamped area. Yes/no, name plates, places and the task grid open as a question sheet attached to the card; only the pickers put a stock scrim at 0.86 over the app. When a task finishes, the done postmark lands on the card, which folds back into the bubble after about 4 seconds or a tap outside; a mismatch or blocked screen keeps it open with मदद pulsing. The reminder takes over the whole app area under the status bar. The desktop bezel carries a volume rocker and a power key: a short press on the rocker changes the volume (with a dark Android volume toast), and a 3-second hold (standing in for both keys held, Android's accessibility shortcut) opens Saathi, showing a dark toast with a white hold-progress ring.

Spacing is tight and even: 6 to 8px between controls, 10 to 12px inside tray stacks, a 10px gutter in the card, 22px vertical padding per panel section.

## Elevation & Depth

Mostly flat paper: depth comes from stock versus pane, hairlines and perforations. Soft, downward-falling shadows mark only things that physically sit above the page: the device, the judge panel and reminder card, the floating bubble and caption card, the mic, and the postmark tag.

### Shadow Vocabulary
- **Lift** (`box-shadow: 0 14px 34px -18px rgb(0 0 0 / 0.45), 0 2px 6px -2px rgb(0 0 0 / 0.18)`): the judge panel and reminder card. Removed on phones.
- **Floating** (bubble `0 12px 24px -10px rgb(0 0 0 / 0.6), 0 2px 6px rgb(0 0 0 / 0.25)`; card `0 18px 40px -16px rgb(0 0 0 / 0.55), 0 3px 10px rgb(0 0 0 / 0.22)`): the overlay floating above another app.
- **Mic** (`box-shadow: 0 8px 16px -6px rgb(0 0 0 / 0.55), 0 2px 4px rgb(0 0 0 / 0.25)`): the only raised button.
- **Device** (`box-shadow: 0 30px 60px -28px rgb(0 0 0 / 0.55), 0 3px 8px rgb(0 0 0 / 0.25)`): the phone bezel on desktop only.

### Named Rules
**The Paper Rule.** Pane buttons and plates are flat with a 2px ink border. Shadows are soft and blurred, never hard offset blocks.

## Shapes

Rounded but firm: 6px on the caption pane, 8px on setup fields and the reminder card, 10px on card and panel buttons, 12px on tray controls, 14px on the panel, 16px on the caption card and the OS toasts, full circles for the bubble, mic, step marks, name-plate initials and postmarks. Borders are 2px solid ink on every pressable pane and 1px ink-line on containers. The perforation is a row of 1.5 to 1.7px violet dots on an 11px pitch, 6px tall, along the top edge of the caption card and each panel section. Postmark geometry recurs everywhere: dashed circle (step to do), solid ring with a centre dot (current step), 5px double ring (done step, done stamp, reminder seal, यहाँ tag), each stamp tilted -11 to -12 degrees.

## Components

### Buttons
- **Shape:** gently rounded (10px card and panel buttons, 12px trays), 2px ink border.
- **Primary (caption card):** रुको and फिर से are pane buttons with ink text, 60px tall, icon stacked over a 24px/700 label.
- **Help:** मदद fills post red with white text; on hover post-deep. When offered it pulses a 4px post outline (offset 3 to 8px; static under reduced motion).
- **Affirmative:** हाँ, ले ली, save and send fill ink with pane text; hover ink-hover.
- **Hover / Focus:** pane buttons fill stock-soft on hover and drop 1px on press. Focus is a 3px ink outline offset 3px.

### Mic
A 68px post-red circle with a 30px mic icon (its "बोलिए" label is for screen readers); the idle bubble is the same 68px red circle. While listening it deepens to post-deep and a 4px red ring expands and fades from it (1.3s); under reduced motion the ring is static and 6px.

### Caption Pane
Pane with a 1px ink-line border, 28px ink text (26px for an overlong line), fixed height, scrolling internally. The current sentence is 800. When a task finishes, the 102px "हो गया" done stamp floats into its top-right corner and the text wraps round it.

### Postmark Ring (signature)
A 4px violet ring around the exact target control, a 5px stock gap, then a 3px violet outer ring, with radius following the target. A 72px pane disc with a violet double border and "यहाँ" sits on it, tilted. It stamps in over 220ms (scale 1.12 to 1, blur and opacity settling, ink darkening then easing to violet). Under reduced motion it appears static with a 6px ring.

### Step Marks
34px circles in a row under the caption: dashed violet for to-do, solid violet ring with a centre dot for now, violet double ring with a tick on pane for done.

### Name Plates
Every contact and place is a fixed plate: 54px ink disc with the initial (or an icon for places), name at 26px/800, relation at 500, 76px minimum height, pane with 2px ink border.

### Inputs / Fields
- **Style:** white field, 2px ink border, 8 to 12px radius, 48 to 64px tall, 700 weight text; placeholder in translucent ink at 500.
- **Focus:** the global 3px ink outline.
- **Error:** 14px/800 post-red text under the form.

### Navigation
Judge panel tabs: 50px tall, 18px/700, sitting on a 2px ink baseline; the selected tab fills ink with pane text and a 10px top radius. The language switch is a segmented ink-framed group whose pressed half fills ink.

## Do's and Don'ts

### Do:
- **Do** write every Saathi-layer and panel line in ink (#0F1E3A) on pane or stock; rank with weight 800 versus 700 versus 500.
- **Do** keep post red (#C8102E) on the mic and मदद only, and violet (#5B3A8C) on guidance marks only.
- **Do** divide letter layers with the violet perforated dot rule.
- **Do** give every Saathi-layer control at least 56px of height (card buttons 60px, mic and bubble 68px, yes/no 80px).
- **Do** pair every violet cue with a shape (ring, dashed circle, double ring, tick) and give every motion a static reduced-motion form.
- **Do** keep mock apps in their own neutral grey Android palette.

### Don't:
- **Don't** build the Saathi layer as a white Material sheet with a blue FAB and a blue pulse ring.
- **Don't** use grey or tinted text in the Saathi layer or the panel.
- **Don't** change the caption pane's size or position between steps.
- **Don't** use emoji or icon-font glyphs; use the authored 24px line icons.
- **Don't** add hard offset shadows; elevation is soft and falls downward.
