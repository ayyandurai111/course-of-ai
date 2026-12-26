# Terms used across the ML courses

One name per idea, everywhere. These were checked against public sources (ML course notes, Microsoft Q&A, IBM, Baeldung, fast.ai and statistics references): `y` is the actual (true) value and `ŷ` is the model's prediction, never the other way round.

| Symbol or word | Use this | Notes |
|---|---|---|
| y | actual value | Introduce "ground truth", "target" and "label" once, where the idea first appears; afterwards write "actual value". |
| ŷ | predicted value | Read "y-hat". A model's output is a prediction. |
| y − ŷ | error | In regression also called residual. Some books write ŷ − y; the square is the same. |
| Loss | loss | Many sources use loss for one example and cost function for the average over all data, but the two words are often used as synonyms. In these courses: a single example's squared error is the loss; the average over all data is the cost function (MSE). In practice MSE is also called "loss". Say this once in the first lesson that uses it. |
| MSE | Mean Squared Error | Mean (average), Squared, Error. |
| Σ | summation | Read "sigma". With `i = 1` below and `n` above: i goes from 1 to n and every term is added. |
| n | number of samples | |
| i, yᵢ | index | Which example: y₂ is the actual value of the second example. |
| ² | square | A number multiplied by itself. |
| 1/n | mean | Divide by n. |

Add new terms here as each course introduces them, with one name each.
