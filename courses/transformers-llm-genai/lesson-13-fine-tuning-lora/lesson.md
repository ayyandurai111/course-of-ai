# Lesson 13: Fine-tuning: SFT, LoRA, QLoRA

Goal: Count what LoRA trains.
Module: Adapting models

## Step 1: Concept
### Supervised fine-tuning
Supervised fine-tuning, SFT, trains a pretrained model on pairs of an input and a good answer. It teaches a style, format or task.

### Try simpler things first
Better prompts or retrieval of documents may solve the problem without training. Fine-tune when behaviour must be consistent and you have good examples and a test set.

### LoRA
LoRA freezes the original weights and learns the change as a product of two thin matrices. For a 1000 by 1000 matrix with rank 8 that is 16000 numbers instead of 1000000.

### QLoRA
QLoRA keeps the frozen base model in 4-bit form and trains LoRA matrices on top. This lowers memory use a lot.

### Where it is used
LoRA is used to adapt open models to a company’s tone, forms and domain, with one small adapter per task.

## Step 2: Math
### Formula
W_new = W + B A. Keep W fixed and add the product of the two small trained matrices. Libraries also multiply by a scaling factor. If you already know this formula, you can move on.

### Formula explanation
- **W_new** = adapted weights (read as: W new). The weights used at prediction time: the frozen weights plus the small learned change
- **W** = frozen weights. The original pretrained matrix, never changed during LoRA training. Here 1,000 by 1,000
- **B** = tall thin matrix. One of the two small matrices that are trained. Here 1,000 by 8
- **A** = short wide matrix. The other small trained matrix. Here 8 by 1,000
- **r** = rank. The small shared size of B and A. Here r = 8. A bigger r can learn a richer change but costs more numbers
- **B A** = low-rank update. The product of B and A is as large as W but is built from few numbers. For B = (1, 2) as a column and A = (3, 0, 1) as a row: rows (3, 0, 1) and (6, 0, 2)

### A tiny product and the count
- B is (1, 2) as a column and A is (3, 0, 1) as a row
- B A has rows (3, 0, 1) and (6, 0, 2): 5 numbers describe 6 cells
- Full update: 1000 × 1000 = 1000000
- LoRA: 1000 × 8 + 8 × 1000 = 16000
- Share: 16000 ÷ 1000000 = 1.6 percent

## Step 3: Questions and answers
**Question 1:** LoRA trains
A) all original weights  B) small added matrices  C) only the tokenizer  D) nothing
**Answer: B.** The base stays frozen.

**Question 2:** A 100 by 100 matrix with rank 2 adds how many numbers?
A) 4  B) 10000  C) 400  D) 200
**Answer: C.** 100 × 2 + 2 × 100.

**Question 3:** What should exist before fine-tuning?
A) A bigger screen  B) No examples  C) A GAN  D) A test set
**Answer: D.** Otherwise improvement cannot be measured.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch

# A tiny low-rank product: 5 numbers describe a matrix of 6 cells
B = torch.tensor([[1.], [2.]])                    # 2 x 1
A = torch.tensor([[3., 0., 1.]])                  # 1 x 3
print("B @ A:\n", B @ A)

# The saving for a big weight matrix
d, r = 1000, 8
full, lora = d * d, d * r + r * d
print("full update:", full, "numbers | LoRA:", lora, "numbers | share:", lora / full * 100, "percent")

# LoRA as a layer: W stays frozen, only B and A are trained
class LoRALinear(torch.nn.Module):
    def __init__(self, d, r):
        super().__init__()
        self.W = torch.nn.Linear(d, d, bias=False)
        self.W.weight.requires_grad = False                    # frozen
        self.B = torch.nn.Parameter(torch.zeros(d, r))          # starts at 0: the model begins unchanged
        self.A = torch.nn.Parameter(torch.randn(r, d) * 0.01)
    def forward(self, x):
        return self.W(x) + x @ (self.B @ self.A).T              # W x + (B A) x

layer = LoRALinear(100, 8)
trainable = sum(p.numel() for p in layer.parameters() if p.requires_grad)
print("trainable:", trainable, "of", sum(p.numel() for p in layer.parameters()))
```
