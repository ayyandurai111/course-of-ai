# Lesson 15: Alignment: RLHF, DPO, Reasoning Models

Goal: Turn a preference into a probability.
Module: Alignment and RL

## Step 1: Concept
### Why alignment
A base model continues text, including unhelpful or harmful text. Alignment trains it to follow instructions and to behave as people intend.

### Preference data
People or an AI judge compare two answers and say which is better. Comparing is often easier than writing a perfect answer.

### RLHF
RLHF trains a reward model on the comparisons and then uses reinforcement learning to raise the reward of the model’s answers. It also penalises drifting too far from the starting model.

### DPO
Direct Preference Optimization trains on the comparisons without a separate reward model or an RL loop. It raises the chosen answer’s probability relative to the rejected one.

### Reasoning models and limits
Reasoning models are trained to write intermediate steps before answering, often with rewards for checkable results. Written steps may not show the real cause of an answer, and models can learn to please the reward.

### Where it is used
These methods are used to prepare chat assistants and coding models.

## Step 2: Math
### Formula
P(A over B) = 1 ÷ (1 + e^−(r_A − r_B)). Take the reward difference and pass it through the sigmoid. If you already know this formula, you can move on.

### Formula explanation
- **P** = preference probability. The chance that people prefer answer A to answer B, according to the reward model. Here P = 0.731
- **r_A** = reward of answer A (read as: r A). The score the reward model gives answer A. Here r_A = 2
- **r_B** = reward of answer B (read as: r B). The score the reward model gives answer B. Here r_B = 1
- **r_A − r_B** = reward difference. A bigger difference makes the preference more certain. 2 − 1 = 1
- **e** = Euler's number. A constant, about 2.718. e^(−1) = 0.368, so P = 1 ÷ (1 + 0.368) = 0.731
- **−ln P** = loss (read as: minus log P). Training makes the chosen answer score higher. If A was chosen, the loss is −ln(0.731) = 0.313

### Reward model for one comparison
- Difference: 2 − 1 = 1
- e^−1 = 0.368
- P = 1 ÷ 1.368 = 0.731
- A was chosen, so the loss is −ln(0.731) = 0.313
- If the rewards were reversed, P = 0.269 and the loss 1.313

## Step 3: Questions and answers
**Question 1:** Equal rewards for A and B give P(A) of
A) 0  B) 0.73  C) 1  D) 0.5
**Answer: D.** sigmoid(0) = 0.5.

**Question 2:** Which method needs no separate reward model?
A) DPO  B) Both need one  C) Neither trains  D) RLHF
**Answer: A.** DPO uses the comparisons directly.

**Question 3:** Reward hacking means
A) stealing data  B) scoring well without doing what was meant  C) faster training  D) a bigger model
**Answer: B.** The measure is gamed.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import math

def preference(r_a, r_b):
    return 1 / (1 + math.exp(-(r_a - r_b)))       # P(A over B) = sigmoid of the reward difference

print("reward A, reward B, P(A over B), loss if A was chosen")
for r_a, r_b in [(2, 1), (1, 1), (1, 2)]:
    p = preference(r_a, r_b)
    print(r_a, r_b, round(p, 3), round(-math.log(p), 3))

print("e^-1 =", round(math.exp(-1), 3))
# The loss is small when the model already prefers the chosen answer, and large when it does not
```
