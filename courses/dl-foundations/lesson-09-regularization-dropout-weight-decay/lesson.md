# Lesson 9: Regularization: Dropout, Weight Decay, Augmentation

Goal: Help a network work on new data.
Module: Training

## Step 1: Concept
### The problem
A large network can memorise its training data. Then training error is low but error on new data is high, which is overfitting.

### Dropout
Dropout switches off each unit with probability p during training, so the network cannot depend on any single unit. At prediction time all units are on.

### Weight decay
Weight decay shrinks every weight a little at each update, which discourages very large weights.

### Augmentation and early stopping
Augmentation makes changed copies of training examples, such as a slightly rotated or cropped photo, without changing the answer. Early stopping ends training when validation loss stops improving.

### Where it is used
These methods are used in most vision, speech and language training.

## Step 2: Math
### Formula
out = x × mask ÷ (1 − p). Zero the dropped values and scale up the kept values so the average stays about the same. If you already know this formula, you can move on.

### Formula explanation
- **out** = dropout output. The values passed on after dropout. Here out = (4, 0, 12, 0)
- **x** = unit values. The values of four neurons before dropout: (2, 4, 6, 8)
- **mask** = keep mask. A random list of 1 (keep) and 0 (drop), different at every training step. Here (1, 0, 1, 0)
- **p** = drop probability. The chance that a unit is dropped. Here p = 0.5
- **÷ (1 − p)** = rescale. The kept values are scaled up so the average stays about the same. 2 ÷ 0.5 = 4

### Dropout on four values
- 2 × 1 ÷ 0.5 = 4
- 4 × 0 ÷ 0.5 = 0
- 6 × 1 ÷ 0.5 = 12
- 8 × 0 ÷ 0.5 = 0

### One weight decay step
- Weight 10, learning rate 0.1, decay 0.01, gradient 0
- Shrink = 0.1 × 0.01 × 10 = 0.01
- New weight = 10 − 0.01 = 9.99

## Step 3: Questions and answers
**Question 1:** When is dropout active?
A) Only at prediction  B) Only in training  C) Always  D) Never
**Answer: B.** It is turned off for predictions.

**Question 2:** With p = 0.2, kept values are divided by
A) 1  B) 0.2  C) 0.8  D) 2
**Answer: C.** 1 − 0.2 = 0.8.

**Question 3:** Which change could break a label?
A) Small crop  B) Slight blur  C) Small brightness change  D) Turning a 6 upside down
**Answer: D.** It may read as 9.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch
torch.manual_seed(4)

x = torch.tensor([2., 4., 6., 8.])
p = 0.5

# Dropout by hand with the lesson's mask: out = x * mask / (1 - p)
mask = torch.tensor([1., 0., 1., 0.])
print("by hand:", x * mask / (1 - p))

# PyTorch's Dropout draws a new random mask on each call during training
drop = torch.nn.Dropout(p=p)
drop.train(); print("training:", drop(x))        # some are 0, the kept ones are doubled
drop.eval();  print("evaluation:", drop(x))      # unchanged: dropout is switched off

# One weight decay step: the weight shrinks a little even when the gradient is 0
w, lr, decay, grad = 10.0, 0.1, 0.01, 0.0
shrink = lr * decay * w
print("shrink:", round(shrink, 3), "new weight:", round(w - lr * grad - shrink, 2))
```
