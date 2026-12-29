# Looks

Each entry: what AI does, why it looks right, how it breaks. **Find** it, **write** this instead, **basis**, **control** level (1 impossible, 2 automatic check, 3 test, 4 review question).

**UX-01 First-wave default look.** Gradient headline, purple glow, three icon cards. It looks right because most training pages look so. It breaks recognition: any name would fit. **Find** `GRADIENT_TEXT`; hide the logo and ask whose page it is. **Write** the default down, then a structure from the subject. **Basis** [Krebs 2026](https://www.adriankrebs.ch/blog/design-slop/), plus judgement. **Control 2** for the pattern, eye for the rest.

**UX-02 Second-wave default look.** Cream, serif and terracotta, or black with one acid colour. It looks chosen, because it isn't purple. It is the next template. **Find** compare the plan with `ui-ux:ideas`, default looks. **Write** colours and type with a source in the subject. **Basis** judgement; [Creative Bloq 2026](https://www.creativebloq.com/design/fonts-typography/why-ai-brands-are-obsessed-with-serif-fonts) for serifs. **Control 4**: fashion changes faster than a rule.

**UX-03 Directions that differ only in colour.** Three options, one layout. It looks like choice. The user chooses between paints and returns unhappy. **Find** view them in grey: same page? **Write** different order, first element or action. **Basis** [parallel design, NN/g](https://www.nngroup.com/articles/parallel-and-iterative-design/). **Control 4**: only a look can tell structure from surface.

**UX-04 Emoji as icons.** ✨ and 🚀 before titles. Quick and colourful. They change with each system, are read aloud, and look unfinished. **Find** `EMOJI_ICON`. **Write** the project's icons, or only words. **Basis** judgement. **Control 2**.

**UX-05 Decoration without information.** Side bars, small capital labels, badges, blobs. It fills space, so the page looks designed. It competes with content. **Find** `SIDE_BAR`, `CAPS_LABELS`; delete it and see if anything is lost. **Write** space and rank. **Basis** judgement. **Control 2** for the listed forms.

**UX-06 No hierarchy.** Everything is medium, or five things are loud. Each part looks fine alone. The eye finds no start. **Find** shrink and blur the picture. **Write** one level 1, few level 2. **Basis** [visual principles, NN/g](https://www.nngroup.com/articles/principles-visual-design/). **Control 4**: importance is meaning, not measure.

**UX-07 Too many sizes, colours, radii.** Each screen adds its own values. Every one looks good where it was made. Together they look careless. **Find** `MANY_SIZES`, `MANY_COLOURS`; `shots.mjs` counts sizes on a page. **Write** tokens by role. **Basis** judgement. **Control 2**.

**UX-08 Contrast too low.** Light grey text is "elegant" on a good monitor. In sunlight and with older eyes it is gone. **Find** `contrast.mjs`, `shots.mjs`. **Write** the nearest shade that passes. **Basis** [WCAG 2.2, 1.4.3 and 1.4.11](https://www.w3.org/TR/WCAG22/). **Control 2**; photos and gradients by eye.

**UX-09 Dark theme forgotten or inverted.** Only light was looked at. White boxes, lost shadows, vibrating colours. **Find** `shots.mjs` takes both and reports identical ones. **Write** chosen roles for dark, or say that there is none. **Basis** judgement. **Control 3**: somebody must open the picture.

**UX-10 Uneven edges and gaps.** 13 px here, 17 there. The code looks tidy, the screen doesn't. **Find** draw lines through starting edges on the picture. **Write** one scale, few edges, inner radius from outer. **Basis** judgement. **Control 4**: the measures are often legal, and only wrong together.

**UX-11 Reference copied.** "Like this site" becomes that site with another name. It pleases at once. It harms rights and identity. **Find** put both side by side. **Write** take proportion and order, and bring your own material. **Basis** copyright, and judgement. **Control 4**: likeness needs a person.
