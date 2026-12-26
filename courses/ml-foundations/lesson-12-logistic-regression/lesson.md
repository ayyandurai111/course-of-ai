# Lesson 12: Logistic Regression

Goal: Predict a yes or no outcome by turning a score into a probability between 0 and 1.
Module: ML Foundations

## Step 1: Concept
### A yes or no question
**The data**
An online shop records for 12 visitors the hours they spent on the site and whether they bought (1) or not (0).

**A new kind of label**
The label is no longer a number on a scale but a category with two values. Predicting such a label is binary classification.

**The wish**
We want a model that says how likely a visitor is to buy, from the hours spent.

### Why a straight line fails
**The trouble**
A straight line keeps going. For a long enough visit it predicts a probability above 1, and for a very short visit a negative one.

**What we need**
We need a smooth curve that stays between 0 and 1 and rises as the visit gets longer.

### The score
**Linear score**
The model computes z = w × x + b, exactly as in lesson 4. Here the fitted values are w = 1.19 and b = −3.85.

**Meaning**
A large positive z means a very likely purchase, a large negative z a very unlikely one, and z = 0 means a coin toss.

### The sigmoid squeezes z into 0 to 1
**The function**
σ(z) = 1 ÷ (1 + e^(−z)). Here e is the number 2.718…. It maps every z to a number strictly between 0 and 1.

**Its shape**
- For a very negative z the result is close to 0
- For z = 0 the result is exactly 0.5
- For a very positive z the result is close to 1

**The fitted curve**
Drawn over the data, the curve rises smoothly from near 0 to near 1.

### Probability and the threshold
**Threshold**
The usual threshold is 0.5: predict buy when the probability is above 0.5, otherwise no buy.

**The boundary**
The probability is 0.5 exactly when z = 0, that is when x = −b ÷ w = 3.85 ÷ 1.19 = 3.24 hours. Visits longer than 3.24 hours are predicted as a purchase.

**Not always 0.5**
A bank that wants to avoid risky loans may use a stricter threshold. Lesson 13 shows how to choose one.

### Where it is used
**Uses**
- Will a customer leave (churn)?
- Is this payment fraud?
- Will a loan be repaid?

**Despite the name**
It is used for classification, not regression. The name comes from the logistic (sigmoid) curve.

## Step 2: Math
### Formulas
**Score**
z = w × x + b

**Probability**
p = σ(z) = 1 ÷ (1 + e^(−z))

**Decision**
predict yes if p > 0.5, which means z > 0

**How to read it**
- Compute z
- Compute e^(−z)
- Add 1
- Divide 1 by the result

### Symbol guide
**Symbols**
- x = feature. Hours on the site. For a visitor x = 3
- w = weight. The slope of the score. Here w = 1.19
- b = intercept. The constant of the score. Here b = −3.85
- z = score. w × x + b. For x = 3: z = −0.28
- e = Euler's number (read as: e). A constant, about 2.718. e^(−z) means e raised to the power minus z
- σ(z) = sigmoid (read as: sigma of z). 1 ÷ (1 + e^(−z)). For x = 3 it is 0.43
- p = probability. The model's chance of a yes, between 0 and 1

### Worked probabilities
**Visitor of 1 hour**
- z = 1.19 × 1 + (−3.85) = −2.66
- e^(−z) = e^(2.66) = 14.296
- 1 + 14.296 = 15.296
- p = 1 ÷ 15.296 = 0.065, so no purchase

**Visitor of 3 hours**
- z = 1.19 × 3 + (−3.85) = −0.28
- e^(−z) = 1.323
- 1 + 1.323 = 2.323
- p = 1 ÷ 2.323 = 0.43

**Visitor of 5 hours**
- z = 1.19 × 5 + (−3.85) = 2.1
- e^(−z) = 0.122
- 1 + 0.122 = 1.122
- p = 1 ÷ 1.122 = 0.891, so purchase

## Step 3: Questions and Answers
**Question 1:** What is σ(0)?
A) 0  B) 0.5  C) 1  D) −1
**Answer: B.** 1 ÷ (1 + e⁰) = 1 ÷ 2 = 0.5.

**Question 2:** Why use the sigmoid instead of a straight line for probabilities?
A) It is faster  B) It stays between 0 and 1  C) It has no parameters  D) It removes noise
**Answer: B.** A probability must lie between 0 and 1.

**Question 3:** A model gives p = 0.8 with a threshold of 0.5. What does it predict?
A) No  B) Yes  C) Unsure  D) Error
**Answer: B.** 0.8 is above 0.5, so it predicts yes.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, start a new notebook, paste this into one cell and press run. Or skip it and go to the next lesson.

```python
import math

w, b = 1.19, -3.85      # fitted weight and intercept of the lesson

def probability(hours):
    z = round(w * hours + b, 2)           # the score
    e = round(math.exp(-z), 3)            # e to the power minus z
    return z, e, round(1 / round(1 + e, 3), 3)

for hours in [1, 3, 5]:
    z, e, p = probability(hours)
    print(hours, "hours: z =", z, "e^(-z) =", e, "p =", p, "->", "buy" if p > 0.5 else "no buy")
```
