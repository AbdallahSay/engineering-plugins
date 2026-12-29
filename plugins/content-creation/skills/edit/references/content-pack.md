# The delivery: content-pack

One folder and one page. The user should decide without reading the history.

```
content-pack/
  content-pack.md          the page below
  pieces.md                final texts, ready to copy, without [C1] marks
  claims-and-rights.md     both tables
  media/                   final files: 01-price-change.mp4, 01-cover.png, 01.srt
  sources/                 HTML, script, version without captions
```

## Page

```
# Content pack: <name>
Item: content-pack · From: content-creation · To: marketing / <user> · Date: <YYYY-MM-DD>
Relies on: <brief, date> · <release or version>

## Pieces and versions
| piece | format, size, length | file | version | state |      states: draft / fix first / ready for approval
## Claims and sources
<IDs used in each piece; user statements not proved by a record; expiry dates>
## Rights and AI labels
<licences that need credit, and the exact credit line; consents; label: which switch on which platform, or why none>
## Checks and results
| check | on which file | result |    commands with their last line; who read; which images and frames were opened
## Needs from the user
1. <one decision or fact per line, with a proposal>
## Facts / ## Assumptions / ## Not checked / ## Open questions / ## Files
```

## Rules

- **States.** "Ready for approval" needs: all leads answered, every image opened, no blocking rights row, brief compared. "Approved" is written only by the user.
- **Marks.** Remove `[C1]` from the text and write `claims: C1, C2` in the head of the piece. Text for copying contains nothing that must not be published. Search for `[`, `{`, `TODO` afterwards.
- **Links** opened from the delivered text, not from the draft. Campaign parameters come from `marketing`.
- **Not checked** is never empty. Usual entries: sound not heard by the author; Gulf text not read by a native; preview in the app not seen; music licence confirmed only for one platform.
- **Several platforms**: one row for each version, not "same for all".
- A change after approval creates a new version, and approval starts again for that piece.
- Personal data: consent papers are named by file, not copied into the pack.

## Example of an honest checks part

| check | file | result |
|---|---|---|
| check-text | pieces.md | 1 lead: CC-10, two pieces open with a question. Kept: published three weeks apart |
| render | 01-cover.png | opened; brackets right; font Noto Sans Arabic |
| probe | 01-price-change.mp4 | 1080x1920, 18.4 s, −16.1 LUFS |
| captions | 01.srt | 0 leads against the script. **Not** compared with the sound |
| editor | pieces.md | "fix first": claim C3 stronger than its source; corrected; read again: ready |
| native reader | 02, Gulf text | not done → stays "draft" |

## When marketing sends it back

Take each point: corrected, or explained. Deliver a new version with a list of changes. Do not change other pieces on this occasion.
