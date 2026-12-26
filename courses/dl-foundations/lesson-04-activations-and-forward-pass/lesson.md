# Lesson 4: Activation Functions and the Forward Pass

Goal: Compute a forward pass by hand.
Module: Core

## Step 1: Concept
### Why a bend is needed
If layers only multiply and add, many layers collapse into one straight relation. An activation function adds a bend so the network can learn curves.

### ReLU, sigmoid and tanh
ReLU keeps positive values and turns negative values into 0. Sigmoid squeezes a value into 0 to 1, and tanh into −1 to 1. ReLU and related functions are the usual choice in hidden layers.

### The forward pass
The forward pass sends the input through each layer in order until the output. Our input is (1, 2) and there are two hidden neurons and one output neuron.

### Dead and saturated units
A ReLU neuron that is always negative gives 0 and stops learning. Sigmoid and tanh become flat for large values, which makes gradients small.

### Where it is used
Every prediction a trained network makes is one forward pass.

## Step 2: Math
### Formula
h = ReLU(W x + b). Multiply the weights by the input, add the bias, then turn negatives into 0. If you already know this formula, you can move on.

### Formula explanation
- **h** = hidden values. The outputs of the hidden layer. Here h = (0, 0.5)
- **ReLU** = rectified linear unit (read as: re-loo). An activation: keep positive numbers and turn negative numbers into 0, max(0, z). ReLU(−1) = 0 and ReLU(0.5) = 0.5. It is what lets a network learn curves and not only straight lines
- **W** = weight matrix. One row of weights for each neuron. Here the rows are (1, −1) and (0.5, 0.5)
- **x** = input. The numbers fed into the layer. Here x = (1, 2)
- **b** = bias. One constant per neuron. Here b = (0, −1)
- **W x + b** = pre-activation. The weighted sum before ReLU. Neuron 1: 1 × 1 + (−1) × 2 + 0 = −1. Neuron 2: 0.5 × 1 + 0.5 × 2 − 1 = 0.5

### Hidden layer
- Neuron 1: 1 × 1 + (−1) × 2 + 0 = −1
- Neuron 2: 0.5 × 1 + 0.5 × 2 − 1 = 0.5
- ReLU gives (0, 0.5)

### Output neuron
- Output weights are 2 and 4, bias 1
- 2 × 0 + 4 × 0.5 + 1 = 3
- As a probability, sigmoid(3) = 0.953

## Step 3: Questions and answers
**Question 1:** ReLU(−4) is
A) 0  B) −4  C) 1  D) 4
**Answer: A.** Negative values become 0.

**Question 2:** Why are activations needed?
A) To save memory  B) So the network can learn curves  C) To remove weights  D) To load data
**Answer: B.** They make it non-linear.

**Question 3:** Which maps to 0 to 1?
A) None  B) ReLU  C) Sigmoid  D) Tanh
**Answer: C.** Sigmoid gives 0 to 1.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch

x = torch.tensor([1., 2.])
W = torch.tensor([[1., -1.], [0.5, 0.5]])          # 2 hidden neurons
b = torch.tensor([0., -1.])

z = W @ x + b                                      # weighted sums, before the activation
h = torch.relu(z)                                  # negatives become 0
print("z:", z, "-> h:", h)

out = torch.tensor([2., 4.]) @ h + 1               # output neuron: weights 2 and 4, bias 1
print("output:", out.item(), "| as a probability:", round(torch.sigmoid(out).item(), 3))

# What ReLU does to a range of numbers
print(torch.relu(torch.tensor([-2., -1., 0., 1., 2.])))
```
