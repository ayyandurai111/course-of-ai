# Lesson 13: Classification Metrics

Goal: Judge a classifier with precision, recall, the ROC curve and calibration, not accuracy alone.
Module: ML Foundations

## Step 1: Concept
### Why accuracy is not enough
**A loan example**
A bank scores 20 loan applications. 9 applicants truly default and 11 repay. If the model said nobody would default it would be right 11 times out of 20, which is 55 percent, and it would be useless.

**What we need**
We need to count the different kinds of right and wrong answers separately.

### The confusion matrix
**The four outcomes**
- True positive (TP): predicted default, and it defaulted
- False positive (FP): predicted default, but it repaid
- False negative (FN): predicted repay, but it defaulted
- True negative (TN): predicted repay, and it repaid

**Our model**
With the threshold 0.5 the model gives TP = 6, FP = 2, FN = 3 and TN = 9. They add up to 20.

### Precision: when it says yes
**Meaning**
Of the 8 applicants the model flagged, 6 really defaulted. Precision = 6 ÷ 8 = 0.75.

**When it matters**
High precision matters when a false alarm is costly, for example blocking a good customer's card.

### Recall: how many it finds
**Meaning**
Of the 9 applicants who really defaulted, the model caught 6. Recall = 6 ÷ 9 = 0.67.

**When it matters**
High recall matters when a miss is costly, for example missing a fraud or a disease.

**The trade-off**
Lowering the threshold catches more defaults (higher recall) but flags more good applicants (lower precision).

### Accuracy and F1
**Accuracy**
The share of all answers that were right: (6 + 9) ÷ 20 = 0.75. It misleads when one class is rare.

**F1 score**
F1 is a single number that is high only when precision and recall are both high: F1 = 2 × precision × recall ÷ (precision + recall) = 0.71.

### The ROC curve
**Two rates**
- True positive rate (TPR) is the recall: TP ÷ (TP + FN)
- False positive rate (FPR) is FP ÷ (FP + TN): the share of repaying applicants wrongly flagged

**The curve**
Move the threshold from high to low and plot (FPR, TPR) at each step. A curve hugging the top-left corner is a strong model, and the diagonal is guessing.

**AUC**
The area under the curve (AUC) is one number between 0 and 1. For our model AUC = 0.88. 1 is perfect and 0.5 is guessing.

### Calibration
**The idea**
If a model says 0.8 for 100 applicants, about 80 of them should default. Then the probability can be trusted as a probability, not only used for ranking.

**Checking**
Group the cases by predicted probability and compare the average prediction with the actual share of defaults in each group.

**Where it is used**
Calibration matters when probabilities feed decisions, such as pricing a loan or ranking risks.

## Step 2: Math
### Formulas
**Formulas**
- Accuracy = (TP + TN) ÷ (TP + TN + FP + FN)
- Precision = TP ÷ (TP + FP)
- Recall = TP ÷ (TP + FN)
- F1 = 2 × precision × recall ÷ (precision + recall)

**How to read them**
Each one answers a different question. Precision: when it says yes, how often is it right? Recall: of all the real yes cases, how many did it find?

### Symbol guide
**Symbols**
- TP = true positives. Defaults the model caught. TP = 6
- FP = false positives. Good applicants wrongly flagged. FP = 2
- FN = false negatives. Defaults the model missed. FN = 3
- TN = true negatives. Good applicants correctly passed. TN = 9
- ÷ = divide. 6 ÷ 8 means TP divided by TP plus FP
- TPR, FPR = true and false positive rate. The two axes of the ROC curve

### Worked metrics
**Accuracy**
(6 + 9) ÷ 20 = 15 ÷ 20 = 0.75

**Precision**
6 ÷ (6 + 2) = 6 ÷ 8 = 0.75

**Recall**
6 ÷ (6 + 3) = 6 ÷ 9 = 0.67

**F1**
2 × 0.75 × 0.67 ÷ (0.75 + 0.67) = 0.71

### Worked ROC points
**How**
For each threshold, predict default when the score is at least the threshold, count TP and FP, then divide by 9 real defaults and 11 real repayments.

**Result**
The points (FPR, TPR) join into the curve, and the area under it is AUC = 0.88.

## Step 3: Questions and Answers
**Question 1:** TP = 8, FP = 2. What is the precision?
A) 0.2  B) 0.8  C) 0.5  D) 1.0
**Answer: B.** 8 ÷ (8 + 2) = 0.8.

**Question 2:** TP = 8, FN = 2. What is the recall?
A) 0.2  B) 0.8  C) 0.5  D) 1.0
**Answer: B.** 8 ÷ (8 + 2) = 0.8.

**Question 3:** Missing a fraud case is very costly. Which metric matters most?
A) Precision  B) Recall  C) Neither  D) Mean squared error
**Answer: B.** Recall measures how many real cases are caught.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, start a new notebook, paste this into one cell and press run. Or skip it and go to the next lesson.

```python
import numpy as np

# Scores the model gave to 9 applicants who defaulted and 11 who repaid
defaulted = np.array([0.9, 0.85, 0.8, 0.7, 0.65, 0.6, 0.45, 0.4, 0.3])
repaid = np.array([0.55, 0.5, 0.45, 0.4, 0.35, 0.3, 0.25, 0.2, 0.15, 0.1, 0.05])
threshold = 0.5

tp = (defaulted >= threshold).sum()
fn = (defaulted < threshold).sum()
fp = (repaid >= threshold).sum()
tn = (repaid < threshold).sum()
print("TP, FP, FN, TN:", tp, fp, fn, tn)

precision = tp / (tp + fp)
recall = tp / (tp + fn)
print("accuracy:", round((tp + tn) / 20, 2))
print("precision:", round(precision, 2))
print("recall:", round(recall, 2))
print("F1:", round(2 * precision * recall / (precision + recall), 2))
```
