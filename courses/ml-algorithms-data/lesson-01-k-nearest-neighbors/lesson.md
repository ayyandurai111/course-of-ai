# Lesson 1: k-Nearest Neighbors

Goal: Classify a point from its neighbours.
Module: Algorithms

## Step 1: Concept
### What you will study in this course

This course has four parts, in this order.

- **Classic algorithms:** neighbours, Naive Bayes, decision trees, ensembles, boosting and SVM.
- **Hard data:** many classes, imbalanced data and data cleaning.
- **Features:** encoding, scaling, feature selection and data leakage.
- **Choosing:** which algorithm to use when.

### Learn from similar cases
k-Nearest Neighbors, kNN, predicts from the most similar known examples. Basic customers are at (1, 1), (2, 0.5) and (2, 3), premium customers are at (4, 4) and (5, 4), and a new one is at (3, 3).

### Measure distance
Similar means close, and closeness is measured by distance. The nearest point (2, 3) is 1 away, then (4, 4) at 1.41 and (5, 4) at 2.24.

### Vote with k neighbours
The number k says how many neighbours vote. With k = 1 the answer is basic, with k = 3 it is premium and with k = 5 it is basic.

### Scale and cost
A feature with large numbers dominates the distance, so features are scaled first. kNN stores all the data and compares at prediction time, which gets slow for large sets.

### Where it is used
kNN is used as a simple baseline and for finding similar items.

## Step 2: Math
### Formula
d = √((a₁ − b₁)² + (a₂ − b₂)²). Subtract feature by feature, square, add and take the square root. If you already know this formula, you can move on.

### Formula explanation
- **d** = distance (read as: dee). How far apart two points are. A small d means the points are alike. From the new point (3, 3) to the point (2, 3), d = 1
- **a₁, a₂** = features of the new point (read as: a-one, a-two). The measurements of the point we want to classify. For the new point (3, 3): a₁ = 3 and a₂ = 3
- **b₁, b₂** = features of a neighbour (read as: b-one, b-two). The same measurements for a point we already know. For the neighbour (2, 3): b₁ = 2 and b₂ = 3
- **a₁ − b₁** = difference of one feature. How far the two points are apart on that one feature. 3 − 2 = 1
- **²** = square. Multiply a number by itself, so that a negative difference counts like a positive one. (3 − 2)² = 1 × 1 = 1
- **√** = square root (read as: root). The number that gives the original when multiplied by itself. It undoes the squaring and returns to the original units. √2 = 1.41 because 1.41 × 1.41 is about 2

### All five distances
- To (1, 1): √(4 + 4) = 2.83
- To (2, 0.5): √(1 + 6.25) = 2.69
- To (2, 3): √(1 + 0) = 1
- To (4, 4): √(1 + 1) = 1.41
- To (5, 4): √(4 + 1) = 2.24

## Step 3: Questions and answers
**Question 1:** With k = 3, neighbours are cat, dog, dog. Prediction?
A) cat  B) dog  C) both  D) none
**Answer: B.** Two of three are dog.

**Question 2:** Distance from (0, 0) to (3, 4)?
A) 1  B) 7  C) 5  D) 12
**Answer: C.** √(9 + 16) = 5.

**Question 3:** How is k usually chosen?
A) Always 1  B) Always the data size  C) By guessing once  D) By comparing validation results
**Answer: D.** Try several values on validation data.

## Step 4: Code (Google Colab)
Practice: open colab.research.google.com, create a new notebook, paste this into one cell and press run.

```python
import numpy as np
from sklearn.neighbors import KNeighborsClassifier

# Five known points with two features each, and the plan they chose
X = np.array([[1, 1], [2, 0.5], [2, 3], [4, 4], [5, 4]])
y = np.array(["basic", "basic", "basic", "premium", "premium"])
new = np.array([3, 3])                       # the point we want to classify

# By hand: the distance from the new point to every known point
distances = np.sqrt(((X - new) ** 2).sum(axis=1))
for point, d, plan in zip(X, distances, y):
    print("point", point, "distance:", round(d, 2), "plan:", plan)

# The model does the same and lets the k closest points vote
for k in (1, 3, 5):
    model = KNeighborsClassifier(n_neighbors=k).fit(X, y)
    print("k =", k, "->", model.predict([new])[0])
```
