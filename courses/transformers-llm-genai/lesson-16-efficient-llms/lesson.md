# Lesson 16: Efficient LLMs: Quantization, MoE, Distributed Training, Long Context

Goal: Count memory and work.
Module: Efficiency

## Step 1: Concept
### Why efficiency
Large models need a lot of memory and computation, which costs money and time. Several techniques reduce or share that load.

### Quantization
Quantization stores weights with fewer bits. A model with 7 billion weights needs about 28 GB at 32 bits, 14 at 16, 7 at 8 and 3.5 at 4, for weights alone.

### Mixture of experts
A mixture of experts layer has several feed-forward experts and a router that sends each token to a few of them. Less computation is used per token, but all experts still take memory.

### Distributed training
Training is split across many devices: data parallelism gives each device different data, while model and pipeline parallelism split the model itself.

### Long context
Plain attention compares every token with every other, so 10 times more tokens means about 100 times more comparisons. Faster kernels, sliding windows and other variants reduce this cost.

### Where it is used
These techniques let models run on smaller hardware and serve many users.

## Step 2: Math
### Formula
memory = N × bits ÷ 8. Multiply the number of weights by the bits for each and divide by 8 to get bytes. If you already know this formula, you can move on.

### Formula explanation
- **memory** = weight storage. The memory the weights occupy. A 7 billion weight model at 32 bits needs 28 GB
- **N** = number of weights. How many parameters the model has. Here N = 7 billion
- **bits** = bits per weight. How precisely each weight is stored: 32, 16, 8 or 4. Fewer bits mean a smaller but rougher model
- **÷ 8** = bits to bytes. 8 bits make 1 byte. 7 × 32 ÷ 8 = 28 billion bytes = 28 GB
- **scale** = quantization scale. The step between neighbouring stored values: the largest absolute value ÷ 127. Here 1.27 ÷ 127 = 0.01, so 1.27 becomes 127

### Memory, rounding and pairs
- 7 × 32 ÷ 8 = 28, 7 × 16 ÷ 8 = 14, 7 × 8 ÷ 8 = 7, 7 × 4 ÷ 8 = 3.5 (billion bytes)
- Values (1.27, −0.5, 0.02) with scale 1.27 ÷ 127 = 0.01 become (127, −50, 2)
- Pairs: 1000 × 1000 = 1000000 and 10000 × 10000 = 100000000

## Step 3: Questions and answers
**Question 1:** 7 billion weights at 8 bits need about
A) 7 GB  B) 3.5 GB  C) 56 GB  D) 28 GB
**Answer: A.** One byte each.

**Question 2:** In a mixture of experts, each token uses
A) all experts  B) a few experts  C) no expert  D) only the router
**Answer: B.** The router picks some.

**Question 3:** Doubling the tokens in plain attention gives about
A) half the pairs  B) 2 times the pairs  C) 4 times the pairs  D) the same pairs
**Answer: C.** It grows with the square.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch

# Memory = N * bits / 8
N = 7e9
for bits in (32, 16, 8, 4):
    print(bits, "bits ->", N * bits / 8 / 1e9, "GB")

# 8-bit quantization of three weights: store whole numbers and one scale
x = torch.tensor([1.27, -0.5, 0.02])
scale = x.abs().max() / 127                          # 1.27 / 127 = 0.01
q = torch.round(x / scale).to(torch.int8)            # whole numbers between -127 and 127
print("scale:", round(scale.item(), 4), "| stored:", q.tolist())
print("restored:", (q.float() * scale).round(decimals=2).tolist(), "| original:", x.tolist())

# Long context: attention compares every pair of tokens, so the work grows with the square
for tokens in (1000, 10000):
    print(tokens, "tokens ->", tokens * tokens, "pairs")
```
