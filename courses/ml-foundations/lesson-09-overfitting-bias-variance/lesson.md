# Lesson 9: Overfitting, Underfitting and Bias-Variance

Goal: Tell a model that is too simple from one that memorizes, using the gap between its training and test error.
Module: ML Foundations

## Step 1: Concept
### Fit, and what can go wrong
**Fit**
Fitting a model means choosing its parameters so that it matches the training data. A model can match too little, about right, or too much.

**Our data**
We use the 8 training houses and the 4 test houses from this course. The test houses are never used for fitting.

### Underfitting
**What happens**
A model that gives every house the same price ignores the size. The error is large on the training houses and equally large on the test houses.

**Signs**
- Training MSE is high: 323.9
- Test MSE is high too: 370.0

**Cure**
Use a more flexible model or add useful features.

### A good fit
**What happens**
The straight line follows the rise in price with size. It does not pass through every point, and it should not: the small wiggles are noise.

**Signs**
- Training MSE is low: 21.3
- Test MSE is just as low: 17.6

### Overfitting
**What happens**
A degree 7 curve can pass through all 8 training points exactly, so its training error is 0. But it has also memorized the noise, so it wiggles wildly between the points.

**Sign**
Training MSE is 0.0. Test MSE is 812.7. A tiny training error with a big test error is the mark of overfitting.

### New data exposes it
**The test houses**
The curve predicts −7.0, 43.2, 65.8, 125.4 for houses whose actual prices are 28, 50, 56, 82. The first prediction is a negative price.

**The straight line**
The line predicts 31.8, 46.1, 60.3, 77.3, much closer.

### Compare the three
**The table**
The gap is the test MSE minus the training MSE.

**How to decide**
- Both errors high: underfit, make the model more flexible
- Both low and close: good fit, use it
- Training low, test high: overfit, simplify or add data

### Bias and variance
**Bias**
Bias is the error from being too simple: the model is wrong in the same way whatever data it is trained on. An underfit model has high bias.

**Variance**
Variance is how much the model changes when the training data changes a little. An overfit model chases the noise, so a new sample of data gives a very different curve.

**The trade-off**
A more flexible model lowers bias but raises variance. The goal is the middle, where the total error is smallest.

### Seeing variance
**The experiment**
The true price rule is 3 × size + 8, so a house of size 12.5 truly costs 45.5 lakh. We draw 5 noisy training sets from this rule and fit both models to each.

**What we see**
The straight line predicts between 44.6 and 48.5. The degree 7 curve predicts between 40 and 52.1.

**Where it is used**
Checking training against test error is the first thing to do whenever a model disappoints.

## Step 2: Math
### Formulas
**Formulas**
- Train MSE = (1/n) × Σ (yᵢ − ŷᵢ)², over the training houses
- Test MSE = (1/n) × Σ (yᵢ − ŷᵢ)², over the test houses
- Gap = Test MSE − Train MSE

**How to read them**
- Find the error of every house
- Square it
- Add with Σ
- Divide by n
- Do this once on the training houses and once on the test houses, then look at the gap

### Symbol guide
**Symbols**
- y = actual value. The real price. For house 1, y = 30
- ŷ = predicted value (read as: y-hat). The model's price. For house 1 of the good fit, ŷ = 27.6
- i = index. Which house. y₂ = 30 is the actual price of the second house
- ² = square. A number times itself. (−6.1)² = −6.1 × −6.1 = 37.21
- Σ = summation (read as: sigma). Add up everything that follows, for i from 1 to n
- n = number of samples. Examples in the set. Training: n = 8. Test: n = 4
- 1/n = mean. Divide by n. 170.32 ÷ 8 = 21.29
- degree = model complexity. 0 is a flat line, 1 a straight line, 7 a curve through 8 points
- Gap = test MSE minus train MSE. For the overfit model: 812.7 − 0.0 = 812.7

### Worked train MSE
**Steps**
- Errors: 2.4, −6.1, 5.2, −4.3, 5, −5.5, 4.9, −1.6
- Squares: 5.76, 37.21, 27.04, 18.49, 25, 30.25, 24.01, 2.56
- Sum: 170.32
- Divide by 8: 170.32 ÷ 8 = 21.29. Train MSE ≈ 21.3

**Note**
The predictions are rounded to one decimal, so your own calculation gives the same result.

### Worked test MSE
**Good fit**
- Errors: −3.8, 3.9, −4.3, 4.7
- Squares: 14.44, 15.21, 18.49, 22.09
- Sum: 70.23. Divide by 4: 17.56. Test MSE ≈ 17.6

**Overfit**
- Errors: 35, 6.8, −9.8, −43.4
- Squares: 1225, 46.24, 96.04, 1883.56
- Sum: 3250.84. Divide by 4: 812.71. Test MSE ≈ 812.7

**Gaps**
- Underfit: 370.0 − 323.9 = 46.1
- Good fit: 17.6 − 21.3 = −3.7
- Overfit: 812.7 − 0.0 = 812.7

### Bias and variance in numbers
**Definitions**
- Bias = (average prediction) − (true value)
- Variance = average of (prediction − average prediction)²

**The line**
Average prediction 46.08, true value 45.5, so bias = 0.58. Variance = 2.07.

**Degree 7**
Average prediction 46.36, so bias = 0.86. Variance = 23.91, far larger.

## Step 3: Questions and Answers
**Question 1:** Training error is 0.0 and test error is 800. What is the model?
A) Underfit  B) Overfit  C) Good fit  D) Cannot tell
**Answer: B.** Tiny training error with a huge test error means overfitting.

**Question 2:** Both training and test errors are high. What should you do?
A) Make the model simpler  B) Make the model more flexible  C) Delete the test set  D) Stop
**Answer: B.** That is underfitting, so give the model more flexibility.

**Question 3:** Which pair describes an overfit model?
A) High bias, low variance  B) Low bias, high variance  C) High bias, high variance  D) Low bias, low variance
**Answer: B.** Overfit models chase noise: low bias, high variance.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, start a new notebook, paste this into one cell and press run. Or skip it and go to the next lesson.

```python
import numpy as np

x_train = np.array([6, 9, 11, 14, 16, 19, 22, 25])
y_train = np.array([30, 30, 47, 46, 61, 59, 78, 80])
x_test = np.array([7.5, 12.5, 17.5, 23.5])
y_test = np.array([28, 50, 56, 82])

scale = lambda x: (x - 15) / 10       # keeps the numbers small for the high degree
for degree in [0, 1, 7]:              # 0 flat, 1 straight line, 7 wiggly curve
    coef = np.polyfit(scale(x_train), y_train, degree)     # this is the fit
    pred_train = np.round(np.polyval(coef, scale(x_train)), 1)
    pred_test = np.round(np.polyval(coef, scale(x_test)), 1)
    train = ((y_train - pred_train) ** 2).mean()
    test = ((y_test - pred_test) ** 2).mean()
    print("degree", degree, "train MSE:", round(train, 1), "test MSE:", round(test, 1))
```
