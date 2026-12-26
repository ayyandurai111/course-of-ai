# Lesson 7: Multiclass, Multilabel, Imbalanced Data

Goal: Handle rare classes.
Module: Data

## Step 1: Concept
### Two label shapes
Multiclass means exactly one of several classes, such as the department for a ticket. Multilabel means any number of tags, such as urgent and billing together.

### The accuracy trap
Of 1000 payments only 10 are fraud. A model that always says normal is 99 percent accurate and finds no fraud.

### Better measures
Look at recall and precision for the rare class. Recall is the share of real frauds that are caught, and precision is the share of alerts that are real.

### Ways to help
We can give rare rows more weight, resample the training data only, or move the decision threshold. The weights here are about 0.505 for normal and 50 for fraud.

### Where it is used
Imbalance is common in fraud, disease and fault detection.

## Step 2: Math
### Formula
w = n ÷ (k × n_c). Divide all rows by the number of classes times the rows in that class. If you already know this formula, you can move on.

### Formula explanation
- **w** = class weight. How much one row of a class counts during training. A fraud row gets w = 50, a normal row w = 0.505, so the rare class is not ignored
- **n** = total number of rows. All the rows in the data. Here n = 1,000
- **k** = number of classes. How many different labels there are. Fraud and normal make k = 2
- **n_c** = rows in the class (read as: n sub c). How many rows have this label. 10 rows are fraud and 990 are normal
- **÷** = divide. n ÷ (k × n_c) shares the total evenly between the classes. For fraud: 1,000 ÷ (2 × 10) = 50

### Accuracy, recall and weights
- Correct rows: 990, accuracy = 990 ÷ 1000 = 0.99
- Recall = 0 ÷ 10 = 0
- Normal weight = 1000 ÷ (2 × 990) = 0.505
- Fraud weight = 1000 ÷ (2 × 10) = 50

## Step 3: Questions and answers
**Question 1:** Caught 6 of 10 frauds. Recall?
A) 0.4  B) 0.99  C) 6  D) 0.6
**Answer: D.** 6 ÷ 10 = 0.6.

**Question 2:** A film tagged comedy and romance is
A) multilabel  B) regression  C) clustering  D) multiclass
**Answer: A.** It has two tags.

**Question 3:** Where should resampling be applied?
A) Test data  B) Training data only  C) All data first  D) Nowhere ever
**Answer: B.** The test set must stay real.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import numpy as np
from sklearn.metrics import accuracy_score, recall_score
from sklearn.utils.class_weight import compute_class_weight

# 1,000 transactions: 10 are fraud (1) and 990 are normal (0)
y = np.array([1] * 10 + [0] * 990)
pred = np.zeros_like(y)                      # a lazy model that always says "normal"

print("accuracy:", accuracy_score(y, pred))  # looks great
print("recall:", recall_score(y, pred))      # but it catches no fraud at all

# Class weights: w = n / (k * n_c)
n, k = len(y), 2
for label, name in ((0, "normal"), (1, "fraud")):
    n_c = (y == label).sum()
    print(name, "weight:", round(n / (k * n_c), 3))

# scikit-learn computes the same numbers
print(compute_class_weight("balanced", classes=np.array([0, 1]), y=y))
```
