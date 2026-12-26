# Lesson 5: Building a Small GPT

Goal: Follow shapes from ids to the next token.
Module: Language models

## Step 1: Concept
### The goal
A GPT style model predicts the next token from the tokens before it. Every position in a text gives one training example.

### Input layers
Each token id looks up an embedding, and a position embedding is added. Our tiny model has a vocabulary of 100, a width of 32 and a length of 8.

### Blocks and output
Several causal Transformer blocks keep the shape (8, 32). A final linear layer turns it into (8, 100), one score for every vocabulary token at every position.

### Training
The target is the input shifted by one token, and the loss is cross-entropy. At the start the loss should be near 4.61.

### Where it is used
The same design, made far larger and trained on far more text, underlies many chat models.

## Step 2: Math
### Formula
embedding numbers = V × D + T × D. Count the token table and the position table. If you already know this formula, you can move on.

### Formula explanation
- **V** = vocabulary size. The number of different tokens the model knows. Here V = 100. The blocks and the output layer have more numbers, not counted here
- **D** = model width. The number of numbers used for each token. Here D = 32
- **T** = context length. How many tokens the model can look at at once. Here T = 8
- **V × D** = token table. One row of D numbers for every token. 100 × 32 = 3,200
- **T × D** = position table. One row of D numbers for every position. 8 × 32 = 256, so the two tables hold 3,456 numbers

### Count and check
- Token table: 100 × 32 = 3200
- Position table: 8 × 32 = 256
- Together: 3200 + 256 = 3456
- An untrained model spreads probability evenly: 1 ÷ 100 each, so loss = ln 100 = 4.61

## Step 3: Questions and answers
**Question 1:** Input tokens are A B C. Targets are
A) A B C  B) B C D  C) C B A  D) A A A
**Answer: B.** Each position predicts the next token.

**Question 2:** Which mask does a GPT use?
A) Label  B) None  C) Causal  D) Random
**Answer: C.** It may not see the future.

**Question 3:** Vocabulary 100, width 32. Embedding table size?
A) 68  B) 800  C) 132  D) 3200
**Answer: D.** 100 × 32.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import math
import torch
import torch.nn as nn
torch.manual_seed(0)

V, D, T = 100, 32, 8                                           # vocabulary, width, context length
tok, pos = nn.Embedding(V, D), nn.Embedding(T, D)              # token table and position table
block = nn.TransformerEncoderLayer(D, 4, 128, batch_first=True, norm_first=True, dropout=0)
head = nn.Linear(D, V)                                         # scores for every token of the vocabulary

ids = torch.randint(0, V, (1, T))                              # a random sentence of 8 tokens
mask = nn.Transformer.generate_square_subsequent_mask(T)       # a token may not look at later tokens
h = block(tok(ids) + pos(torch.arange(T)), src_mask=mask)
logits = head(h)
print("output shape:", tuple(logits.shape))
print("embedding numbers:", tok.weight.numel(), "+", pos.weight.numel(), "=", tok.weight.numel() + pos.weight.numel())

# An untrained model guesses evenly, so its loss is about ln(V)
loss = nn.functional.cross_entropy(logits[0, :-1], ids[0, 1:])
print("loss now:", round(loss.item(), 2), "| ln(100) =", round(math.log(V), 3))
```
