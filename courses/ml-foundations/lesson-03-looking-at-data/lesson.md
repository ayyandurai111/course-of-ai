# Lesson 3: Looking at Your Data

Goal: Look at a data set before modelling it: its rows, its average, its spread, and any odd values.
Module: ML Foundations

## Step 1: Concept
### Look before you model
**Why first?**
A model can only learn what is in the data. If a column is empty, mistyped or strange, the model learns the mistake. Looking at the data first takes minutes and prevents days of confusion.

**A short checklist**
- How many rows and columns are there?
- What does a typical value look like?
- How far apart are the smallest and the largest?
- Is any value odd?

### Rows and columns
**The table**
Our data has 8 rows (houses) and 2 columns (size and price). Size is the feature and price is the label.

**Rows and columns**
- A row is one example, one house
- A column is one measurement for every example
- The number of rows is n, here n = 8

### The average (mean)
**Mean**
The mean is the average. Add all the values and divide by how many there are. For the sizes: (6 + 9 + 11 + 14 + 16 + 19 + 22 + 25) ÷ 8 = 122 ÷ 8 = 15.25.

**The mean price**
For the prices: (30 + 30 + 47 + 46 + 61 + 59 + 78 + 80) ÷ 8 = 431 ÷ 8 = 53.875, about 53.9 lakh.

**What it tells us**
A typical house in this data has size 15.25 and sells for about 53.9 lakh. Remember 53.9: it is the answer of the constant model from lesson 2.

### The spread
**Minimum and maximum**
The smallest size is 6 and the largest is 25. The smallest price is 30 and the largest is 80.

**Range**
The range is the largest value minus the smallest. For size: 25 − 6 = 19. For price: 80 − 30 = 50.

**Why it matters**
Two data sets can have the same mean and very different spreads. A model trained on sizes between 6 and 25 should not be trusted for a size of 100.

### Draw the data
**Scatter plot**
A scatter plot puts one dot per example, with the feature on the horizontal axis and the label on the vertical axis.

**What to look for**
- A trend: do the dots rise or fall together?
- Clusters: are there groups?
- Dots far away from the rest

### Outliers
**An odd house**
Suppose a ninth house of size 15 is recorded with a price of 200 lakh, perhaps a typing mistake. The new mean price is (431 + 200) ÷ 9 = 70.1 lakh.

**The effect**
One entry moved the mean from 53.9 to 70.1. Always check outliers: a mistake should be fixed or removed, and a real unusual case should be understood.

**Where it is used**
Checking the data like this is the first step of every project, before any model is trained.

## Step 2: Math
### Formula
**Formula**
x̄ = (1/n) × Σ xᵢ. The same formula gives ȳ, the mean of the prices.

**How to read it**
- Take the value of every example
- Add them up with Σ
- Divide by n with 1/n

### Symbol guide
**Symbols**
- xᵢ = value of the feature (read as: x-i). The size of house i. x₃ = 11
- x̄ = mean of x (read as: x-bar). The average size. x̄ = 15.25
- Σ = summation (read as: sigma). Add up everything that follows. Σ xᵢ = 6 + 9 + 11 + 14 + 16 + 19 + 22 + 25 = 122. With i = 1 below and n above, let i go from 1 to n and add every term
- n = number of samples. How many examples there are. n = 8
- 1/n = mean. Divide by n. 122 ÷ 8 = 15.25

### Worked means
**Mean size**
- Add: 6 + 9 + 11 + 14 + 16 + 19 + 22 + 25 = 122
- Divide: 122 ÷ 8 = 15.25

**Mean price**
- Add: 30 + 30 + 47 + 46 + 61 + 59 + 78 + 80 = 431
- Divide: 431 ÷ 8 = 53.875

**Mean with the outlier**
- Add: 431 + 200 = 631
- Divide: 631 ÷ 9 = 70.1

## Step 3: Questions and Answers
**Question 1:** The sizes are 4, 6 and 8. What is the mean?
A) 4  B) 6  C) 8  D) 18
**Answer: B.** (4 + 6 + 8) ÷ 3 = 18 ÷ 3 = 6.

**Question 2:** What is an outlier?
A) The mean of the data  B) A value far from the rest  C) A column name  D) The label
**Answer: B.** An outlier is a value that sits far away from the others.

**Question 3:** In the formula x̄ = (1/n) × Σ xᵢ, what is n?
A) The mean  B) The number of samples  C) The largest value  D) The sum
**Answer: B.** n is the number of examples.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, start a new notebook, paste this into one cell and press run. Or skip it and go to the next lesson.

```python
import numpy as np

size = np.array([6, 9, 11, 14, 16, 19, 22, 25])
price = np.array([30, 30, 47, 46, 61, 59, 78, 80])

print("Rows:", len(size))
print("Mean size:", size.mean())
print("Mean price:", price.mean())
print("Size range:", size.max() - size.min())

# One odd house of size 15 and price 200
price_with_outlier = np.append(price, 200)
print("Mean price with the outlier:", round(price_with_outlier.mean(), 1))
```
