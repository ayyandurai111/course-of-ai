# Lesson 10: Self-supervised and Contrastive Learning

Goal: Compute a contrastive loss.
Module: Representation learning

## Step 1: Concept
### Labels for free
Self-supervised learning creates the training target from the data itself. Guessing a hidden word or a hidden image patch are examples.

### Positive and negative pairs
Contrastive learning pulls together two views of the same item and pushes apart different items. Two crops of one photo form a positive pair.

### The scores
For one anchor the positive has similarity 0.9 and two negatives have 0.2 and 0.1. The loss is small when the positive clearly wins.

### Collapse
If every item got the same vector, all views would match and nothing would be learned. Negatives or special design choices prevent this collapse.

### Where it is used
These methods pretrain vision, speech and text models before a small labelled task.

## Step 2: Math
### Formula
L = −ln(e^(s₊ ÷ τ) ÷ Σ e^(s ÷ τ)). Softmax over the positive and negatives, then minus the log of the positive share. If you already know this formula, you can move on.

### Formula explanation
- **L** = contrastive loss. Low when the positive pair is more similar than the negatives. Here L = 0.37
- **s₊** = positive similarity (read as: s plus). The similarity between two views of the same thing. Here s₊ = 0.9
- **s** = similarity. The similarity between the anchor and any candidate: 0.9 for the positive, 0.2 and 0.1 for the negatives
- **τ** = temperature (read as: tau). Sharpens or softens the comparison. Dividing by τ = 0.5 turns 0.9, 0.2, 0.1 into 1.8, 0.4, 0.2
- **Σ** = summation (read as: sigma). Add e^(s ÷ τ) over the positive and all negatives: 6.050 + 1.492 + 1.221 = 8.763
- **share** = positive share. e^(s₊ ÷ τ) ÷ Σ is the softmax probability of picking the positive. 6.050 ÷ 8.763 = 0.690, and −ln(0.690) = 0.37

### Compute the loss
- Divide by 0.5: 1.8, 0.4, 0.2
- e to each: 6.050, 1.492, 1.221
- Total: 8.763
- Positive share: 6.050 ÷ 8.763 = 0.690
- L = −ln(0.690) = 0.37

## Step 3: Questions and answers
**Question 1:** In contrastive learning a positive pair is
A) two negatives  B) two random items  C) two views of one item  D) a label and a number
**Answer: C.** They should be close.

**Question 2:** If the positive similarity rises, the loss
A) is unchanged  B) turns negative  C) rises  D) falls
**Answer: D.** Its probability grows.

**Question 3:** Collapse means
A) all inputs get nearly the same vector  B) loss is large  C) data is lost  D) the GPU fails
**Answer: A.** The vectors carry no information.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch
import torch.nn.functional as F

sims = torch.tensor([[0.9, 0.2, 0.1]])                       # similarity to the positive first, then two negatives
tau = 0.5

logits = sims / tau                                          # divide by the temperature
print("divided by tau:", logits)
exp = torch.exp(logits)
print("e to each:", exp.round(decimals=3), "total:", round(exp.sum().item(), 3))
share = exp[0, 0] / exp.sum()
print("positive share:", round(share.item(), 3), "-> loss:", round(-torch.log(share).item(), 2))

# The library does the same: cross-entropy with the positive as class 0
print("cross_entropy:", round(F.cross_entropy(logits, torch.tensor([0])).item(), 2))

# A smaller tau makes the loss react more strongly to the gap between positive and negatives
for t in (1.0, 0.5, 0.1):
    print("tau", t, "loss", round(F.cross_entropy(sims / t, torch.tensor([0])).item(), 3))
```
