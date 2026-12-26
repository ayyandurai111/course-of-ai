# Lesson 4: Bagging, Random Forest, Voting, Stacking

Goal: Combine predictions.
Module: Ensembles

## Step 1: Concept
### Why combine
One model can be wrong in its own way. Several different models can cancel some of each other’s mistakes.

### Bagging
Bagging trains each model on a random sample of the rows drawn with repeats. A random forest also lets each split inside a tree look at only a random part of the features.

### Voting and averaging
For classes the models vote, and for numbers we average. Votes yes, yes, no give yes, and predictions 20, 22 and 27 average to 23.

### Independence matters
If three models are each right 80 percent of the time and err independently, the majority is right 89.6 percent of the time. Real models share mistakes, so the gain is smaller.

### Stacking
Stacking trains a final model on the predictions of the others. Those predictions must come from data each model did not train on.

### Where it is used
Random forests are a strong and easy baseline for table data.

## Step 2: Math
### Formula
P(majority right) = p³ + 3 p² (1 − p). Add the chance that all three are right and the chance that exactly two are right. If you already know this formula, you can move on.

### Formula explanation
- **P(maj)** = majority accuracy (read as: P of majority right). The chance that at least two of the three models are right, so the vote is right. With p = 0.8 it is 0.896
- **p** = accuracy of one model. How often a single model is right. Here every model has p = 0.8
- **p³** = all three right (read as: p cubed). p × p × p, the chance that all three models are right together. 0.8 × 0.8 × 0.8 = 0.512
- **3 p² (1 − p)** = exactly two right. There are 3 ways to choose which model is wrong, and each way has chance p × p × (1 − p). 3 × 0.64 × 0.2 = 0.384
- **1 − p** = error of one model. How often a single model is wrong. 1 − 0.8 = 0.2

### Majority of three
- All right: 0.8 × 0.8 × 0.8 = 0.512
- Exactly two right: 3 × 0.64 × 0.2 = 0.384
- Total: 0.512 + 0.384 = 0.896
- This assumes independent mistakes

## Step 3: Questions and answers
**Question 1:** Votes are A, B, B. Majority?
A) B  B) tie  C) none  D) A
**Answer: A.** Two of three.

**Question 2:** What makes ensembles gain most?
A) Identical models  B) Models with different mistakes  C) Fewer rows  D) One feature
**Answer: B.** Different errors cancel.

**Question 3:** Average of 10, 14 and 18?
A) 12  B) 42  C) 14  D) 18
**Answer: C.** 42 ÷ 3 = 14.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import numpy as np
from sklearn.datasets import make_classification
from sklearn.ensemble import RandomForestClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.model_selection import cross_val_score

# 1. The formula: how a vote of three independent models improves accuracy
for p in (0.6, 0.7, 0.8, 0.9):
    majority = p ** 3 + 3 * p ** 2 * (1 - p)
    print("one model", p, "-> majority of three:", round(majority, 3))

# 2. A real comparison: one tree against a forest of trees (5-fold cross-validation)
X, y = make_classification(n_samples=500, random_state=0)
for model in (DecisionTreeClassifier(random_state=0), RandomForestClassifier(random_state=0)):
    score = cross_val_score(model, X, y, cv=5).mean()
    print(type(model).__name__, "accuracy:", round(score, 3))
```
