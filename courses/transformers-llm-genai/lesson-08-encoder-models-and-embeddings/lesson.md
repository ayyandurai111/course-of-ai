# Lesson 8: Encoder Models (BERT) and Embedding Models

Goal: Tell readers from writers.
Module: Language models

## Step 1: Concept
### Reading both ways
An encoder such as BERT lets each token look at words on both sides. A generator looks only at earlier words.

### Masked language modelling
BERT was pretrained by hiding some tokens and guessing them from the rest. About 15 percent of tokens were chosen for guessing, so about 15 of 100.

### Fine-tuning for tasks
A small layer on top turns the encoder into a classifier or a name finder. It needs far less labelled data than training from nothing.

### Embedding models
An embedding model turns a whole text into one vector, so that texts with similar meaning are near. They are trained for this purpose, and a plain BERT average is usually weaker.

### Where it is used
Encoders and embedding models are used for search, classification, clustering and retrieval for chat systems.

## Step 2: Math
### Only counting here
About 15 percent of 100 tokens is 0.15 × 100 = 15 tokens to guess. In the five-word sentence the bank approved the loan, a causal model at the third word can see 3 words, while an encoder can see all 5 positions.

## Step 3: Questions and answers
**Question 1:** Which can use words to the right?
A) An encoder  B) Neither  C) A tokenizer  D) A causal decoder
**Answer: A.** Encoders read both ways.

**Question 2:** Which suits finding similar documents?
A) Temperature  B) An embedding model  C) Greedy decoding  D) Dropout
**Answer: B.** It gives comparable vectors.

**Question 3:** With 200 tokens and 15 percent masking, how many are chosen?
A) 3  B) 15  C) 30  D) 50
**Answer: C.** 0.15 × 200 = 30.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch
torch.manual_seed(0)

tokens = "the bank approved the loan".split()
i = 2                                                       # the position we hide
masked = tokens[:i] + ["[MASK]"] + tokens[i + 1:]
print(masked, "-> target:", tokens[i])                      # BERT is trained to fill the gap

# What each kind of model can see when it processes position i
n = len(tokens)
causal = torch.tril(torch.ones(n, n))                       # decoder (GPT): the past only
encoder = torch.ones(n, n)                                  # encoder (BERT): every position
print("words visible to the decoder:", causal[i].sum().item(), "| to the encoder:", encoder[i].sum().item())

# BERT hides about 15 percent of the tokens during training
sequence_length = 100
print("tokens to guess:", int(0.15 * sequence_length))
hidden = torch.rand(sequence_length) < 0.15                 # a random 15 percent mask
print("hidden in this random draw:", hidden.sum().item())
```
