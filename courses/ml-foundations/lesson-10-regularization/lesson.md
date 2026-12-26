# Lesson 10: Regularization: Ridge, Lasso and Elastic-Net

Goal: Stop a flexible model from overfitting by charging it a price for large weights.
Module: ML Foundations

## Step 1: Concept
### The idea
**Why big weights are a warning**
An overfit curve needs huge weights to wiggle through every point. A model with smaller weights is smoother and generalizes better.

**The penalty**
Regularization adds a second term to the loss. The model must now both fit the data and keep its weights small. The strength of the penalty is a number α that we choose.

**Our test case**
We go back to the degree 7 curve of lesson 9 that memorized 8 houses: training MSE 0.0, test MSE about 812.7.

### Ridge: penalize squares
**The loss**
Ridge loss = sum of squared errors + α × Σ w². Big weights are punished heavily because they are squared.

**Effect**
Ridge shrinks all weights toward zero but rarely makes any exactly zero. The curve becomes smoother.

**The strength α**
With α = 0 there is no penalty, and we get the overfit curve back. As α grows the weights shrink and the curve flattens. Too large an α makes the model too simple.

### Lasso: penalize absolute values
**The loss**
Lasso loss = sum of squared errors + α × Σ |w|. The bars | | mean take the value without its sign.

**Effect**
Lasso can push weights to exactly zero, which removes a feature completely. On our 7 curve terms, Lasso with its α = 0.5 keeps 1 non-zero weight.

**Use**
Lasso is useful when you suspect that many features are useless, because it selects features for you.

### Elastic-Net: both
**The loss**
Elastic-Net loss = sum of squared errors + α × (a mix of Σ |w| and Σ w²). A second setting says how much of each to use.

**When to use**
It is a good default when features are correlated, where Lasso alone can be unstable. With a 50-50 mix at α = 0.5, Elastic-Net keeps 4 non-zero weights here.

### Choosing α
**What we see**
As α grows from 0, the training error keeps rising, while the test error first falls sharply and then rises again if α is too big.

**The best here**
Among the values tried, α = 0.01 gives the lowest test MSE, 4.8.

**Not by guessing**
We should not tune α on the final test set. Lesson 11 shows how to choose it with cross-validation.

### Where it is used
**In practice**
- Linear and logistic regression have a built-in α setting
- Neural networks use a related idea called weight decay
- More data is the other cure for overfitting; regularization helps when data is scarce

## Step 2: Math
### Formulas
**Ridge**
Loss = SSE + α × Σ wⱼ²

**Lasso**
Loss = SSE + α × Σ |wⱼ|

**Elastic-Net**
Loss = SSE + α × (r × Σ |wⱼ| + (1 − r) × Σ wⱼ²), where r is the mix between 0 and 1

**How to read them**
- Compute the usual error term SSE
- Compute the penalty on the weights
- Multiply the penalty by α and add

**A note**
Libraries scale α slightly differently (some divide the error term by n), so α values are not comparable between methods.

### Symbol guide
**Symbols**
- w = weight. One parameter of the model. Our curve has 7 weights
- Σ w² = sum of squared weights. Square each weight and add. For 3, −2 and 0.5: 9 + 4 + 0.25 = 13.25
- Σ |w| = sum of absolute weights. Drop the signs and add. For 3, −2 and 0.5: 3 + 2 + 0.5 = 5.5
- α = regularization strength (read as: alpha). How much we charge for weight size. Here α = 2
- SSE = sum of squared errors. Σ (y − ŷ)², the MSE without dividing by n. Here SSE = 40
- | | = absolute value. The number without its sign. |−2| = 2

### Worked penalty
**Ridge**
- Σ w² = 9 + 4 + 0.25 = 13.25
- α × 13.25 = 2 × 13.25 = 26.5
- Loss = 40 + 26.5 = 66.5

**Lasso**
- Σ |w| = 3 + 2 + 0.5 = 5.5
- α × 5.5 = 2 × 5.5 = 11
- Loss = 40 + 11 = 51

**Meaning**
Both losses are bigger than 40 because of the penalty. The optimizer lowers the loss by also making the weights smaller.

### Ridge on our degree 7 curve
**Reading the table**
- With α = 0 the weights are huge and the test MSE is large
- A moderate α shrinks the weights and cuts the test MSE
- A very large α pushes the curve flat and the errors grow again

**Weight size**
The column Σ w² is the sum of the squared weights. It falls steadily as α grows.

## Step 3: Questions and Answers
**Question 1:** Weights are 1, −2 and 2. What is Σ w²?
A) 1  B) 9  C) 5  D) −1
**Answer: B.** 1 + 4 + 4 = 9.

**Question 2:** Which method can set weights exactly to zero?
A) Ridge  B) Lasso  C) Neither  D) Both always
**Answer: B.** Lasso's absolute-value penalty zeros weights.

**Question 3:** What happens if α is much too large?
A) The model overfits  B) The model becomes too simple  C) Nothing changes  D) The loss becomes zero
**Answer: B.** A huge penalty flattens the model, which underfits.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, start a new notebook, paste this into one cell and press run. Or skip it and go to the next lesson.

```python
import numpy as np
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.preprocessing import PolynomialFeatures

x_train = np.array([6, 9, 11, 14, 16, 19, 22, 25])
y_train = np.array([30, 30, 47, 46, 61, 59, 78, 80])
x_test = np.array([7.5, 12.5, 17.5, 23.5])
y_test = np.array([28, 50, 56, 82])

scale = lambda x: ((x - 15) / 10).reshape(-1, 1)
poly = PolynomialFeatures(7, include_bias=False)
F_train, F_test = poly.fit_transform(scale(x_train)), poly.transform(scale(x_test))

for alpha in [0, 0.01, 0.1, 1, 10]:
    model = LinearRegression() if alpha == 0 else Ridge(alpha=alpha)
    model.fit(F_train, y_train)
    train = ((y_train - np.round(model.predict(F_train), 1)) ** 2).mean()
    test = ((y_test - np.round(model.predict(F_test), 1)) ** 2).mean()
    print("alpha", alpha, "weights squared:", round((model.coef_ ** 2).sum(), 2), "train:", round(train, 1), "test:", round(test, 1))
```
