# Lesson 11: Data Leakage and Pipelines

Goal: Spot and prevent leakage.
Module: Workflow

## Step 1: Concept
### What leakage is
Leakage means the model sees information in training that it will not have at prediction time. The test score then looks far better than real use.

### A column from the future
To predict whether a customer will leave, a column called cancellation date gives the answer away. Remove anything created after the moment of prediction.

### Preparing before splitting
Training sizes are 10, 20, 30 and the test size is 100. The mean of training alone is 20, while the mean of all four is 40 and carries test information.

### Pipelines
A pipeline joins preparation and model into one object. During cross-validation it fits the preparation on each training part only.

### Groups and time
Rows from the same person should not be on both sides of a split. For forecasting, train on the past and test on the later period.

### Where it is used
Every evaluation needs these checks, above all when a score looks too good.

## Step 2: Math
### Formula
gap = leaky score − honest score. Compare the score before and after removing the leak. If you already know this formula, you can move on.

### Formula explanation
- **gap** = score inflation. How much the leak makes the model look better than it is. 0.99 − 0.78 = 0.21
- **leaky score** = score with the leak. The score when information that will not exist in real use is in the data. Here 0.99
- **honest score** = score without the leak. The score after the leak is removed, which is what to expect on new data. Here 0.78
- **−** = subtract. leaky score − honest score is the part of the score that is not real

### Two comparisons
- Score gap: 0.99 − 0.78 = 0.21
- Training mean: (10 + 20 + 30) ÷ 3 = 20
- Mean with test row: (10 + 20 + 30 + 100) ÷ 4 = 40
- The scores are an example for illustration

## Step 3: Questions and answers
**Question 1:** A score of 0.999 on a hard task should make you
A) add layers  B) delete the test set  C) ship at once  D) look for leakage
**Answer: D.** It is suspicious.

**Question 2:** The scaler should be fitted on
A) training data  B) test data  C) labels  D) all data
**Answer: A.** Test data must stay unseen.

**Question 3:** For sales forecasting, the test set should be
A) random rows  B) a later period  C) the first rows  D) the training rows
**Answer: B.** It matches real use.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import numpy as np
from sklearn.datasets import make_classification
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score

# Leak 1: scaling with the test row included changes the training mean
print("training mean:", np.mean([10, 20, 30]))
print("mean with the test row included:", np.mean([10, 20, 30, 100]))

# Leak 2: the answer hidden in the features
X, y = make_classification(n_samples=300, random_state=0)
pipe = make_pipeline(StandardScaler(), LogisticRegression())   # scaler is fitted inside each fold

honest = cross_val_score(pipe, X, y).mean()
leaky_X = np.column_stack([X, y])                              # the label added as a column
leaky = cross_val_score(pipe, leaky_X, y).mean()
print("honest score:", round(honest, 3))
print("leaky score:", round(leaky, 3))
print("gap:", round(leaky - honest, 3), "(the lesson's 0.99 and 0.78 are an illustration; your run gives its own numbers)")
```
