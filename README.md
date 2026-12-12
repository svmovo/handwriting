# Text → handwriting

A static, browser-only handwriting generator. Paste text, pick a hand, ink and paper, then
download the page as an image or a PDF. Arabic and English are both supported, and they can
share a page.

No backend, no build step, no accounts, no network calls. Everything runs in the browser.

## Run it

Open `index.html` directly, or serve the folder:

    python3 -m http.server 8000

Then visit http://localhost:8000. Deploying is just uploading this folder to any static host.

## What it does

- **Text**: title (optional) + body, with automatic word wrap and pagination across A4, Letter
  or A5 pages.
- **Hands**: 7 Latin handwriting faces and 3 Arabic ones. You can also upload your own
  handwriting font (TTF/OTF/WOFF); it is loaded with the browser's FontFace API and never leaves
  the device.
- **Arabic**: set in Aref Ruqaa (ruq'ah, the everyday Arabic handwriting script) and laid out
  right-to-left automatically, including mixed Arabic/English paragraphs, numbers and brackets.
- **Ink**: six presets plus a colour picker, with an ink-flow control that varies darkness
  letter by letter.
- **Paper**: plain, ruled, squared, dotted, notebook (rules + margin line + punch holes) and
  yellow pad; five paper tints; optional margin line, punch holes and page numbers.
- **Realism**: letter size randomness, per-letter rotation and vertical jitter, baseline wobble,
  slant, per-line drift, and a "new look, same text" shuffle that reseeds the randomness.
- **Export**: PDF (all pages, 200 dpi), PNG (current page), ZIP of every page as PNG.

## How the rendering works

`js/handwriting.js` is a small canvas engine:

- Text is wrapped and paginated in millimetres, then rendered at a chosen pixel density
  (about 2 px/mm on screen, 8 px/mm for export).
- Each line is split into bidi runs with a simplified UAX#9 pass (strong right/left, numbers,
  neutrals resolved by surrounding context). Runs are placed by measuring line prefixes, so
  embedded Latin words inside Arabic keep their own direction. Latin words are drawn letter by
  letter with jitter; Arabic words are drawn whole so the joining (shaping) survives.
- Ruled lines are drawn on the same baseline grid the text uses, so handwriting sits on the
  rule.
- The PDF is built by rendering each page to an image at 200 dpi and placing it in a jsPDF
  document. That keeps the PDF pixel-identical to the preview, at the cost of a larger file.

## Fonts

All bundled fonts are under the SIL Open Font License 1.1. Full licence texts are in
`fonts/licenses/` and listed in `licenses.html`.

- Latin: Caveat, Kalam, Patrick Hand, Indie Flower, Shadows Into Light Two, Architects Daughter,
  Gloria Hallelujah.
- Arabic: Aref Ruqaa (regular and bold), Playpen Sans Arabic.

Playpen Sans Arabic is a rounded marker-style face: it is clean and legible rather than a true
cursive hand. Aref Ruqaa is the one that reads as real Arabic handwriting.

## Notes and limits

- Export resolution is 200 dpi. Raise `state.dpi` in `js/app.js` if you need more (file size
  grows roughly with the square of the change).
- Settings, including an uploaded font, are saved in `localStorage`.
- The PDF contains page images, not selectable text.
- Bundled: jsPDF 2.5.2 and JSZip 3.10.1 (both MIT), in `vendor/`.
