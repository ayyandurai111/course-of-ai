# Lesson 11: Cross-Validation and Hyperparameter Tuning

Goal: Use every example for testing in turn, and use that to choose a model's settings fairly.
Module: ML Foundations

## Step 1: Concept
### Parameters and hyperparameters
**Parameters**
The weights of a model are parameters. Training finds them.

**Hyperparameters**
Some settings are not learned. We must choose them before training: the degree of a polynomial, the strength α of a penalty, the learning rate. These are hyperparameters.

**The question**
How do we pick a good value? Trying values and looking at the test score would use up the test set. We need a fair way.

### The problem with one split
**As in lesson 8**
One random split may be lucky or unlucky, especially with few houses. A choice made from it may be a poor choice.

**The aim**
We want a score that uses all the data and does not depend on one split.

### k-fold cross-validation
**The method**
Cut the 12 houses into k = 4 folds of 3 houses each. Train on 3 folds (9 houses) and test on the remaining fold. Repeat 4 times so that every fold is the test set exactly once.

**The score**
Average the 4 test scores. This cross-validation score uses every house for testing and is much less sensitive to luck.

**Cost**
The model is trained k times, so it takes k times as long. For small data that is fine.

### Scoring one degree
**A straight line**
The 4 fold scores for degree 1 are 32.8, 23.4, 35.0, 29.8. Their average is 30.2.

**A degree 5 curve**
The 4 fold scores for degree 5 are 9.9, 55.7, 47.6, 19.0. Their average is 33.1.

### Grid search
**The method**
List the candidates, here degrees 1, 2, 3, 5. Compute the cross-validation score of each. Choose the lowest.

**The winner**
Degree 1 has the lowest cross-validation MSE, 30.2. Higher degrees fit the training folds better but are worse on the held-out fold.

**After choosing**
Train the final model on all the data with the chosen degree. If a separate test set was kept aside, use it once now for the final honest score.

### Where it is used
**In practice**
- Choosing α for Ridge and Lasso
- Choosing the depth of a decision tree
- Comparing different kinds of model fairly

**Caution**
Anything that learns from data, such as scaling, must be done inside each fold to avoid leaking information. The next course has a lesson on data leakage.

## Step 2: Math
### Formula
**Formula**
CV score = (1/k) × Σ MSEⱼ

**How to read it**
- Compute the test MSE for each fold
- Add the k results with Σ
- Divide by k with 1/k

### Symbol guide
**Symbols**
- k = number of folds. Here k = 4
- MSEⱼ = error on fold j (read as: MSE-j). The MSE when fold j is the test set. For degree 1 and fold 1: 32.8
- j = index. Which fold. j runs from 1 to k
- Σ = summation (read as: sigma). Add up everything that follows, for j from 1 to k
- 1/k = mean. Divide by k. (32.8 + 23.4 + 35.0 + 29.8) ÷ 4 = 30.2

### Worked scores
**Degree 1**
- Folds: 32.8, 23.4, 35.0, 29.8
- Sum: 120.9
- Divide by 4: 30.2

**Degree 5**
- Folds: 9.9, 55.7, 47.6, 19.0
- Sum: 132.2
- Divide by 4: 33.1

**Choice**
The lowest average belongs to degree 1.

## Step 3: Questions and Answers
**Question 1:** Which of these is a hyperparameter?
A) A weight  B) The degree of a polynomial  C) The intercept  D) A prediction
**Answer: B.** We choose the degree before training.

**Question 2:** In 5-fold cross-validation, how many times is each example used for testing?
A) Once  B) Five times  C) Never  D) Twice
**Answer: A.** Each fold is the test set exactly once.

**Question 3:** The CV scores for three settings are 12.0, 9.5 and 15.0. Which setting do you choose?
A) The first  B) The second  C) The third  D) Any
**Answer: B.** Lower error is better, so 9.5.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, start a new notebook, paste this into one cell and press run. Or skip it and go to the next lesson.

```python
import numpy as np

size = np.array([6, 7.5, 9, 11, 12.5, 14, 16, 17.5, 19, 22, 23.5, 25])
price = np.array([30, 28, 30, 47, 50, 46, 61, 56, 59, 78, 82, 80])
fold = np.arange(12) % 4                       # 4 folds of 3 houses

for degree in [1, 2, 3, 5]:
    scores = []
    for k in range(4):
        train, test = fold != k, fold == k
        coef = np.polyfit((size[train] - 15) / 10, price[train], degree)
        pred = np.round(np.polyval(coef, (size[test] - 15) / 10), 1)
        scores.append(((price[test] - pred) ** 2).mean())
    print("degree", degree, "folds:", [round(s, 1) for s in scores], "mean:", round(np.mean(scores), 1))
```
