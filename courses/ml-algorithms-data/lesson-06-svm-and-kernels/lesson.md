# Lesson 6: SVM and Kernels

Goal: Compute a margin.
Module: Algorithms

## Step 1: Concept
### Many lines, one best
Several lines can separate two classes. A support vector machine, SVM, picks the one with the widest empty strip between them.

### Support vectors
The points on the edge of the strip are the support vectors, and they alone fix the line. Here they are (1, 1) and (3, 3).

### Score a new point
The sign of the score gives the class. For (4, 1) the score is 0.5, so it is on the positive side.

### Soft margin
Real data overlaps, so some mistakes are allowed. A setting called C balances a wide strip against training errors.

### Kernels
Points −2 and 2 of one class around 0 of another cannot be split by one cut. Squaring gives 4, 0 and 4, which can be split, and a kernel achieves such effects without building the new columns.

### Where it is used
SVMs are used on small to medium datasets with many features, such as text.

## Step 2: Math
### Formula
f(x) = w · x + b. Multiply the point by the weights and add b. The strip width is 2 divided by the length of w. If you already know this formula, you can move on.

### Formula explanation
- **f(x)** = score (read as: f of x). The model's score for a point. Its sign gives the class: positive on one side, negative on the other. For (4, 1) the score is 0.5
- **w** = weight vector. The numbers that set the direction of the dividing line. Here w = (0.5, 0.5)
- **x** = point. The point we score, written as its features. Here x = (4, 1)
- **b** = bias. Moves the dividing line without turning it. Here b = −2
- **·** = dot product (read as: dot). Multiply matching numbers and add the results. w · x = 0.5 × 4 + 0.5 × 1 = 2.5
- **‖w‖** = length of w (read as: norm of w). How long the weight vector is. The strip between the classes has width 2 ÷ ‖w‖. √(0.25 + 0.25) = 0.707, so the width is 2 ÷ 0.707 = 2.83

### Scores and margin
- (1, 1): 0.5 + 0.5 − 2 = −1
- (3, 3): 1.5 + 1.5 − 2 = 1
- (4, 1): 2 + 0.5 − 2 = 0.5
- Length of w = √(0.25 + 0.25) = 0.707
- Width = 2 ÷ 0.707 = 2.83

## Step 3: Questions and answers
**Question 1:** Which points decide the SVM line?
A) The first  B) All equally  C) Support vectors  D) The farthest
**Answer: C.** Edge points fix it.

**Question 2:** A score of −0.7 means
A) on the line  B) no answer  C) positive side  D) negative side
**Answer: D.** The sign gives the class.

**Question 3:** A larger margin width means the weight length is
A) smaller  B) zero  C) unrelated  D) larger
**Answer: A.** Width is 2 divided by the length.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import numpy as np
from sklearn.svm import SVC

# Two training points, one in each class
X = [[1, 1], [3, 3]]
y = [-1, 1]
model = SVC(kernel="linear", C=1000).fit(X, y)

w, b = model.coef_[0], model.intercept_[0]
print("w:", w, "b:", b)

# Score f(x) = w . x + b for three points
for point in ([1, 1], [3, 3], [4, 1]):
    print(point, "score:", round(np.dot(w, point) + b, 2))

print("length of w:", round(np.linalg.norm(w), 3))
print("margin width:", round(2 / np.linalg.norm(w), 2))
```
