# Pictures and detailed math

`lesson.md` stays the four-step master text; the pictures belong to `visual.json` only. Model page: `assets/example-overfitting-visual.json` (12 steps: model, fit, underfit, good fit, overfit, new data, error comparison, where used, train MSE worked, test MSE worked, formula, symbols).

## Important: what the project player can show today
The project player draws these pictures through the optional `viz` field of a step (`MlStage.tsx`, added together with this skill). It is used when the course category is `ml-dl-engineer` and **every** step of the lesson has a `viz`; otherwise the old box diagram is drawn. The box data (`N`, `E`, `on`, `ed`) is still required by the checker, so write a small valid box diagram too. If the project does not have `MlStage.tsx` yet, tell the user and write `viz` anyway only after they confirm it was added.

## Picture types

| Idea | Picture |
|---|---|
| model | input → model → prediction, with the data below |
| fit | scatter with a line moving from flat to fitted |
| underfit, good fit, overfit | the same scatter with each curve and its error bars |
| new data | hollow test points added to the same chart |
| comparison | grouped bars with numbers |
| decision ("where used") | cards: what you see → what to do |
| worked calculation | table: i, y, ŷ, y − ŷ, (y − ŷ)², with sum and division under it |
| symbols | one button per symbol, opening its explanation |

Other courses will also need trees, boundaries, networks and grids.

## Worked calculation

1. Step 1: every row's subtraction.
2. Step 2: every row's square.
3. Step 3: the full sum, all terms.
4. Step 4: the division and the result.
5. When two models are compared, show both.

Compute all numbers with code. Round predictions first (1 decimal), then calculate errors, squares and averages from the rounded values, so a learner who recalculates gets the same answer. Fit curves to the data for real; do not draw them by hand.

## Symbol lines

`symbol = one technical name. Meaning in English (reading, if Greek or a hat). Example with this lesson's numbers.`

- y = actual value. The true value. For house 1, y = 30
- ŷ = predicted value. The value the model guessed (read: y-hat). For house 1, ŷ = 27.6
- i = index. Which house it is, counting in order. y₂ = 30 means the true price of the second house
- Σ = summation (read: sigma). Add up all the values that follow. With i = 1 below and n above, let i run from 1 to n and add each one

Cover every symbol and lesson-specific word, including ², n, 1/n and ones such as degree or Gap.
