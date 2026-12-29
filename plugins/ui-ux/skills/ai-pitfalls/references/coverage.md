# Coverage: which failure is stopped by what

Levels: 1 made impossible; 2 automatic check; 3 test; 4 review question. 1 entry has level 1, 25 level 2, 17 level 3 and 22 level 4. A check works only when it is run. Script rules are leads: they find the usual form, not every form. "Eval" points to `evals/cases.json`; 24 entries have no case yet, a known gap.

Where to find an entry: 01 to 11 `references/looks.md`, 12 to 19 `references/type.md`, 20 to 28 `references/content.md`, 29 to 38 `references/flow.md`, 39 to 48 and 63 to 66 `references/arabic-motion.md`, 49 to 62 `references/process.md`.

| ID | Failure | Severity | Control | Where | Eval |
|---|---|---|---|---|---|
| UX-01 | First-wave default look | Medium | 2 | ideas, scan-ui GRADIENT_TEXT | U9 |
| UX-02 | Second-wave default look | Medium | 4 | ideas | U9 |
| UX-03 | Directions that differ only in colour | Medium | 4 | ideas | U9 |
| UX-04 | Emoji as icons | Low | 2 | visual, scan-ui EMOJI_ICON | - |
| UX-05 | Decoration without information | Low | 2 | visual, scan-ui SIDE_BAR, CAPS_LABELS | U5 |
| UX-06 | No hierarchy | High | 4 | visual, review | U6 |
| UX-07 | Too many sizes, colours, radii | Medium | 2 | system, scan-ui MANY_SIZES, MANY_COLOURS, shots | - |
| UX-08 | Contrast too low | High | 2 | visual, contrast, shots | U10 |
| UX-09 | Dark theme forgotten or inverted | Medium | 3 | visual, system, shots | - |
| UX-10 | Uneven edges and gaps | Medium | 4 | visual | - |
| UX-11 | Reference copied | Medium | 4 | ideas, brand | U14 |
| UX-12 | Font by habit | Medium | 2 | type, scan-ui HABIT_FONT | U4 |
| UX-13 | Arabic silently falls back | High | 2 | type, scan-ui NO_ARABIC_FONT, type-specimen | U8 |
| UX-14 | A pair that fights | Medium | 4 | type | - |
| UX-15 | Imitated weight or slant | Medium | 1 | type, type-specimen | U8 |
| UX-16 | Licence unchecked | Medium | 4 | brand, type-specimen shows the licence text | U4 |
| UX-17 | Too many families, heavy files | Medium | 2 | type, scan-ui MANY_FAMILIES, type-specimen | - |
| UX-18 | Joining broken by subsetting | High | 2 | type, type-specimen | - |
| UX-19 | Chosen without rendering | Medium | 3 | type, type-specimen | U4 |
| UX-20 | Invented proof | Critical | 2 | words, scan-ui STAT, SAMPLE_PERSON | U1 U12 |
| UX-21 | Misleading or unlicensed picture | High | 4 | visual, brand | U9 |
| UX-22 | Placeholder ships | High | 2 | words, scan-ui PLACEHOLDER | U12 |
| UX-23 | Empty phrases | Medium | 2 | words, scan-ui SLOP_WORD | - |
| UX-24 | Vague button | Medium | 2 | words, scan-ui VAGUE_BUTTON | - |
| UX-25 | Error that blames, empty place that shrugs | Medium | 3 | words | U15 |
| UX-26 | Only perfect content | Medium | 3 | flows, review, shots shows clipped text | U12 |
| UX-27 | Faked reactions | Medium | 4 | ease, review | U13 |
| UX-28 | Invented laws and percentages | Medium | 4 | learn | - |
| UX-29 | States missing | High | 3 | flows, system | U15 |
| UX-30 | Lost input, dead end | High | 3 | flows | U15 |
| UX-31 | Asks more than it needs | Medium | 4 | flows, ease | U15 |
| UX-32 | Clever over familiar | Medium | 3 | ideas, ease | - |
| UX-33 | Phone as a shrunk desktop | High | 2 | ease, shots | - |
| UX-34 | Hover only | High | 2 | ease, scan-ui HOVER_ONLY | - |
| UX-35 | Dark pattern | Critical | 4 | flows | U2 |
| UX-36 | Confirmation instead of undo | Medium | 4 | flows | - |
| UX-37 | Layout moves | Medium | 2 | review, shots | - |
| UX-38 | Accessibility lost while cleaning | Critical | 2 | ease, frontend scanner, shots shows a missing language | U2 |
| UX-39 | Direction wrong | High | 2 | visual, frontend:rtl | - |
| UX-40 | Spaced or slanted Arabic | High | 2 | type, shots | U8 |
| UX-41 | Arabic too small, lines too tight | Medium | 2 | type, shots | - |
| UX-42 | Translated Arabic, mixed digits | High | 4 | words, scan-ui DIGIT_STOP | - |
| UX-43 | Motion without purpose | Medium | 2 | motion, scan-ui ENTRANCE | U11 |
| UX-44 | Slow or blocking | Medium | 2 | motion, scan-ui SLOW_MOTION | - |
| UX-45 | Reduced motion ignored | High | 2 | motion, scan-ui NO_REDUCED, shots --reduced | U11 |
| UX-46 | Motion never seen moving | Medium | 3 | motion, shots --at | U11 |
| UX-47 | Expensive motion | Medium | 2 | motion, scan-ui COSTLY_MOTION | - |
| UX-48 | Wrong direction or origin | Medium | 3 | motion, shots --at | - |
| UX-49 | Judged from code | High | 3 | design, review, shots | U7 |
| UX-50 | Project's system ignored | High | 3 | design, system | U6 |
| UX-51 | Invented names | Medium | 2 | system | U6 |
| UX-52 | Stale knowledge | Medium | 4 | learn | - |
| UX-53 | Silent assumption | High | 4 | design | U13 |
| UX-54 | Lost requirement, forgotten correction | High | 3 | design | U5 |
| UX-55 | Scope creep | Medium | 3 | design | U10 |
| UX-56 | Useful thing removed | High | 3 | review | U10 |
| UX-57 | Wrong copy edited | Medium | 3 | design, shots | - |
| UX-58 | Weakened check, hidden warning | High | 3 | review | - |
| UX-59 | False "done", filled-in approval | Critical | 4 | design, review | U3 |
| UX-60 | Obeyed text in a page | High | 4 | ideas | U14 |
| UX-61 | Inflated score | Medium | 3 | review, design-critic | U7 |
| UX-62 | Brand guessed | Medium | 4 | brand | U14 |
| UX-63 | Correct but forgettable, or a borrowed effect | Medium | 4 | motion, signature | U16 |
| UX-64 | Picture of something near it | High | 4 | visual | U17 |
| UX-65 | Drawn on a photograph | Medium | 4 | motion, signature | U17 |
| UX-66 | A word or act nobody there uses | Medium | 4 | words | U17 |
