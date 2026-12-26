# Lesson 2: Self-Attention

Goal: Compute one self-attention output.
Module: Attention

## Step 1: Concept
### Context changes meaning
The word bank means different things in river bank and bank loan. Self-attention lets every token collect information from the other tokens of the same text.

### Query, key and value
Each token makes three vectors by multiplying its embedding with three learned matrices. The query says what it looks for, the key says what it offers and the value is what it passes on.

### Scores and weights
The query is compared with every key by a dot product, scaled, and turned into weights by softmax. Our query is (1, 0) and the keys are (1, 0), (0, 1) and (1, 1).

### Mix the values
The output is the weighted sum of the values. With values (2, 0), (0, 2) and (1, 1) it is about (1.20, 0.80).

### Heads and masks
Multi-head attention runs several attentions side by side and joins the results. A text generator also uses a causal mask, so a token cannot look at tokens that come after it.

### Where it is used
Self-attention is the core operation of Transformer models.

## Step 2: Math
### Formula
Attention = softmax(Q Kᵀ ÷ √d) V. Compare queries with keys, scale, apply softmax and mix the values. If you already know this formula, you can move on.

### Formula explanation
- **Q** = query matrix. What each token is looking for. In our example the query row is (1, 0)
- **Kᵀ** = transposed key matrix (read as: K transpose). The keys, turned on their side so every query can be multiplied with every key. K holds what each token offers
- **d** = key size. The number of numbers in a key. Here d = 2
- **√d** = square root of d (read as: root d). Dividing by it keeps the scores from growing with d, which would make softmax too sharp. √2 = 1.414
- **softmax** = softmax function. Turns scores into positive shares that add to 1 by taking e to each score and dividing by the total. Our scores become 0.401, 0.198 and 0.401
- **V** = value matrix. The information that gets mixed. The rows are (2, 0), (0, 2) and (1, 1), and the output is their weighted mix (1.20, 0.80)

### Scores and weights
- Dot products: 1, 0, 1
- Divide by 1.414: 0.707, 0, 0.707
- e to each: 2.028, 1, 2.028, total 5.056
- Weights: 0.401, 0.198, 0.401

### Weighted values
- First part: 0.401 × 2 + 0.198 × 0 + 0.401 × 1 = 1.20
- Second part: 0.401 × 0 + 0.198 × 2 + 0.401 × 1 = 0.80
- Output = (1.20, 0.80)

## Step 3: Questions and answers
**Question 1:** Which vector is compared with the keys?
A) Label  B) Value  C) Query  D) Output
**Answer: C.** The query is matched to keys.

**Question 2:** Why divide by the square root of the key size?
A) To sort tokens  B) To add a mask  C) To save memory  D) To keep scores from growing too large
**Answer: D.** Large scores make softmax very sharp.

**Question 3:** A causal mask stops a token from seeing
A) later tokens  B) earlier tokens  C) any token  D) itself
**Answer: A.** Only past and present are visible.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch
import torch.nn.functional as F

q = torch.tensor([1., 0.])                                       # the query
K = torch.tensor([[1., 0.], [0., 1.], [1., 1.]])                 # three keys
V = torch.tensor([[2., 0.], [0., 2.], [1., 1.]])                 # three values
d = 2

scores = K @ q                                                   # dot product of the query with each key
print("dot products:", scores)
scaled = scores / d ** 0.5                                       # divide by the square root of d
print("scaled:", scaled.round(decimals=3))
weights = torch.softmax(scaled, dim=0)                           # shares that add up to 1
print("attention weights:", weights.round(decimals=3), "sum:", round(weights.sum().item(), 2))
output = weights @ V                                             # mix the values
print("output:", output.round(decimals=2))

# PyTorch has this built in
built_in = F.scaled_dot_product_attention(q.view(1, 1, 2), K.view(1, 3, 2), V.view(1, 3, 2))
print("built-in:", built_in.view(-1).round(decimals=2))
```
