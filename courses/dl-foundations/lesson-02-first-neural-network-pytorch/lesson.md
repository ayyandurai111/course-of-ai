# Lesson 2: Your First Neural Network in PyTorch

Goal: Train a one-neuron network.
Module: Basics

## Step 1: Concept
### The task
Our data is years of experience 1, 2, 3, 4 and monthly pay 3, 5, 7, 9 in ten thousands. The network should discover the pattern from these four rows.

### The model
The model is one neuron with one weight and one bias. Both start as arbitrary numbers, here 0 and 0, so every prediction is 0 at the start.

### The loop
Training repeats four actions: predict, measure the loss, find the gradients and update the numbers. The loss here is the mean squared error. A gradient says which way and how strongly the loss changes when a number changes.

### The result
After many rounds the weight comes close to 2 and the bias close to 1. The network was never told the rule 2 × years + 1.

### Where it is used
The same loop trains very large networks, only with many more weights and more data.

## Step 2: Math
### Formula
ŷ = w × x + b. Multiply the input by the weight and add the bias. If you already know this formula, you can move on.

### Formula explanation
- **ŷ** = predicted value (read as: y-hat). What the network outputs for an input. At the start every prediction is 0
- **w** = weight. The number multiplying the input. Training moves it from 0 to a learned value near 2
- **x** = input. The input the network sees. Here the number of years, for example x = 3
- **b** = bias. The constant added at the end. Training moves it from 0 to a learned value near 1
- **w × x + b** = the model. For x = 3 with w = 2 and b = 1 the prediction is 2 × 3 + 1 = 7, exactly the right answer

### Loss at the start and at the end
- Start predictions: 0, 0, 0, 0
- Squared errors: 9, 25, 49, 81
- MSE = (9 + 25 + 49 + 81) ÷ 4 = 164 ÷ 4 = 41
- With w = 2 and b = 1 the predictions are 3, 5, 7, 9 and MSE = 0

## Step 3: Questions and answers
**Question 1:** With w = 0 and b = 0, what is the prediction for 3 years?
A) 1  B) 3  C) 0  D) 7
**Answer: C.** 0 × 3 + 0 = 0.

**Question 2:** With w = 2 and b = 1, the prediction for 5 years is
A) 7  B) 9  C) 10  D) 11
**Answer: D.** 2 × 5 + 1 = 11.

**Question 3:** What does a gradient tell us?
A) How the loss changes with a number  B) The number of rows  C) The pay  D) The file size
**Answer: A.** It guides the update.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch
torch.manual_seed(0)

x = torch.tensor([[1.], [2.], [3.], [4.]])        # inputs
y = 2 * x + 1                                      # the rule to discover: y = 2x + 1: 3, 5, 7, 9

model = torch.nn.Linear(1, 1)                      # one weight w and one bias b
torch.nn.init.zeros_(model.weight)                 # start both at 0, like the lesson
torch.nn.init.zeros_(model.bias)
opt = torch.optim.SGD(model.parameters(), lr=0.05)

for step in range(1001):
    loss = ((model(x) - y) ** 2).mean()            # mean squared error
    if step in (0, 10, 100, 1000):
        print("step", step, "loss", round(loss.item(), 4),
              "w", round(model.weight.item(), 3), "b", round(model.bias.item(), 3))
    opt.zero_grad()
    loss.backward()                                # gradients of the loss
    opt.step()                                     # update w and b
```
