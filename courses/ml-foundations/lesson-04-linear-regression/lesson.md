# Lesson 4: Linear Regression

Goal: Fit the best straight line through data with a formula, and use it to predict.
Module: ML Foundations

## Step 1: Concept
### The line model
**The idea**
Linear regression assumes that the label changes by a steady amount whenever the feature changes by one unit. That is a straight line: prediction = w × x + b.

**The two parameters**
- w is the slope: how much the prediction grows for each extra unit of x
- b is the intercept: the prediction when x is 0

### Reading the slope
**Our slope**
For our houses the best slope is w = 2.842. A house that is 100 square feet bigger is predicted to cost 2.842 lakh more.

**Sign of the slope**
A positive slope means the prediction rises with the feature. A negative slope means it falls. A slope of zero means the feature does not help.

### Reading the intercept
**Our intercept**
The best intercept is b = 10.535. At size 0 the line gives 10.535 lakh.

**Take care**
A house of size 0 does not exist, so the intercept is mostly a helper that positions the line correctly. Do not read too much meaning into it.

### Which line is best?
**Candidates**
- Slope 1.5, intercept 20: too flat
- Slope 4.5, intercept -10: too steep
- Slope 2.842, intercept 10.535: best fit

**The best line**
The best line is the one whose errors are smallest overall. Lesson 5 will measure the errors exactly, and lesson 6 will show how a computer searches for the best line. This lesson uses a formula that jumps straight to it.

### Predicting
**New house**
For a house of size 20: prediction = 2.842 × 20 + 10.535 = 67.375 lakh.

**Another**
For size 10: prediction = 2.842 × 10 + 10.535 = 38.955 lakh.

### Limits
**Not always straight**
If the real pattern bends, a line will be wrong in a systematic way. Lesson 7 shows how to bend the line.

**Stay inside the data**
Our houses have sizes from 6 to 25. A prediction for size 100 is an extrapolation: the line may be nowhere near the truth there.

**Where it is used**
Linear regression is the standard first model for predicting prices, sales, demand and many measurements.

## Step 2: Math
### Formulas
**Slope**
w = Σ (xᵢ − x̄)(yᵢ − ȳ) ÷ Σ (xᵢ − x̄)²

**Intercept**
b = ȳ − w × x̄

**How to read the slope**
- For each house, multiply its size deviation by its price deviation
- Add those products up
- Add up the squared size deviations
- Divide the first sum by the second

### Symbol guide
**Symbols**
- w = slope (weight). How much ŷ grows when x grows by 1. Here w = 2.842
- b = intercept (bias). The prediction at x = 0. Here b = 10.535
- x̄, ȳ = means of x and y (read as: x-bar, y-bar). x̄ = 15.25 and ȳ = 53.875, from lesson 3
- xᵢ − x̄ = deviation of x. How far house i is from the mean size. For house 1: 6 − 15.25 = −9.25
- yᵢ − ȳ = deviation of y. How far house i is from the mean price. For house 1: 30 − 53.875 = −23.875
- Σ = summation (read as: sigma). Add up everything that follows, for i from 1 to n
- ² = square. Multiply a number by itself. (−9.25)² = 85.5625

### Worked slope
**Step 1: the means**
- x̄ = 15.25
- ȳ = 53.875

**Step 2: the table**
Each row has the two deviations, their product and the squared size deviation.

**Step 3: the sums**
- Σ (xᵢ − x̄)(yᵢ − ȳ) = 851.25
- Σ (xᵢ − x̄)² = 299.5

**Step 4: the slope**
w = 851.25 ÷ 299.5 = 2.8422, about 2.842.

### Worked intercept and prediction
**Intercept**
b = ȳ − w × x̄ = 53.875 − 2.842 × 15.25 = 10.535.

**The line**
prediction = 2.842 × size + 10.535.

**Predicting**
- Size 6: 2.842 × 6 + 10.535 = 27.587 (the actual price was 30)
- Size 20: 2.842 × 20 + 10.535 = 67.375

## Step 3: Questions and Answers
**Question 1:** A line has slope 3 and intercept 10. What is the prediction for x = 4?
A) 12  B) 22  C) 34  D) 7
**Answer: B.** 3 × 4 + 10 = 22.

**Question 2:** What does a positive slope mean?
A) The prediction falls as x grows  B) The prediction rises as x grows  C) The feature is useless  D) The intercept is zero
**Answer: B.** Positive means both rise together.

**Question 3:** Why be careful with predictions far outside the training sizes?
A) The line becomes curved  B) The line may not hold there  C) The slope becomes zero  D) The intercept changes
**Answer: B.** Outside the data range the pattern is unknown (extrapolation).

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, start a new notebook, paste this into one cell and press run. Or skip it and go to the next lesson.

```python
import numpy as np

size = np.array([6, 9, 11, 14, 16, 19, 22, 25])
price = np.array([30, 30, 47, 46, 61, 59, 78, 80])

x_mean, y_mean = size.mean(), price.mean()
dx, dy = size - x_mean, price - y_mean

slope = (dx * dy).sum() / (dx ** 2).sum()      # w
slope = round(slope, 3)                        # keep 3 decimals, as in the lesson
intercept = y_mean - slope * x_mean            # b

print("slope w:", round(slope, 3))
print("intercept b:", round(intercept, 3))
print("prediction for size 20:", round(slope * 20 + intercept, 1))
```
