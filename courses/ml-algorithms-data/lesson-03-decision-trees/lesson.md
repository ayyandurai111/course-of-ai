# Lesson 3: Decision Trees

Goal: Choose a split with Gini.
Module: Algorithms

## Step 1: Concept
### Questions in order
A decision tree asks one question after another until it reaches an answer. A bank has 10 past loans, 5 repaid and 5 not.

### A good question separates
The best question makes each branch as pure as possible. High income holds 6 loans with 5 repaid, and low income holds 4 loans with none repaid.

### Gini impurity
Gini impurity is 0 for a pure group and 0.5 for a two class group split evenly. The root has 0.5 and the two branches have 0.278 and 0.

### Stop early
A tree that keeps splitting can memorise every row. Limiting depth or the minimum rows in a leaf controls this.

### Where it is used
Trees are used where the reason must be readable, and as parts of larger ensembles.

## Step 2: Math
### Formula
Gini = 1 − (p₁² + p₂²). Square each class share, add them and subtract from 1. If you already know this formula, you can move on.

### Formula explanation
- **Gini** = Gini impurity (read as: jee-nee). How mixed a group is. 0 means every case is the same class, and 0.5 is a perfect 50-50 mix of two classes. At the root, Gini = 0.5
- **p₁** = share of class 1 (read as: p-one). The fraction of cases in the group that repaid. At the root 5 of 10 repaid, so p₁ = 0.5
- **p₂** = share of class 2 (read as: p-two). The fraction that did not repay. At the root p₂ = 0.5, and p₁ + p₂ is always 1
- **²** = square. Multiply a number by itself. 0.5² = 0.5 × 0.5 = 0.25
- **1 − (…)** = one minus the sum of squares. Turns 'how pure' into 'how impure'. For the root: 1 − (0.25 + 0.25) = 0.5

### Compare before and after
- Root: 1 − (0.25 + 0.25) = 0.5
- High: 1 − (25 ÷ 36 + 1 ÷ 36) = 0.278
- Low: 1 − (0 + 1) = 0
- Weighted: 6 ÷ 10 × 0.278 + 4 ÷ 10 × 0 = 0.167
- Gain: 0.5 − 0.167 = 0.333

## Step 3: Questions and answers
**Question 1:** Gini of a group with all one class?
A) 1  B) 0.25  C) 0.5  D) 0
**Answer: D.** It is pure.

**Question 2:** Which split is better?
A) Weighted gini 0.1  B) Both equal  C) Neither  D) Weighted gini 0.4
**Answer: A.** Lower impurity is better.

**Question 3:** What helps against overfitting?
A) More depth  B) A depth limit  C) One row per leaf  D) No validation
**Answer: B.** It stops memorising.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import numpy as np
from sklearn.tree import DecisionTreeClassifier, export_text

# 10 applicants: 6 with high income (5 repaid, 1 did not), 4 with low income (none repaid)
X = [[1]] * 6 + [[0]] * 4                    # 1 = high income
y = [1] * 5 + [0] + [0] * 4                  # 1 = repaid

def gini(labels):
    p1 = np.mean(labels)                     # share that repaid
    return 1 - (p1 ** 2 + (1 - p1) ** 2)

root, high, low = gini(y), gini(y[:6]), gini(y[6:])
weighted = 6 / 10 * high + 4 / 10 * low
print("root:", round(root, 3), "high:", round(high, 3), "low:", round(low, 3))
print("weighted after the split:", round(weighted, 3), "gain:", round(root - weighted, 3))

# The model finds the same split on its own
tree = DecisionTreeClassifier(max_depth=1).fit(X, y)
print(export_text(tree, feature_names=["high_income"]))
```
