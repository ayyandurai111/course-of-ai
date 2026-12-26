# Lesson 5: Loss (MSE)

Goal: Measure how wrong a model is with one single number.
Module: ML Foundations

## Step 1: Concept
### The model makes predictions
**Prediction and actual value**
We have a model that looks at the size of a house and says its price. The price the model says is the prediction. The price the house really sold for is the actual value. Three houses sold for 30, 50 and 70 lakh. The model predicted 32, 47 and 71 lakh.

### Error (residual)
**Error**
Error is the difference between the actual value and the prediction. Error = y − ŷ.

**Working it out**
- House 1: 30 − 32 = −2
- House 2: 50 − 47 = 3
- House 3: 70 − 71 = −1

**What the sign says**
A negative error means the model predicted too high. A positive error means it predicted too low.

### Loss: one number
**Why one number?**
Three houses give three errors. 10,000 houses give 10,000 errors. Looking at them one by one cannot tell us whether the model is good or bad. So we turn all the mistakes into one number. That number is called the loss.

**Loss**
- A low loss means a good model
- A high loss means a bad model
- Training a model means making the loss smaller

### Squared error
**Adding the errors directly**
−2 + 3 − 1 = 0. All three predictions are wrong, yet the answer is 0, as if there were no mistake. The negative error and the positive errors cancelled each other.

**Squaring**
- −2 × −2 = 4
- 3 × 3 = 9
- −1 × −1 = 1

**A second benefit**
Big mistakes look even bigger. An error of 3 becomes 9, but an error of 1 stays 1.

### Where it is used
**Uses**
- Models that predict numbers such as price, sales or temperature
- Checking after every training round whether the loss is going down
- Comparing two models to see which one is better

## Step 2: Math
### Formula
**Formula**
MSE = (1/n) × Σ (yᵢ − ŷᵢ)². If you already understand the formula, you can move on to the next lesson.

**How to read it**
- For every house, find the error (yᵢ − ŷᵢ)
- Square it
- Add everything up with Σ
- Divide by n with 1/n

### Symbol guide
**Symbols**
- y = actual value. The true value. For house 1, y = 30
- ŷ = predicted value (read as: y-hat). The value the model predicted. For house 1, ŷ = 32
- i = index. The position number of the house. y₂ = 50 means the actual price of the second house
- ² = square. Multiply a number by itself. (−2)² = −2 × −2 = 4
- Σ = summation (read as: sigma). Add up everything that follows. Σ (yᵢ − ŷᵢ)² = 4 + 9 + 1 = 14. With i = 1 below and n above, it means: let i go from 1 to n and add every term
- n = number of samples. How many data points there are. Three houses, so n = 3
- 1/n = mean. Divide by n to get the average. 14 ÷ 3 = 4.67

### Worked MSE
**Steps**
- Find the errors: −2, 3, −1
- Square them: 4, 9, 1
- Add them: 4 + 9 + 1 = 14
- Divide: 14 ÷ 3 = 4.67. MSE = 4.67

**Why divide?**
Dividing gives the average mistake per house. With 300 houses the sum alone would grow just because there are more houses.

**The name**
- Mean: the average
- Squared: after squaring
- Error: the mistake

### Comparing two models
**Model B**
- Predictions: 30, 50, 64
- Errors: 0, 0, 6
- Squares: 0, 0, 36
- MSE = 36 ÷ 3 = 12

**Why A is better**
Model A has the lower MSE, so Model A is better. Model B made one big mistake, and squaring punishes a big mistake heavily.

## Step 3: Questions and Answers
**Question 1:** y = 40 and ŷ = 45. What is the square of the error?
A) −5  B) 25  C) 10  D) 85
**Answer: B.** 40 − 45 = −5. −5 × −5 = 25.

**Question 2:** In the formula, what does ŷ stand for?
A) the actual value  B) the model's prediction  C) the number of houses  D) the error
**Answer: B.** ŷ (y-hat) is the predicted value.

**Question 3:** Model X has an MSE of 9 and Model Y has an MSE of 20 on the same data. Which is better?
A) Model Y  B) They are equal  C) Model X  D) Cannot tell
**Answer: C.** A lower MSE means smaller mistakes.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, start a new notebook, paste this into one cell and press run. Or skip it and go to the next lesson.

```python
import numpy as np

# Actual house prices (lakh) and the predictions of two models
y = np.array([30, 50, 70])
model_a = np.array([32, 47, 71])
model_b = np.array([30, 50, 64])

for name, y_hat in [("Model A", model_a), ("Model B", model_b)]:
    error = y - y_hat               # y − ŷ
    squared = error ** 2            # square each error
    mse = squared.sum() / len(y)    # Σ divided by n
    print(name, "error:", error, "MSE:", round(mse, 2))
```
