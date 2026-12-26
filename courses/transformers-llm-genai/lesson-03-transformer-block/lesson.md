# Lesson 3: Transformer Block

Goal: Name the parts of a block.
Module: Transformers

## Step 1: Concept
### One repeated unit
A Transformer is a stack of similar blocks. Each block takes one vector per token and returns vectors of the same size.

### Two sublayers
The first sublayer is self-attention, which mixes information between tokens. The second is a feed-forward network, which works on each token separately.

### Residual connections
Each sublayer adds its result to its input. With input (1, 2) and attention output (0.5, −1) the sum is (1.5, 1), and adding the feed-forward output (0.5, 1) gives (2, 2).

### Normalization and position
Layer normalization keeps values in a steady range, and many current models apply it before each sublayer. Attention alone ignores order, so position information is added.

### Where it is used
Encoder models, decoder models and vision transformers are all built from such blocks.

## Step 2: Math
### Formula
y = x + F(x). Each sublayer only has to learn what to add to its input. If you already know this formula, you can move on.

### Formula explanation
- **y** = sublayer result. What comes out after a sublayer and its residual addition. After attention, y = (1.5, 1)
- **x** = sublayer input. The token's vector entering the sublayer. Here x = (1, 2)
- **F(x)** = sublayer output (read as: F of x). What attention (or the feed-forward network) computes from x. Here F(x) = (0.5, −1) from attention
- **+** = residual addition. Adds the input back, number by number: (1 + 0.5, 2 − 1) = (1.5, 1). The sublayer only has to learn the change

### Two additions
- After attention: (1 + 0.5, 2 − 1) = (1.5, 1)
- After feed-forward: (1.5 + 0.5, 1 + 1) = (2, 2)
- The shape stays 2 numbers for this token

## Step 3: Questions and answers
**Question 1:** Which sublayer passes information between tokens?
A) Layer norm  B) Softmax  C) Feed-forward  D) Self-attention
**Answer: D.** Attention mixes tokens.

**Question 2:** Input (1, 1) and sublayer output (2, −1) give
A) (3, 0)  B) (1, 2)  C) (−1, 2)  D) (2, −1)
**Answer: A.** Add them.

**Question 3:** Why add position information?
A) To save space  B) Attention alone ignores order  C) To remove tokens  D) To train faster
**Answer: B.** Order matters in language.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch
import torch.nn as nn

x = torch.tensor([1., 2.])
after_attention = x + torch.tensor([0.5, -1.])                   # y = x + F(x), with F(x) from attention
after_ffn = after_attention + torch.tensor([0.5, 1.])            # again, with F(x) from the feed-forward layer
print("after attention:", after_attention, "| after feed-forward:", after_ffn)

# A real Transformer block (pre-norm): attention and feed-forward, each with a residual connection
block = nn.TransformerEncoderLayer(d_model=8, nhead=2, dim_feedforward=32, batch_first=True, norm_first=True)
tokens = torch.randn(1, 4, 8)                                    # 1 sentence, 4 tokens, 8 numbers each
print("shape in:", tuple(tokens.shape), "| shape out:", tuple(block(tokens).shape))   # the same
print("numbers in one block:", sum(p.numel() for p in block.parameters()))
```
