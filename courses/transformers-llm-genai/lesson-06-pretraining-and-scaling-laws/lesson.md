# Lesson 6: Pretraining and Scaling Laws

Goal: Read a scaling curve.
Module: Language models

## Step 1: Concept
### Pretraining
Pretraining trains a model on a very large amount of text to predict the next token. No person labels the data, because the next token is already in the text.

### Scaling laws
Experiments show that loss falls in a fairly regular way as models, data and computation grow. The curve is close to a power law, which lets teams estimate results from small runs.

### Diminishing returns
In our made-up curve the model must grow 16 times to halve the loss. Sizes 1, 16, 256 and 4096 million give losses 8, 4, 2 and 1.

### Balance data and size
For a fixed computing budget, model size and training data must grow together. A base model continues text and needs further training to follow instructions well.

### Where it is used
Scaling estimates are used to plan training budgets before a large run.

## Step 2: Math
### Formula
L = a × N^(−b). Raise the size to a negative power and multiply by a constant. Real fits also include a floor that loss cannot go below. If you already know this formula, you can move on.

### Formula explanation
- **L** = loss. How wrong the model is on new text. It falls as the model grows: 4 at N = 16 million parameters
- **a** = starting constant. Sets the loss of the smallest model. Here a = 8, so L = 8 at N = 1
- **N** = model size. The number of parameters, in millions. The lesson uses 1, 16, 256 and 4,096
- **b** = scaling exponent. How fast the loss falls as the model grows. Here b = 0.25, so every 16 times more parameters halves the loss
- **^** = power. Raise a number to an exponent. A negative exponent divides: 16^(−0.25) = 1 ÷ 16^0.25 = 1 ÷ 2 = 0.5

### Four sizes
- 1^(−0.25) = 1, so L = 8
- 16^(−0.25) = 0.5, so L = 4
- 256^(−0.25) = 0.25, so L = 2
- 4096^(−0.25) = 0.125, so L = 1
- These constants are made up to keep the arithmetic simple

## Step 3: Questions and answers
**Question 1:** Where do pretraining targets come from?
A) Users  B) Human labels  C) The text itself  D) A database
**Answer: C.** The next token is the target.

**Question 2:** In our curve, size 16 million gives loss
A) 2  B) 1  C) 8  D) 4
**Answer: D.** 8 × 16 to the power −0.25 = 4.

**Question 3:** A base model mainly
A) continues text  B) sorts tables  C) stores files  D) follows instructions
**Answer: A.** Instruction following comes from later training.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import math

a, b = 8, 0.25                                   # illustrative constants, not real measurements
sizes = (1, 16, 256, 4096)                       # millions of parameters

losses = {}
for n in sizes:
    losses[n] = a * n ** -b                      # L = a * N^(-b)
    print("N =", n, "million -> loss", round(losses[n], 3))

# Every 16 times more parameters halves the loss: this is a straight line on a log-log plot
print("ratio of neighbouring losses:", [round(losses[sizes[i]] / losses[sizes[i + 1]], 2) for i in range(3)])

# Recover the exponent from two points: b = -ln(L2 / L1) / ln(N2 / N1)
print("exponent from the data:", round(-math.log(losses[16] / losses[1]) / math.log(16 / 1), 2))
```
