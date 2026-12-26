# Lesson 15: Embeddings

Goal: Compare items with vectors.
Module: Sequences and meaning

## Step 1: Concept
### Numbers for words
A network needs numbers, not words. Giving each word only an index number says nothing about meaning.

### An embedding
An embedding is a list of numbers that represents an item, learned during training. Items used in similar ways get similar lists. Ours are invoice (3, 4), bill (4, 3) and holiday (−4, 3).

### Similarity
Cosine similarity compares directions. Invoice and bill score 0.96, while invoice and holiday score 0.

### More than words
Products, users, images and documents can all have embeddings. Real ones have hundreds of numbers whose single meanings are usually unclear, and they can carry bias from the training data.

### Where it is used
Embeddings power semantic search, recommendations and retrieval for language models.

## Step 2: Math
### Formula
cos = (a · b) ÷ (|a| × |b|). Take the dot product and divide by both lengths. If you already know this formula, you can move on.

### Formula explanation
- **cos** = cosine similarity (read as: cosine). How close two embeddings point in the same direction, from −1 to 1. invoice and bill give 0.96
- **a** = first embedding. The list of numbers for the first word: invoice = (3, 4)
- **b** = second embedding. The list of numbers for the second word: bill = (4, 3)
- **·** = dot product (read as: dot). Multiply matching numbers and add: 3 × 4 + 4 × 3 = 24
- **|a|** = vector length (read as: length of a). √(3² + 4²) = 5. Dividing by the lengths compares direction only: 24 ÷ (5 × 5) = 0.96

### Two comparisons
- Every vector here has length √25 = 5
- invoice · bill = 12 + 12 = 24, cos = 24 ÷ 25 = 0.96
- invoice · holiday = −12 + 12 = 0, cos = 0 ÷ 25 = 0

## Step 3: Questions and answers
**Question 1:** Cosine of (1, 0) and (1, 0)?
A) 2  B) −1  C) 0  D) 1
**Answer: D.** Same direction.

**Question 2:** Where do embedding values come from?
A) Learned in training  B) Random forever  C) Alphabet order  D) Typed by hand
**Answer: A.** Training adjusts them.

**Question 3:** A layer for 1000 words with 50 numbers each holds
A) 1050  B) 50000  C) 1000  D) 20
**Answer: B.** 1000 × 50.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch
import torch.nn.functional as F

e = {"invoice": torch.tensor([3., 4.]), "bill": torch.tensor([4., 3.]), "holiday": torch.tensor([-4., 3.])}

for word in ("bill", "holiday"):
    dot = (e["invoice"] * e[word]).sum()
    lengths = e["invoice"].norm() * e[word].norm()
    print(word, "dot:", dot.item(), "lengths:", lengths.item(), "cosine:", round((dot / lengths).item(), 2),
          "| library:", round(F.cosine_similarity(e["invoice"], e[word], dim=0).item(), 2))

# An embedding layer is a lookup table: one row of numbers per word
table = torch.nn.Embedding(1000, 50)                    # 1000 words, 50 numbers each
print("numbers in the table:", table.weight.numel())
print("the row of word number 7 has shape:", tuple(table(torch.tensor(7)).shape))
```
