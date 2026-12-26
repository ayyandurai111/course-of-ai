# Lesson 7: Many Features and Polynomial Regression

Goal: Predict from more than one feature, and bend a line into a curve by adding squared terms.
Module: ML Foundations

## Step 1: Concept
### More than one feature
**Why add features**
A house price depends on the size, but also on the age of the house, the area, the floor and more. Adding a useful feature gives the model more to work with.

**The new table**
Here each house has two features: its size and its age in years. The label is still the price.

### One weight per feature
**The model**
With two features the model is: prediction = w₁ × size + w₂ × age + b. There is one weight for each feature and one intercept b.

**Fitted values**
For these houses the best weights are w₁ = 2.57, w₂ = −0.25 and b = 18.51.

**Reading the weights**
- w₁ = 2.57: each extra 100 square feet adds about 2.57 lakh, with the age kept the same
- w₂ = −0.25: each extra year of age changes the price by −0.25 lakh, with the size kept the same

### Predicting with two features
**A new house**
A house of size 20 and age 10: prediction = 2.57 × 20 + (−0.25) × 10 + 18.51 = 51.4 + (−2.5) + 18.51 = 67.41 lakh.

**The sign of a weight**
A negative weight, like the one for age, means the prediction goes down as that feature goes up. That agrees with common sense: older houses cost less.

### When a line is not enough
**A curved pattern**
In another market the price grows quickly for small houses and more slowly for large ones. The points curve, and no straight line follows them.

**The straight line**
The best straight line leaves a systematic gap: it is too high at both ends and too low in the middle.

### Adding x² as a new feature
**New feature**
Create a new column that holds the size squared. The model now has two features, x and x², and is still a linear model in its weights.

**The curve model**
prediction = w₁ × x + w₂ × x² + b. This is polynomial regression of degree 2. Because x² grows faster than x, the line bends.

**Degree**
Degree 3 would add x³, and so on. A higher degree bends more, but too much bending causes overfitting, the topic of lesson 9.

### Line versus curve
**Compare**
The training MSE of the straight line is 17.15. For the degree 2 curve it is 2.17.

**Where it is used**
Several features and polynomial terms are used for pricing, demand forecasts and any problem where more than one thing matters.

## Step 2: Math
### Formulas
**Many features**
prediction = w₁x₁ + w₂x₂ + … + b = Σ wⱼxⱼ + b

**Polynomial of degree 2**
prediction = w₁x + w₂x² + b

**How to read it**
- Multiply every feature by its weight
- Add the products
- Add b

### Symbol guide
**Symbols**
- x₁, x₂ = features (read as: x-one, x-two). Different features of one house. x₁ = size = 20, x₂ = age = 10
- w₁, w₂ = weights (read as: w-one, w-two). One weight per feature. w₁ = 2.57, w₂ = −0.25
- b = intercept. The constant added at the end. b = 18.51
- j = index. Which feature we mean: j = 1 is the size, j = 2 is the age
- Σ = summation (read as: sigma). Add up the terms for j from 1 to the number of features
- x² = square of x (read as: x squared). x multiplied by itself. For size 20: 20 × 20 = 400

### Worked prediction and curve
**Prediction by hand**
- Features: size 20, age 10
- w₁ × x₁ = 2.57 × 20 = 51.4
- w₂ × x₂ = −0.25 × 10 = −2.5
- Add b: 51.4 + (−2.5) + 18.51 = 67.41

**The squared column**
For the curve model every house gets one extra column, x². For size 6 it is 36, for size 9 it is 81, for size 11 it is 121 and for size 14 it is 196.

**Errors**
On the curved data the line has MSE 17.15 and the curve has MSE 2.17, computed as in lesson 5.

## Step 3: Questions and Answers
**Question 1:** A model is: prediction = 2 × x₁ + 3 × x₂ + 1. For x₁ = 4 and x₂ = 5 what is the prediction?
A) 15  B) 24  C) 21  D) 9
**Answer: B.** 2 × 4 + 3 × 5 + 1 = 8 + 15 + 1 = 24.

**Question 2:** What does a negative weight mean?
A) The feature is ignored  B) The prediction falls as the feature grows  C) The model is broken  D) The intercept is negative
**Answer: B.** Negative weight: bigger feature, smaller prediction.

**Question 3:** Why add an x² feature?
A) To make the data smaller  B) To let the model bend  C) To remove the intercept  D) To add more houses
**Answer: B.** x² lets a linear model fit a curve.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, start a new notebook, paste this into one cell and press run. Or skip it and go to the next lesson.

```python
import numpy as np

size = np.array([6, 9, 11, 14, 16, 19, 22, 25])
age = np.array([20, 5, 15, 8, 12, 3, 10, 6])
price = np.array([28, 41, 44, 51, 57, 67, 74, 80])

# Two features: size and age, plus a column of ones for the intercept b
A = np.c_[size, age, np.ones(len(size))]
(w1, w2, b), *_ = np.linalg.lstsq(A, price, rcond=None)
w1, w2, b = round(w1, 2), round(w2, 2), round(b, 2)
print("w1:", w1, "w2:", w2, "b:", b)
print("prediction for size 20, age 10:", round(w1 * 20 + w2 * 10 + b, 2))

# Polynomial: a curve through curved data
price_curved = np.array([51, 63, 75, 88, 92, 103, 106, 113])
for degree in [1, 2]:
    coef = np.polyfit(size, price_curved, degree)
    pred = np.round(np.polyval(coef, size), 1)
    print("degree", degree, "MSE:", round(((price_curved - pred) ** 2).mean(), 2))
```
