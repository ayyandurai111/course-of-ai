# Lesson 7: Training Loop and Optimizers

Goal: Follow batches, epochs and momentum.
Module: Training

## Step 1: Concept
### Batches and epochs
Instead of using all data for one update, we use a small batch. One full pass over the data is an epoch. With 1000 rows and batch size 100 there are 10 updates per epoch.

### The learning rate
The learning rate is the size of each step. Too large and the loss jumps or grows, too small and training crawls.

### Momentum
Momentum keeps a running velocity of past gradients. Steps in a steady direction grow, and back-and-forth noise partly cancels.

### Adam
Adam keeps momentum and also scales each weight’s step by the recent size of its gradients. AdamW applies weight decay separately and is a common default.

### Where it is used
Every training run chooses an optimizer, a learning rate, a batch size and often a schedule that lowers the rate.

## Step 2: Math
### Formula
v = β × v + g, then w = w − η × v. Add the new gradient to a share of the old velocity, then move the weight against it. If you already know this formula, you can move on.

### Formula explanation
- **v** = velocity. A running memory of recent gradients, so the weight keeps moving in a steady direction. It is 4 after step 1 and 5.6 after step 2
- **β** = momentum factor (read as: beta). How much of the old velocity is kept. β = 0.9 keeps 90 percent. In step 2: 0.9 × 4 = 3.6 is carried over
- **g** = gradient. The slope of the loss for this step. It is 4 in step 1 and 2 in step 2
- **w** = weight. The parameter being trained. It starts at 10 and becomes 9.6 and then 9.04
- **η** = learning rate (read as: eta). The step size. The weight moves by η × v: 0.1 × 4 = 0.4 in step 1

### Two updates
- Step 1: v = 0.9 × 0 + 4 = 4, w = 10 − 0.1 × 4 = 9.6
- Step 2: v = 0.9 × 4 + 2 = 5.6, w = 9.6 − 0.1 × 5.6 = 9.04

## Step 3: Questions and answers
**Question 1:** 500 rows, batch size 50. Updates per epoch?
A) 500  B) 5  C) 50  D) 10
**Answer: D.** 500 ÷ 50 = 10.

**Question 2:** The loss grows without limit. First thing to try?
A) A lower learning rate  B) Bigger batches only  C) Delete data  D) More epochs
**Answer: A.** Steps are too large.

**Question 3:** v = 0.9 × 10 + 2 equals
A) 12  B) 11  C) 2.9  D) 20
**Answer: B.** 9 + 2 = 11.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch

# Momentum by hand with the lesson's gradients
w, v, beta, eta = 10.0, 0.0, 0.9, 0.1
for step, g in enumerate((4.0, 2.0), start=1):
    v = beta * v + g                         # v = beta * v + g
    w = w - eta * v                          # w = w - eta * v
    print("by hand: step", step, "v =", round(v, 2), "w =", round(w, 2))

# PyTorch's SGD with momentum does the same
p = torch.tensor(10., requires_grad=True)
opt = torch.optim.SGD([p], lr=0.1, momentum=0.9)
for step, g in enumerate((4., 2.), start=1):
    p.grad = torch.tensor(g)                 # pretend backward() gave this gradient
    opt.step()
    print("SGD: step", step, "w =", round(p.item(), 2), "v =", round(opt.state[p]["momentum_buffer"].item(), 2))

# The standard training loop (Adam this time): forward, loss, zero_grad, backward, step
torch.manual_seed(0)
x = torch.tensor([[1.], [2.], [3.], [4.]]); y = 2 * x + 1
model = torch.nn.Linear(1, 1)
adam = torch.optim.Adam(model.parameters(), lr=0.1)
for step in range(300):
    loss = ((model(x) - y) ** 2).mean()
    adam.zero_grad(); loss.backward(); adam.step()
print("Adam final loss:", round(loss.item(), 5))
```
