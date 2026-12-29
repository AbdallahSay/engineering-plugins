# Prototypes to compare

A prototype answers a question. Write the question first; it decides how rough the work may be.

| Question | Enough |
|---|---|
| Which direction? | One screen each, real content, still |
| Is the order understood? | Grey boxes with real words |
| Does the movement help? | One control that works |
| Will it hold real data? | The worst record, not the best |

## Rules

- Same content, same size, same state for each version. Otherwise you compare content.
- Real text from `page-copy` or from the user. Mark gaps as "text missing". No invented facts, not even for a mock-up: they survive.
- One self-contained file for each version, outside the project's source, unless the project has a place for it.
- Placeholders for photos say so in the picture: "photo of the dish, 4:3".
- Name what is fake: "the total is fixed text".
- Don't add a switcher, notes or arrows inside the design. Compare the pictures side by side.

## Compare

1. Render all with one command: `shots.mjs a.html b.html c.html --out <new folder> --sizes phone,laptop`.
2. Look at each for five seconds. Write down what stayed.
3. Do the task in each. Count steps.
4. Put the worst content into each: longest name, no picture, one item, eighty items.
5. Recommend one, with what it does worst.

## Afterwards

- Keep the pictures and the reason. Delete the losing code, with the user's agreement if it lies in their project.
- A prototype isn't the first version of the product. Its shortcuts, missing states and fixed numbers don't move over. Hand the decisions to `frontend`, not the file.
