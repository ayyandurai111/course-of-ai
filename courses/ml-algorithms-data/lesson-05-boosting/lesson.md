# Lesson 5: Boosting (XGBoost, LightGBM, CatBoost, AdaBoost)

Goal: Fit residuals twice.
Module: Ensembles

## Step 1: Concept
### One after another
Boosting builds models in order, and each new one works on what is still wrong. Bagging by contrast builds them independently.

### Start simple
Our three delivery times are 10, 14 and 18 minutes. The first prediction is their mean, 14.

### Fit the residuals
A residual is the actual value minus the prediction, here −4, 0 and 4. A small tree learns to predict these leftovers.

### Take small steps
Only part of each correction is added, set by the learning rate. With rate 0.5 the predictions become 12, 14, 16 and after another round 11, 14, 17.

### The family
AdaBoost gives more weight to rows it got wrong. XGBoost, LightGBM and CatBoost are fast gradient boosting libraries, and CatBoost has special handling for categories.

### Where it is used
Gradient boosting is often among the strongest choices for table data.

## Step 2: Math
### Formula
F_new = F_old + η × h. Add a fraction of the new tree’s output to the current prediction. If you already know this formula, you can move on.

### Formula explanation
- **F_new** = updated prediction (read as: F new). The prediction after adding the new tree. For row 1 it is 12
- **F_old** = current prediction (read as: F old). The prediction before this round. For row 1 it is 14, the average of the three targets
- **η** = learning rate (read as: eta). How much of the new tree we trust. A small η makes safe, slow steps. Here η = 0.5
- **h** = output of the new tree. The tree is trained to predict the current mistakes (the residuals). For row 1 it says −4, meaning the prediction is 4 too high
- **η × h** = the step. The correction added this round. 0.5 × (−4) = −2, so 14 + (−2) = 12

### Two rounds
- Round 1: 14 + 0.5 × (−4) = 12, 14 + 0 = 14, 14 + 0.5 × 4 = 16
- New residuals: −2, 0, 2
- Round 2: 12 + 0.5 × (−2) = 11, 14, 16 + 0.5 × 2 = 17
- Squared error sum goes 32, then 8, then 2

## Step 3: Questions and answers
**Question 1:** Actual 20, prediction 15. Residual?
A) −5  B) 5  C) 35  D) 15
**Answer: B.** 20 − 15 = 5.

**Question 2:** Boosting builds models
A) without data  B) all at once independently  C) one after another  D) only once
**Answer: C.** Each uses earlier errors.

**Question 3:** Too many rounds can
A) delete rows  B) remove features  C) never harm  D) overfit
**Answer: D.** Stop using validation results.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import numpy as np

y = np.array([10., 14., 18.])                # the targets
pred = np.full(3, y.mean())                  # round 0: predict the average, 14
eta = 0.5                                    # learning rate

print("start", pred, "squared error sum:", ((y - pred) ** 2).sum())
for round_ in (1, 2):
    residual = y - pred                      # what is still wrong; a perfect small tree predicts this
    pred = pred + eta * residual             # F_new = F_old + eta * h
    print("round", round_, "residual", residual, "prediction", pred,
          "squared error sum:", ((y - pred) ** 2).sum())
```
