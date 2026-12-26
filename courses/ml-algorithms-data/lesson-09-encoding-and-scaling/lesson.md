# Lesson 9: Encoding and Scaling

Goal: Encode categories and scale numbers.
Module: Data

## Step 1: Concept
### Models need numbers
Text categories such as a city name must become numbers. Numbers on very different ranges can also mislead some models.

### One-hot encoding
One-hot encoding makes one column per category with 1 for the matching one. Numbering cities 1, 2, 3 would suggest a false order.

### Standardization
Standardization subtracts the mean and divides by the standard deviation. Sizes 10, 20, 30 become −1.22, 0 and 1.22.

### Min-max and when to scale
Min-max scaling maps the smallest value to 0 and the largest to 1. Scaling matters for kNN, SVM and gradient based models, and much less for trees.

### Where it is used
Encoding and scaling sit at the start of most model pipelines.

## Step 2: Math
### Formula
z = (x − μ) ÷ σ. Subtract the mean and divide by the standard deviation. If you already know this formula, you can move on.

### Formula explanation
- **z** = scaled value (z-score) (read as: zee). How many standard deviations a value is above or below the mean. The value 30 becomes z = 1.22
- **x** = original value. The number before scaling. Here x = 30
- **μ** = mean (read as: mu). The average of the column. (10 + 20 + 30) ÷ 3 = 20
- **σ** = standard deviation (read as: sigma). The typical distance from the mean. √((100 + 0 + 100) ÷ 3) = 8.16
- **x − μ** = deviation from the mean. How far a value is from the average. 30 − 20 = 10
- **÷ σ** = divide by the spread. Puts the deviation on a common scale. 10 ÷ 8.16 = 1.22

### Both scalings
- Mean = (10 + 20 + 30) ÷ 3 = 20
- σ = √((100 + 0 + 100) ÷ 3) = 8.16
- Standard: −10 ÷ 8.16 = −1.22, 0, 10 ÷ 8.16 = 1.22
- Min-max: (x − 10) ÷ 20 gives 0, 0.5, 1

## Step 3: Questions and answers
**Question 1:** Min-max scaling of 20 in the range 10 to 30?
A) 0  B) 0.5  C) 1  D) 2
**Answer: B.** 10 ÷ 20 = 0.5.

**Question 2:** Why one-hot instead of 1, 2, 3 for cities?
A) It adds labels  B) It is shorter  C) Numbers would suggest an order  D) It removes rows
**Answer: C.** Cities have no order.

**Question 3:** Mean and std for scaling come from
A) each row alone  B) labels  C) test data  D) training data
**Answer: D.** Fit on training only.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import numpy as np
from sklearn.preprocessing import OneHotEncoder, StandardScaler, MinMaxScaler

# Encoding: text categories become 0/1 columns
city = [["Chennai"], ["Madurai"], ["Salem"]]
encoder = OneHotEncoder()
print(encoder.fit_transform(city).toarray())
print(encoder.categories_[0])

# Scaling: bring a column onto a common scale
size = np.array([[10.], [20.], [30.]])
mu, sigma = size.mean(), size.std()
print("mean:", mu, "std:", round(sigma, 2))
print("by hand, z-scores:", ((size - mu) / sigma).ravel().round(2))
print("StandardScaler:  ", StandardScaler().fit_transform(size).ravel().round(2))
print("MinMaxScaler:    ", MinMaxScaler().fit_transform(size).ravel())
```
