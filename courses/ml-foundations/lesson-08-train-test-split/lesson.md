# Lesson 8: Train/Test Split

Goal: Hold some data back so you can test a model on examples it has never seen.
Module: ML Foundations

## Step 1: Concept
### The problem
**Why not test on the training data?**
A model that has memorized its training examples looks perfect on them. That says nothing about new houses. It is like giving students the exam questions in advance and then being impressed by their marks.

**The fix**
Before training, put some examples aside. Train on the rest. Then test on the examples that were put aside. The marks are honest because the model never saw those examples.

### Training set and test set
**Two sets**
- The training set is used to fit the model
- The test set is used only to measure the model

**Typical sizes**
A common split is 80 percent for training and 20 percent for testing. With 10 houses that means 8 houses for training and 2 for testing.

**The rule**
Never train on the test set, and never change the model because of its test score again and again. Use the test set once, at the end.

### Shuffle before splitting
**Why shuffle**
If the data is sorted by size, taking the last 2 rows as the test set would test only on the biggest houses. Shuffling gives each house the same chance of landing in the test set.

**Our split**
We shuffle the 10 houses with a fixed random seed so that the result can be repeated. Houses 4, 9 go to the test set and the other 8 to the training set.

### Testing the model
**The fit**
The line fitted on the training houses is price = 3.15 × size + 6.28.

**The two scores**
MSE on the training houses: 17.42. MSE on the test houses: 43.81.

**Reading them**
The test score is the honest one. It is the number to expect on new houses.

### A split can be lucky or unlucky
**Try five shuffles**
Each seed below shuffles the houses differently. The test houses change and so does the test MSE.

**Lesson**
With very little data one split is a noisy judge. Lesson 11 shows how to use every example for testing in turn.

### Where it is used
**In practice**
- Split first, before any other step that learns from data
- Keep the test set locked away until the end
- A third part, the validation set, is often used for choosing settings

**Big data**
With a million rows, even 1 percent is a large test set, so the percentages can be smaller.

## Step 2: Math
### Formulas
**Formulas**
n_train = n × f. n_test = n − n_train.

**How to read them**
- Multiply the number of examples by the training fraction
- The rest go to the test set

### Symbol guide
**Symbols**
- n = number of samples. All the examples. Here n = 10
- f = training fraction. The share used for training. Here f = 0.8, that is 80 percent
- n_train = size of the training set (read as: n train). n × f = 10 × 0.8 = 8
- n_test = size of the test set (read as: n test). n − n_train = 10 − 8 = 2
- × = multiply. 10 × 0.8 means 80 percent of 10

### Worked sizes
**Our 10 houses**
- n_train = 10 × 0.8 = 8
- n_test = 10 − 8 = 2

**100 rows**
- n_train = 100 × 0.8 = 80
- n_test = 100 − 80 = 20

**1,000 rows with f = 0.7**
- n_train = 1000 × 0.7 = 700
- n_test = 1000 − 700 = 300

## Step 3: Questions and Answers
**Question 1:** You have 500 rows and use an 80/20 split. How many rows are in the test set?
A) 80  B) 100  C) 400  D) 20
**Answer: B.** 500 × 0.8 = 400 for training, so 500 − 400 = 100 for testing.

**Question 2:** Why shuffle before splitting?
A) To make the data bigger  B) So the sets look like the whole data  C) To remove outliers  D) To train faster
**Answer: B.** Shuffling avoids a test set made of only one kind of row.

**Question 3:** When should the test set be used?
A) After every small change  B) Once, at the end  C) Instead of training  D) Never
**Answer: B.** Using it again and again leaks information into the model.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, start a new notebook, paste this into one cell and press run. Or skip it and go to the next lesson.

```python
import numpy as np

size = np.array([6, 7.5, 9, 11, 12.5, 14, 16, 17.5, 19, 22])
price = np.array([30, 28, 30, 47, 50, 46, 61, 56, 59, 78])

order = np.random.default_rng(3).permutation(10)   # shuffle with a fixed seed
train, test = np.sort(order[:8]), np.sort(order[8:])   # 80 / 20
print("test houses:", test + 1)

slope, intercept = np.polyfit(size[train], price[train], 1)

def mse(idx):
    pred = np.round(slope * size[idx] + intercept, 1)
    return ((price[idx] - pred) ** 2).mean()

print("train MSE:", round(mse(train), 2))
print("test MSE:", round(mse(test), 2))
```
