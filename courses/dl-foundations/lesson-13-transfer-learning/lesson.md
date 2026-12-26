# Lesson 13: Transfer Learning

Goal: Adapt a pretrained model.
Module: Vision

## Step 1: Concept
### The idea
Transfer learning starts from a model trained on a large dataset and adapts it to your task. Early layers have learned general patterns such as edges, which are useful again.

### Replace the head
The head is the last layer that gives the classes. We remove the old head and add one for our classes, for example 2: damaged and fine.

### Freeze first, then fine-tune
Freezing means the old weights do not change. First train only the new head, then unfreeze some later layers and train them with a small learning rate.

### When it helps less
It helps less when your data looks very different from the original data. Keep a test set of your own, and prepare inputs the same way the pretrained model expects.

### Where it is used
Transfer learning is used in product inspection, medical images and text classification.

## Step 2: Math
### Formula
N = d × c + c. Count one weight for every input and class pair, then one bias per class. If you already know this formula, you can move on.

### Formula explanation
- **N** = number of trainable numbers. How many parameters training will change in the new head. Here N = 1,026
- **d** = inputs to the head. The size of the vector the frozen backbone passes on. Here d = 512
- **c** = classes. How many categories the new head separates. Here c = 2
- **d × c** = weights. One weight for every pair of input and class. 512 × 2 = 1,024
- **+ c** = biases. One bias for each class. Here 2, so N = 1,024 + 2 = 1,026

### Size of the new head
- Weights: 512 × 2 = 1024
- Biases: 2
- Total: 1024 + 2 = 1026
- A ResNet-18 backbone has about 11 million numbers, which stay frozen in step 1

## Step 3: Questions and answers
**Question 1:** A head with 512 inputs and 3 classes has how many numbers, with bias?
A) 1536  B) 1539  C) 515  D) 1024
**Answer: B.** 512 × 3 + 3 = 1539.

**Question 2:** Why a small rate when fine-tuning?
A) To load faster  B) To save disk  C) To avoid destroying learned weights  D) To add classes
**Answer: C.** Large steps erase knowledge.

**Question 3:** A frozen layer
A) outputs zero  B) is random  C) is deleted  D) does not change in training
**Answer: D.** Its weights stay fixed.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch.nn as nn

# A stand-in for a big pretrained model (a real one would be loaded, e.g. a ResNet)
backbone = nn.Sequential(nn.Linear(100, 512), nn.ReLU())
for p in backbone.parameters():
    p.requires_grad = False                                 # freeze: these numbers will not change

head = nn.Linear(512, 2)                                    # the new part: d = 512 inputs, c = 2 classes
model = nn.Sequential(backbone, head)

trainable = sum(p.numel() for p in model.parameters() if p.requires_grad)
frozen = sum(p.numel() for p in model.parameters() if not p.requires_grad)
print("trainable:", trainable, "= 512 * 2 + 2 =", 512 * 2 + 2)
print("frozen:", frozen)

# Step 2, fine-tuning: unfreeze the backbone, and use a smaller learning rate for it
for p in backbone.parameters():
    p.requires_grad = True
print("trainable after unfreezing:", sum(p.numel() for p in model.parameters() if p.requires_grad))
```
