# Lesson 13: ML Advice: What to Do When a Model Fails

Goal: Choose the next action from where the errors are.
Module: Practice

## Step 1: Concept
### Do not guess
When a model is weak there are many things to try, and most of them will not help this case. First compare errors to find which problem you have.

### Start with a target
You need a level to aim for, such as human performance or a simple baseline model. Our target error for a document sorting task is 5 percent.

### High bias
High bias means training error is far above the target, for example train 15 and validation 16 percent. Try a larger model, better features, longer training or less regularisation.

### High variance and mismatch
High variance means train error is low but validation error is high, for example 2 and 15 percent. Try more data, regularisation or a simpler model. If validation is good but live results are poor, check for data mismatch or leakage.

### Error analysis
Error analysis means reading a sample of the wrong cases and counting the causes. If 40 of 100 mistakes are blurry scans, fixing blur can remove at most 40 percent of those mistakes.

### Where it is used
This routine is used in every ML project before spending money on data or bigger models.

## Step 2: Math
### No formula in this lesson
There is nothing new to calculate here. Compare three numbers: target, training error and validation error. The gap from target to training error points to bias, and the gap from training to validation error points to variance.

## Step 3: Questions and answers
**Question 1:** Target 5, train 15, validation 16. First problem?
A) Variance  B) Bias  C) Data mismatch  D) None
**Answer: B.** Training error is far from the target.

**Question 2:** Train 2, validation 15. What helps?
A) Less data  B) Removing the validation set  C) More data  D) A bigger model
**Answer: C.** This is high variance.

**Question 3:** 40 of 100 errors are blur. The most fixing blur can remove is
A) 5 percent  B) 0 percent  C) 100 percent  D) 40 percent
**Answer: D.** Only the blur errors can go away.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
def diagnose(train, val, target=5):
    bias_gap = train - target                # how far training error is from the goal
    variance_gap = val - train               # how much worse validation is than training
    if bias_gap > variance_gap:
        return "high bias (model too simple): add features or use a more flexible model"
    if variance_gap > 2:
        return "high variance (overfitting): more data, simpler model or regularization"
    return "check live data: the model is fine on validation"

# (training error, validation error), with a target error of 5
for train, val in [(15, 16), (2, 15), (5, 6)]:
    print("train", train, "val", val, "->", diagnose(train, val))
```
