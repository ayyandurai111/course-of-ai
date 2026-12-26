# Lesson 5: Anomaly Detection

Goal: Score how unusual a new value is.
Module: Unsupervised learning

## Step 1: Concept
### What an anomaly is
An anomaly is a value that does not look like the rest. A server usually answers in 100, 102, 98, 101 and 99 milliseconds, and then one request takes 160. Anomalies are rare, so we often have too few labelled examples to train a normal classifier.

### Distance from normal
The z-score counts how many standard deviations a value is from the mean of normal data. Standard deviation is the typical distance of values from their mean. Here a value with a z-score beyond 3 raises an alert.

### Density
A second idea is density: how close a point is to its neighbours. A point with far neighbours is in an empty area. Local Outlier Factor compares this density with the density around the neighbours, and Isolation Forest isolates unusual points with fewer random splits.

### The threshold is a trade
A low threshold catches more problems but raises more false alarms. Choose it using past incidents and how much checking the team can do.

### Where it is used
Anomaly detection is used for card fraud, machine faults and server monitoring.

## Step 2: Math
### Formula
z = |x − μ| ÷ σ. Subtract the mean, drop the sign and divide by the standard deviation. If you already know this formula, you can move on.

### Formula explanation
- **z** = z-score (read as: zee). How many standard deviations a value is from the mean. The value 160 has z = 42.43, so it is extremely unusual
- **x** = observed value. The new response time we are checking. Here x = 160
- **μ** = mean (read as: mu). The average of the normal data: (100 + 102 + 98 + 101 + 99) ÷ 5 = 100
- **σ** = standard deviation (read as: sigma). The typical distance from the mean. √2 = 1.41
- **| |** = absolute value. Keeps the size of a number and drops its sign, so a value too low counts like one too high. |98 − 100| = 2

### Mean and standard deviation
- Mean = (100 + 102 + 98 + 101 + 99) ÷ 5 = 500 ÷ 5 = 100
- Squared gaps: 0, 4, 4, 1, 1, and their sum is 10
- Variance = 10 ÷ 5 = 2 and σ = √2 = 1.41

### Score new values
- For 101: 1 ÷ 1.41 = 0.71
- For 103: 3 ÷ 1.41 = 2.12, below 3
- For 160: 60 ÷ 1.41 = 42.43, far above 3
- Using the two nearest normal values, 160 is 58 and 59 away, average 58.5

## Step 3: Questions and answers
**Question 1:** Mean 100, standard deviation 1.41. What is the z-score of 103?
A) 3  B) 2.12  C) 103  D) 0.47
**Answer: B.** 3 divided by 1.41 is 2.12.

**Question 2:** What happens if the threshold is lowered?
A) The mean changes  B) Fewer alerts  C) More alerts  D) No change
**Answer: C.** More values cross a lower line.

**Question 3:** Why compute the mean from normal data only?
A) It removes rows  B) It adds labels  C) It is faster  D) The anomaly would pull the mean and spread
**Answer: D.** Outliers inflate the spread and hide themselves.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import numpy as np

normal = np.array([100, 102, 98, 101, 99])   # response times (ms) of healthy requests
mean, std = normal.mean(), normal.std()
print("mean:", mean, "std:", round(std, 2))

# Method 1: the z-score, alert above 3
for x in [101, 103, 160]:
    z = abs(x - mean) / std
    print(x, "z =", round(z, 2), "ALERT" if z > 3 else "ok")

# Method 2: distance to the two nearest normal values
for x in [101, 103, 160]:
    nearest = np.sort(np.abs(normal - x))[:2]
    print(x, "nearest distances:", nearest, "average:", nearest.mean())
```
