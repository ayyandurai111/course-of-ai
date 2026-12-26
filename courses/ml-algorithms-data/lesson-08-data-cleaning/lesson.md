# Lesson 8: Data Cleaning (Missing Values, Outliers)

Goal: Fill gaps and flag odd values.
Module: Data

## Step 1: Concept
### Real data is messy
A customer table has ages 25, 30, 35, 40, 200 and one blank. We must decide what the blank and the 200 mean.

### Why values are missing
A value may be missing by chance or for a reason, such as people refusing to say. When the reason may matter, add a column that records it was missing.

### Mean or median
The mean of the known ages is 66 and the median is 35. The median is not pulled by the 200, so it is a safer fill here.

### Outliers
An outlier is a value far from the rest. A common rule flags values above the upper quartile by more than 1.5 times the middle spread, here above 55.

### Decide, do not just delete
An age of 200 is impossible, so fix it at the source or mark it missing. A large but real value, such as a big order, should usually stay.

### Where it is used
Cleaning is part of almost every data project.

## Step 2: Math
### Formula
upper fence = Q3 + 1.5 × (Q3 − Q1). Find the middle spread and go one and a half spreads above the upper quartile. If you already know this formula, you can move on.

### Formula explanation
- **Q1** = lower quartile (read as: Q-one). The value below which a quarter of the data lies. For 25, 30, 35, 40 and 200, Q1 = 30
- **Q3** = upper quartile (read as: Q-three). The value below which three quarters of the data lies. Here Q3 = 40
- **Q3 − Q1** = interquartile range (IQR). The spread of the middle half of the data, which one extreme value cannot stretch. 40 − 30 = 10
- **1.5** = fence multiplier. How many IQRs above Q3 a value may sit before we call it an outlier. A convention, not a law
- **upper fence** = outlier boundary. Values above it are flagged. 40 + 1.5 × 10 = 55, so the value 200 is an outlier

### Fill and flag
- Mean = (25 + 30 + 35 + 40 + 200) ÷ 5 = 330 ÷ 5 = 66
- Median of 25, 30, 35, 40, 200 = 35
- Spread = 40 − 30 = 10
- Fence = 40 + 1.5 × 10 = 55
- 200 is above 55

## Step 3: Questions and answers
**Question 1:** Median of 2, 9, 3?
A) 3  B) 2  C) 4.67  D) 9
**Answer: A.** Sorted: 2, 3, 9.

**Question 2:** Fill values should be computed from
A) the test set  B) the training set  C) all data including test  D) random numbers
**Answer: B.** This avoids leakage.

**Question 3:** A real but very large sale should
A) become the label  B) always be deleted  C) usually be kept  D) be set to 0
**Answer: C.** It is true information.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import numpy as np
import pandas as pd

# One age is a typing error (200) and one is missing (NaN)
age = pd.Series([25, 30, 35, 40, 200, np.nan])
print("mean:", age.mean(), "median:", age.median())   # the outlier pulls the mean up

q1, q3 = age.quantile(0.25), age.quantile(0.75)
fence = q3 + 1.5 * (q3 - q1)                          # upper fence
print("Q1:", q1, "Q3:", q3, "IQR:", q3 - q1, "upper fence:", fence)
print("outliers:", age[age > fence].tolist())

# Fill the missing value with the median, which the outlier cannot move
print(age.fillna(age.median()).tolist())
```
