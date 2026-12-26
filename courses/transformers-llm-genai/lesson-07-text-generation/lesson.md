# Lesson 7: Text Generation (Sampling, KV Cache)

Goal: See what temperature and top-p do.
Module: Language models

## Step 1: Concept
### One token at a time
A model outputs probabilities for the next token. We choose one, add it to the text and run again until a stop token or a length limit.

### Greedy or sampling
Greedy decoding always takes the most likely token. Sampling draws at random according to the probabilities, which gives more variety.

### Temperature
Temperature divides the scores before softmax. For scores 2, 1, 0 a temperature of 0.5 gives the top token 0.867, 1 gives 0.665 and 2 gives 0.506.

### Top-p and KV cache
Top-p keeps only the most likely tokens whose probabilities together reach p, then samples among them. A KV cache stores the keys and values of earlier tokens so they are not computed again.

### Where it is used
Every chat model uses such settings; lower temperature suits extraction and higher suits brainstorming.

## Step 2: Math
### Formula
pᵢ = e^(zᵢ ÷ T) ÷ Σ e^(zⱼ ÷ T). Divide every score by the temperature, then apply softmax. If you already know this formula, you can move on.

### Formula explanation
- **pᵢ** = token probability (read as: p-i). The chance that token i is chosen as the next token. At T = 1 the first token has 0.665
- **zᵢ** = token score (read as: z-i). The raw score the model gives token i before softmax. The scores are 2, 1 and 0
- **T** = temperature. Controls randomness. A low T (0.5) makes the likeliest token even more likely, and a high T (2) flattens the choice
- **zᵢ ÷ T** = scaled score. Each score divided by the temperature before softmax. At T = 0.5 the scores 2, 1, 0 become 4, 2, 0
- **Σ** = summation (read as: sigma). Add e^(z ÷ T) over all tokens, so the probabilities add to 1. At T = 1: 7.389 + 2.718 + 1 = 11.107
- **e** = Euler's number. A constant, about 2.718. e^z makes every score positive

### Three temperatures
- T = 1: values 7.389, 2.718, 1 give 0.665, 0.245, 0.090
- T = 0.5: scores 4, 2, 0 give 0.867, 0.117, 0.016
- T = 2: scores 1, 0.5, 0 give 0.506, 0.307, 0.186

### Top-p and cache
- At T = 1: 0.665 + 0.245 = 0.910, which reaches 0.9, so keep two
- Rescaled: 0.665 ÷ 0.910 = 0.731 and 0.245 ÷ 0.910 = 0.269
- Without a cache 4 steps process 1 + 2 + 3 + 4 = 10 tokens, with a cache 4

## Step 3: Questions and answers
**Question 1:** Lower temperature makes output
A) longer  B) shorter  C) more random  D) more predictable
**Answer: D.** The top token gets more probability.

**Question 2:** Probabilities 0.6, 0.3, 0.1 with top-p 0.8 keep
A) two tokens  B) three tokens  C) none  D) one token
**Answer: A.** 0.6 + 0.3 reaches 0.9.

**Question 3:** A KV cache saves
A) training data  B) repeated computation  C) the vocabulary  D) labels
**Answer: B.** Earlier keys and values are reused.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch
torch.manual_seed(0)

z = torch.tensor([2., 1., 0.])                      # scores of three candidate tokens

# Temperature: divide the scores by T, then softmax
for T in (0.5, 1.0, 2.0):
    print("T =", T, torch.softmax(z / T, dim=0).round(decimals=3))

# Top-p (0.9): keep the likeliest tokens until their probability reaches 0.9, then rescale
p = torch.softmax(z, dim=0)
kept = p[:2]                                         # 0.665 + 0.245 = 0.910 >= 0.9
print("top-p keeps:", kept.round(decimals=3), "rescaled:", (kept / kept.sum()).round(decimals=3))

# Sampling: pick the next token at random according to the probabilities
print("sampled token index:", torch.multinomial(p, 1).item())

# KV cache: without it each new token reprocesses the whole prefix
steps = 4
print("tokens processed without a cache:", sum(range(1, steps + 1)), "| with a cache:", steps)
```
