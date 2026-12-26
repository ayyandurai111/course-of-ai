# Lesson 12: CNN Architectures (ResNet)

Goal: Understand the residual connection.
Module: Vision

## Step 1: Concept
### Deeper is not automatically better
A network stacks convolution blocks so later layers see larger areas. Plain very deep networks became hard to train, and even their training error could be worse than that of shallower ones.

### The shortcut
A residual block adds its input to its output, giving x + F(x). The block only has to learn the change. With x = 5 and F(x) = 0.2 the output is 5.2.

### Gradients pass through
The slope of x + F(x) is 1 plus the slope of F. The 1 gives the gradient a direct route back, even when the slope of F is small.

### Other families
VGG stacks small filters, ResNet adds shortcuts and EfficientNet scales depth, width and image size together. Start with a proven, pretrained design.

### Where it is used
Residual connections are used in vision models and in every standard Transformer block.

## Step 2: Math
### Formula
y = x + F(x). Run the input through the block and add the input back. If you already know this formula, you can move on.

### Formula explanation
- **y** = block output. What the block returns: the input plus the layers' correction. Here y = 5.2
- **x** = block input. The value entering the block, which is also carried over the shortcut. Here x = 5
- **F(x)** = residual function (read as: F of x). What the layers inside the block compute from x. It only has to learn the small change to x. Here F(5) = 0.2
- **+** = shortcut addition. Adds the input back to the output, so the signal and the gradient always have a direct path. 5 + 0.2 = 5.2

### Forward and slope
- F(x) = 0.04 × x, so F(5) = 0.2 and y = 5 + 0.2 = 5.2
- Slope of y is 1 + 0.04 = 1.04
- Ten plain layers with slope 0.5 each: 0.5 multiplied 10 times = 0.001
- Ten residual layers with slope 1 + 0.01 each: 1.01 multiplied 10 times = 1.10
- These slopes are chosen for illustration

## Step 3: Questions and answers
**Question 1:** x = 3 and F(x) = −0.5. Output?
A) 2.5  B) 3.5  C) 0.5  D) −1.5
**Answer: A.** 3 − 0.5 = 2.5.

**Question 2:** What does a residual block learn?
A) The whole output  B) The change to add to its input  C) The labels  D) The image size
**Answer: B.** The input is carried by the shortcut.

**Question 3:** If F(x) = 0, the block
A) doubles x  B) outputs 0  C) passes x unchanged  D) fails
**Answer: C.** x + 0 = x.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch

# The lesson's numbers: F(x) = 0.04 * x, so y = x + F(x)
x = torch.tensor(5., requires_grad=True)
y = x + 0.04 * x
y.backward()
print("output:", round(y.item(), 2), "| slope:", round(x.grad.item(), 2))   # slope is 1 + 0.04

# Why the shortcut helps: multiply slopes through ten layers
print("ten plain layers, slope 0.5 each:", round(0.5 ** 10, 3))
print("ten residual layers, slope 1.01 each:", round(1.01 ** 10, 2))

# A residual block as a module: the output has the same shape as the input
class ResidualBlock(torch.nn.Module):
    def __init__(self, size):
        super().__init__()
        self.layers = torch.nn.Sequential(torch.nn.Linear(size, size), torch.nn.ReLU(), torch.nn.Linear(size, size))
    def forward(self, x):
        return x + self.layers(x)              # y = x + F(x)

block = ResidualBlock(8)
print("shape in and out:", tuple(torch.randn(2, 8).shape), tuple(block(torch.randn(2, 8)).shape))
```
