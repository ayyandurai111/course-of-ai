# Lesson 5: Loss: MSE, Cross-entropy, Softmax

Goal: Compute softmax and cross-entropy.
Module: Core

## Step 1: Concept
### A loss matches the task
The loss is one number that says how wrong the network is. For predicting a number, such as a price, mean squared error is common. For choosing a class, cross-entropy is common.

### Scores are not probabilities
The last layer gives raw scores, also called logits. An email sorter gives scores 2, 1 and 0 for billing, support and sales.

### Softmax
Softmax turns scores into positive shares that add to 1. It raises e to each score and divides by the total.

### Cross-entropy
Cross-entropy looks only at the probability given to the correct class and takes minus its logarithm. A confident correct answer costs little, and a confident wrong answer costs a lot.

### Where it is used
Cross-entropy trains classifiers and also language models, which choose the next token.

## Step 2: Math
### Formula
L = −ln(pᵢ), where pᵢ = e^zᵢ ÷ Σ e^zⱼ. Turn the scores into probabilities, then take minus the log of the correct one. If you already know this formula, you can move on.

### Formula explanation
- **L** = loss. How wrong the prediction is. If billing is the correct class, L = 0.41
- **ln** = natural logarithm (read as: L N). The power to which e must be raised to get the number. For probabilities below 1 it is negative, so −ln gives a positive loss. ln(0.665) = −0.408
- **pᵢ** = probability of class i (read as: p-i). The model's probability for class i after softmax. For billing, p = 0.665
- **e** = Euler's number. A constant, about 2.718. e^z turns any score, even a negative one, into a positive number
- **zᵢ** = score of class i (read as: z-i). The raw output for class i before softmax. For billing z = 2, for support z = 1 and for sales z = 0
- **Σ** = summation (read as: sigma). Add up e^z over all the classes: 7.389 + 2.718 + 1 = 11.107. Dividing by it makes the probabilities add to 1

### Softmax
- e^2 = 7.389, e^1 = 2.718, e^0 = 1
- Total = 7.389 + 2.718 + 1 = 11.107
- 7.389 ÷ 11.107 = 0.665
- 2.718 ÷ 11.107 = 0.245
- 1 ÷ 11.107 = 0.090

### Cross-entropy
- If billing is correct: −ln(0.665) = 0.41
- If sales is correct: −ln(0.090) = 2.41
- The wrong confident case costs about six times more

## Step 3: Questions and answers
**Question 1:** Softmax outputs always add to
A) 0  B) 1  C) the score total  D) 100
**Answer: B.** They are shares.

**Question 2:** The correct class has probability 1. Loss?
A) 0.5  B) 1  C) 0  D) infinite
**Answer: C.** −ln(1) = 0.

**Question 3:** Which loss suits price prediction?
A) Accuracy  B) Softmax  C) Cross-entropy  D) MSE
**Answer: D.** It is a number.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch
import torch.nn.functional as F

scores = torch.tensor([[2., 1., 0.]])               # billing, support, sales

# Softmax by hand: e^z divided by the total
exp = torch.exp(scores)
print("e^z:", exp.round(decimals=3), "total:", round(exp.sum().item(), 3))
probs = exp / exp.sum()
print("probabilities:", probs.round(decimals=3))

# Cross-entropy: minus the log of the probability of the correct class
for correct in (0, 2):                              # 0 = billing, 2 = sales
    by_hand = -torch.log(probs[0, correct]).item()
    library = F.cross_entropy(scores, torch.tensor([correct])).item()   # takes raw scores
    print("correct class", correct, "loss by hand:", round(by_hand, 2), "library:", round(library, 2))
```
