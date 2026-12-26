# Lesson 6: Gradient Descent

Goal: See how a computer finds the best parameter by walking downhill on the loss, one step at a time.
Module: ML Foundations

## Step 1: Concept
### The goal: the best weight
**A one-weight model**
To keep things simple, use a model with a single weight: prediction = w × x. We have 3 houses with sizes 10, 15 and 20 and prices 32, 44 and 62.

**Different weights, different lines**
Weight 1 gives a shallow line, weight 3 a good line and weight 5 a steep line. Each choice of w has its own loss, the MSE from lesson 5.

**The question**
Which w gives the smallest loss? Lesson 4 used a formula. Most models have no such formula, so the computer has to search. Gradient descent is that search.

### The loss is a bowl
**Plotting the loss**
For w = 0 the loss is 2268.00. For w = 3 it is 3.00. For w = 6 it is 2088.00. Plot the loss for every w and the points form a smooth bowl.

**The bottom**
The bottom of the bowl is the best weight, about 3.062. Training means finding the bottom without being shown the whole curve.

### Which way is down?
**The gradient**
The gradient is the slope of the loss at the current weight. It says how fast the loss changes when w grows a little.

**Reading the slope**
- A negative slope means the loss falls as w grows, so increase w
- A positive slope means the loss rises as w grows, so decrease w
- A slope of zero means we are at the bottom

**At the start**
At w = 0 the slope is −1480.00. It is negative, so the walk goes to the right.

### Step size: the learning rate
**Learning rate**
The learning rate, written α (alpha), is a small number we choose. The step is the slope times α, taken in the downhill direction.

**Our walk**
With α = 0.001 and a start at w = 0 the weights go 1.48, 2.245, 2.64, 2.844, 2.949 and onward, getting closer to 3.062.

**Steps shrink by themselves**
Near the bottom the slope is small, so the steps become small without any extra rule.

### When the step is too big
**Too large**
Try α = 0.003. From w = 0 the first step goes to 4.44, past the best weight 3.062. The next goes to 2.442, even further away on the other side.

**What you see**
The loss gets bigger instead of smaller: 2268.00, then 460.92, then 94.99. If the loss grows, the learning rate is too big.

**Too small**
A learning rate that is too small also works, but very slowly. Choosing it well matters.

### When to stop
**Stopping rules**
- The loss changes by less than a tiny amount
- A fixed number of steps has been reached
- The loss on separate test data stops improving

**Where it is used**
Almost every model, from a line to a neural network with billions of parameters, is trained by gradient descent or a close relative of it.

## Step 2: Math
### Formulas
**Loss**
L(w) = (1/n) × Σ (yᵢ − w × xᵢ)²

**Gradient**
dL/dw = −(2/n) × Σ xᵢ × (yᵢ − w × xᵢ)

**Update rule**
w ← w − α × dL/dw

**How to read the update**
- Compute the gradient at the current w
- Multiply it by α
- Subtract the result from w: this walks downhill

### Symbol guide
**Symbols**
- w = weight. The parameter we are searching for. It starts at 0
- L(w) = loss (read as: L of w). The mean squared error when the weight is w. L(0) = 2,268
- α = learning rate (read as: alpha). The step size. Here α = 0.001
- dL/dw = gradient (read as: d L by d w). The slope of the loss at w. At w = 0 it is −1,480
- ← = update. Replace the old w by the new value on the right
- Σ = summation (read as: sigma). Add up everything that follows, for i from 1 to n
- n = number of samples. Here n = 3 houses

### Worked steps
**Step 1 in full**
- At w = 0 the errors are 32, 44 and 62
- Gradient = −(2/3) × (10 × 32 + 15 × 44 + 20 × 62) = −(2/3) × 2,220 = −1480.00
- New w = 0 − 0.001 × (−1480.00) = 1.48

**The rest**
Every later step repeats the same three actions with the new w. Values are rounded as shown in the table.

**Result**
After 6 steps w = 3.004 and the loss has dropped from 2268.00 to 5.16. The best weight is 3.062, so the walk is still going.

### Checking the slope
**Nudge w**
Move w from 0 to 0.001. The loss goes from 2268.00 to 2266.52. The change is −1.48 over a step of 0.001.

**Ratio**
−1.48 ÷ 0.001 = −1479.76, very close to the gradient −1480.00. The gradient is the loss change per unit of w.

**Why it matters**
Libraries compute gradients exactly and automatically. You will meet this again as backpropagation in deep learning.

## Step 3: Questions and Answers
**Question 1:** The slope of the loss at the current weight is negative. What should w do?
A) Decrease  B) Increase  C) Stay  D) Become zero
**Answer: B.** A negative slope means the loss falls as w grows, so increase w.

**Question 2:** The loss keeps growing after each step. What is the likely cause?
A) The learning rate is too big  B) The data is too small  C) w is too small  D) The model is perfect
**Answer: A.** Steps that jump over the bottom make the loss grow.

**Question 3:** In w ← w − α × dL/dw, what does α control?
A) The size of each step  B) The number of houses  C) The loss  D) The data
**Answer: A.** α is the learning rate, the step size.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, start a new notebook, paste this into one cell and press run. Or skip it and go to the next lesson.

```python
import numpy as np

x = np.array([10, 15, 20])
y = np.array([32, 44, 62])
w, lr = 0.0, 0.001           # start weight and learning rate (alpha)

for step in range(1, 7):
    loss = ((y - w * x) ** 2).mean()
    grad = -(2 / len(x)) * (x * (y - w * x)).sum()
    grad = round(grad, 2)                      # same rounding as the lesson table
    new_w = round(w - lr * grad, 3)
    print(step, "w:", w, "loss:", round(loss, 2), "gradient:", grad, "new w:", new_w)
    w = new_w
```
