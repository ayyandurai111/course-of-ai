# Lesson 6: Backpropagation (Autograd)

Goal: Apply the chain rule through two weights.
Module: Core

## Step 1: Concept
### The question
To improve a network we must know how the loss changes when each weight changes. Our tiny network has input x = 1, a hidden value h = w₁ × x and an output ŷ = w₂ × h. With w₁ = 2, w₂ = 3 and actual value y = 10, the loss is (ŷ − y)².

### A derivative
A derivative says how much the output changes for a very small change of the input. If the derivative of the loss with respect to a weight is negative, increasing the weight lowers the loss.

### The chain rule
When one quantity affects another through steps, we multiply the slopes of the steps. This is the chain rule.

### Backward pass
Backpropagation starts at the loss and moves backwards, reusing the slopes already computed. That reuse makes training large networks affordable.

### Autograd
Autograd records every operation in the forward pass and applies the chain rule for us when we call backward. PyTorch adds new gradients to old ones, so we clear them each step.

### Where it is used
Backpropagation computes the gradients in almost all neural network training.

## Step 2: Math
### Formula
∂L/∂w₁ = (∂L/∂ŷ) × (∂ŷ/∂h) × (∂h/∂w₁). Multiply the slope of every step on the path from the loss to the weight. If you already know this formula, you can move on.

### Formula explanation
- **∂L/∂w₁** = gradient of the loss with respect to w₁ (read as: partial L by partial w-one). How much the loss changes if w₁ changes a little. Here −24: increasing w₁ lowers the loss
- **∂** = partial derivative (read as: partial). A slope that changes one value and holds the others fixed. ∂L/∂ŷ = −8 means the loss falls by 8 for each unit ŷ rises
- **L** = loss. How wrong the prediction is. At the start L = (6 − 10)² = 16
- **ŷ** = predicted value (read as: y-hat). The network's output. Here ŷ = 6, while the target is 10
- **h** = hidden value. The value in the middle of the network. Here h = w₁ × x = 2
- **w₁** = first weight (read as: w-one). The weight we want the gradient of. Its value is 2 and its gradient is −24
- **×** = multiply. The chain rule multiplies the slopes along the path from the loss back to the weight: −8 × 3 × 1 = −24

### Forward and backward
- Forward: h = 2 × 1 = 2, ŷ = 3 × 2 = 6, loss = (6 − 10)² = 16
- ∂L/∂ŷ = 2 × (6 − 10) = −8
- ∂ŷ/∂w₂ = h = 2, so ∂L/∂w₂ = −8 × 2 = −16
- ∂ŷ/∂h = w₂ = 3, so ∂L/∂h = −8 × 3 = −24
- ∂h/∂w₁ = x = 1, so ∂L/∂w₁ = −24 × 1 = −24

### Update and check
- Learning rate is 0.01
- w₂ = 3 − 0.01 × (−16) = 3.16
- w₁ = 2 − 0.01 × (−24) = 2.24
- New h = 2.24, new ŷ = 3.16 × 2.24 = 7.08
- New loss = (7.08 − 10)² = 8.54 using unrounded ŷ, down from 16

## Step 3: Questions and answers
**Question 1:** Which rule does backpropagation use?
A) Sorting  B) Bayes rule  C) Chain rule  D) Majority vote
**Answer: C.** Slopes are multiplied.

**Question 2:** A gradient is −16. To lower the loss, the weight should
A) become 0  B) stay  C) fall  D) rise
**Answer: D.** Subtracting a negative raises it.

**Question 3:** Why clear gradients each step?
A) PyTorch adds them up  B) To reset weights  C) To change the loss  D) To save the file
**Answer: A.** Old values would be added.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch

x, y = torch.tensor(1.), torch.tensor(10.)         # input and target
w1 = torch.tensor(2., requires_grad=True)          # requires_grad: PyTorch tracks the operations
w2 = torch.tensor(3., requires_grad=True)

# Forward pass: x -> h -> prediction -> loss
h = w1 * x
y_hat = w2 * h
loss = (y_hat - y) ** 2
print("h:", h.item(), "prediction:", y_hat.item(), "loss:", loss.item())

# Backward pass: autograd applies the chain rule
loss.backward()
print("gradient of w1:", w1.grad.item(), "| gradient of w2:", w2.grad.item())

# The chain rule by hand: -8 * 3 * 1 and -8 * 2
d_loss_d_yhat = 2 * (y_hat.item() - y.item())
print("by hand:", d_loss_d_yhat * w2.item() * x.item(), d_loss_d_yhat * h.item())

# One update step with learning rate 0.01 lowers the loss
with torch.no_grad():
    w1 -= 0.01 * w1.grad
    w2 -= 0.01 * w2.grad
print("new loss:", round(((w2 * (w1 * x) - y) ** 2).item(), 2))
```
