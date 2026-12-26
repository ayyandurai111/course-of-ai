# Lesson 10: Debugging Training

Goal: Check loss and gradients in order.
Module: Training

## Step 1: Concept
### Check the data first
Look at a few inputs with their labels before changing the model. Wrong labels, wrong scaling and leaked answers are common causes.

### Check the starting loss
With 10 classes and no learning yet, cross-entropy should be near 2.30, which is ln 10. A very different value suggests a bug.

### Overfit one tiny batch
Train on 8 examples only. A working setup should drive the loss close to 0, and if it cannot, there is a bug or the step size is wrong.

### Watch the gradient size
The gradient norm is the length of all gradients together. A norm near 0 means little is learned, and a huge norm or NaN means training is unstable. Clipping limits the norm to a chosen maximum.

### Where it is used
Use these checks at the start of every project and after every large change.

## Step 2: Math
### Formula
‖g‖ = √(g₁² + g₂²). Square every gradient, add them and take the square root. If you already know this formula, you can move on.

### Formula explanation
- **‖g‖** = gradient norm (read as: norm of g). The overall length of all the gradients together. For gradients 3 and 4, ‖g‖ = 5. A huge norm warns of exploding training
- **g₁** = first gradient (read as: g-one). The gradient of the first weight. Here 3
- **g₂** = second gradient (read as: g-two). The gradient of the second weight. Here 4
- **√** = square root (read as: root). The number that gives the original when multiplied by itself. √25 = 5
- **²** = square. A number times itself, so negative gradients count too. 3² = 9 and 4² = 16
- **factor** = clipping factor. max norm ÷ ‖g‖. Every gradient is multiplied by this when the norm is too big. With max norm 1: 1 ÷ 5 = 0.2, so (3, 4) becomes (0.6, 0.8)

### Norm and clipping
- 9 + 16 = 25 and √25 = 5
- Maximum norm is 1, so the factor is 1 ÷ 5 = 0.2
- Clipped gradients: 3 × 0.2 = 0.6 and 4 × 0.2 = 0.8
- The direction stays and the length becomes 1

## Step 3: Questions and answers
**Question 1:** Expected start loss for 2 classes?
A) 0  B) 2.30  C) 0.69  D) 10
**Answer: C.** ln 2 = 0.69.

**Question 2:** A net cannot overfit 8 examples. This suggests
A) perfect training  B) a fast GPU  C) too much data  D) a bug or wrong step size
**Answer: D.** It should memorise 8.

**Question 3:** Gradient (3, 4) has norm
A) 5  B) 12  C) 1  D) 7
**Answer: A.** √(9 + 16) = 5.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import math
import torch

# A first sanity check: with 10 classes, a model that guesses evenly has loss ln(10)
print("expected starting loss for 10 classes:", round(math.log(10), 3))

# Gradient norm and clipping by hand
g = torch.tensor([3., 4.])
norm = (g ** 2).sum().sqrt()
print("norm:", norm.item(), "-> clip factor:", 1.0 / norm.item())
print("clipped by hand:", g * (1.0 / norm))

# PyTorch's clip_grad_norm_ does the same
p = torch.nn.Parameter(torch.zeros(2))
p.grad = torch.tensor([3., 4.])
before = torch.nn.utils.clip_grad_norm_([p], max_norm=1.0)       # returns the norm before clipping
print("norm before clipping:", before.item(), "| gradients after:", p.grad)
```
