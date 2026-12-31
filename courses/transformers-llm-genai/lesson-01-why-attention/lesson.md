# Lesson 1: Why Attention Arrived

Goal: Understand what problem attention solves.
Module: Attention

## Step 1: Concept
### What you will study in this course

This course has four parts, in this order.

- **Transformers:** attention, the Transformer block, tokenization and a small GPT.
- **Language models:** pretraining, text generation and encoder models.
- **Images and generation:** vision models, self-supervised learning, VAE, GANs and diffusion.
- **Improving and running models:** fine-tuning, reinforcement learning, alignment and efficiency.

### The bottleneck
Older translation networks read a whole sentence with a recurrent network and squeezed it into one fixed list of numbers. For long sentences, early details were easily lost.

### Look back
Attention lets the model look at every input position while producing each output. It gives each position a weight that says how much to use it.

### Weights add to 1
The weights are positive and add to 1, so they are shares. Three positions have values 10, 20 and 30 with weights 0.1, 0.2 and 0.7.

### From helper to foundation
Attention was first added on top of recurrent networks. The Transformer of 2017 removed the recurrence and built the model mainly from attention, so positions can be processed in parallel during training.

### Where it is used
Attention is used in language models, translation, speech recognition and vision models.

## Step 2: Math
### Formula
c = Σ aᵢ vᵢ. Multiply each value by its weight and add. If you already know this formula, you can move on.

### Formula explanation
- **c** = context value. The mixed value a position receives after attention: a blend of the values it looked at, weighted by attention. Here c = 26
- **Σ** = summation (read as: sigma). Add up the weighted values: 1 + 4 + 21 = 26. With i = 1 below and n above, let i go from 1 to n and add every term
- **aᵢ** = attention weight (read as: a-i). How much attention position i receives. The weights are positive and add to 1: 0.1, 0.2 and 0.7
- **vᵢ** = value at position i (read as: v-i). The information stored at position i. Here the values are 10, 20 and 30
- **aᵢ vᵢ** = weighted value. A value multiplied by its weight, for example 0.7 × 30 = 21. Large weights let a position dominate the mix

### Weighted mix
- 0.1 × 10 = 1
- 0.2 × 20 = 4
- 0.7 × 30 = 21
- c = 1 + 4 + 21 = 26

## Step 3: Questions and answers
**Question 1:** What do attention weights add to?
A) 0  B) 1  C) the value total  D) 100
**Answer: B.** They are shares.

**Question 2:** Values 4 and 8 with weights 0.5 and 0.5 give
A) 8  B) 12  C) 6  D) 4
**Answer: C.** 2 + 4 = 6.

**Question 3:** What did the Transformer remove?
A) Weights  B) Training  C) Attention  D) Recurrence
**Answer: D.** It is built mainly on attention.

## Step 4: Code (Google Colab)
Practice: open colab.research.google.com, create a new notebook, paste this into one cell and press run.

```python
import torch

values = torch.tensor([10., 20., 30.])        # what each position knows
weights = torch.tensor([0.1, 0.2, 0.7])       # attention weights: positive, adding to 1

print("weights add up to:", round(weights.sum().item(), 2))
print("weighted values:", weights * values)
print("context value c:", round((weights * values).sum().item(), 2))
print("plain average for comparison:", values.mean().item())     # attention focuses; an average does not
```
