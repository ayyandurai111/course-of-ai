# Lesson 16: RNN, LSTM, GRU

Goal: See why memory fades and how gates help.
Module: Sequences and meaning

## Step 1: Concept
### Order matters
In a sentence or a sensor series the order carries meaning. A recurrent neural network reads one step at a time and keeps a hidden state as memory.

### The hidden state
The new state mixes the old state and the new input, using the same weights at every step. In our small example the state is half the old state plus the input. For inputs 1, 0, 0, 0 the states are 1, 0.5, 0.25 and 0.125.

### Why memory fades
Going back through many steps multiplies similar factors again and again. Factors below 1 make gradients vanish, and factors above 1 can make them explode.

### LSTM and GRU
LSTM and GRU add gates, numbers between 0 and 1 that decide what to keep and what to replace. This helps information last longer. An LSTM has a separate cell state and a GRU is simpler.

### Where it is used
Recurrent networks are still used for small streaming and sensor tasks, while Transformers have replaced them in most language work.

## Step 2: Math
### Formula
hₜ = w × hₜ₋₁ + xₜ. Multiply the old memory by w and add the new input. Real RNNs also apply tanh and use weight matrices. If you already know this formula, you can move on.

### Formula explanation
- **hₜ** = new hidden state (read as: h-t). The network's memory after step t. After step 2 it is 0.5
- **w** = recurrent weight. How much of the old memory is kept at each step. Here w = 0.5
- **hₜ₋₁** = previous hidden state (read as: h t minus one). The memory before this step. Before step 2 it is 1
- **xₜ** = input at step t (read as: x-t). The new input. The sequence is 1, 0, 0, 0
- **wⁿ** = repeated multiplication. The old memory is multiplied by w at every step. 0.5¹⁰ = 0.001 fades to nothing, while 1.5¹⁰ = 57.67 explodes

### Four steps
- Start memory is 0
- Step 1: 0.5 × 0 + 1 = 1
- Step 2: 0.5 × 1 + 0 = 0.5
- Step 3: 0.5 × 0.5 + 0 = 0.25
- Step 4: 0.5 × 0.25 + 0 = 0.125
- Over 10 steps: 0.5 gives 0.001 and 1.5 gives 57.67

## Step 3: Questions and answers
**Question 1:** State = 0.5 × old + x. Old 4, x = 1. New state?
A) 3  B) 2.5  C) 4.5  D) 5
**Answer: A.** 2 + 1 = 3.

**Question 2:** A factor of 0.5 over many steps makes gradients
A) explode  B) vanish  C) stay the same  D) negative
**Answer: B.** They shrink towards 0.

**Question 3:** A gate value of 1 for old memory means
A) stop training  B) forget all  C) keep all  D) add noise
**Answer: C.** Everything is kept.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch

# The lesson's simple RNN: h = 0.5 * h + x
h = 0.0
for step, x in enumerate([1, 0, 0, 0], start=1):
    h = 0.5 * h + x
    print("step", step, "memory:", h)

# Why memory fades or explodes: the same weight is multiplied at every step
print("0.5 after ten steps:", round(0.5 ** 10, 3))
print("1.5 after ten steps:", round(1.5 ** 10, 2))

# An LSTM adds gates that protect the memory (cell state c)
lstm = torch.nn.LSTM(input_size=1, hidden_size=8, batch_first=True)
out, (h_n, c_n) = lstm(torch.zeros(1, 4, 1))            # 1 sequence, 4 steps, 1 feature
print("output shape:", tuple(out.shape), "| cell state shape:", tuple(c_n.shape))
```
