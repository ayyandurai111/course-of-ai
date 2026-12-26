# Lesson 3: Tensors, PyTorch and GPU

Goal: Read shapes and know what a GPU does.
Module: Basics

## Step 1: Concept
### What a tensor is
A tensor is a grid of numbers with any number of directions. One number is a tensor with 0 directions, a list has 1 and a table has 2. A colour image has 3: channel, height and width.

### Shape and type
The shape lists the size in each direction. Three houses with two features have shape (3, 2). The type says how each number is stored, such as float32.

### Matrix multiplication
A layer multiplies the data by its weights in one operation. The columns of the first must equal the rows of the second, so (3, 2) times (2, 1) gives (3, 1).

### CPU and GPU
A GPU performs very many simple calculations at the same time, which suits matrix multiplication. The model and the data must be on the same device, or PyTorch raises an error.

### Where it is used
Every input, weight and output in deep learning is a tensor.

## Step 2: Math
### Formula
(m, n) × (n, k) = (m, k). The inner sizes must be equal and the outer sizes give the result shape. If you already know this formula, you can move on.

### Formula explanation
- **m** = rows of the first matrix. The number of examples. Here 3 houses
- **n** = shared size. The number of features: columns of the first matrix and rows of the second. Here 2. They must be equal
- **k** = columns of the second matrix. The number of outputs. Here 1
- **(m, n)** = shape. A tensor's size along each axis. The houses tensor has shape (3, 2): 3 rows and 2 columns
- **×** = matrix multiplication. Each row of the first matrix times the column of the second, then add. Row 1: 1 × 10 + 2 × 5 = 20

### Multiply three houses by the weights
- Weights are 10 and 5
- Row 1: 1 × 10 + 2 × 5 = 20
- Row 2: 2 × 10 + 3 × 5 = 35
- Row 3: 3 × 10 + 4 × 5 = 50
- The result has shape (3, 1)

## Step 3: Questions and answers
**Question 1:** Shape of 5 rows and 4 columns?
A) (9,)  B) (20,)  C) (4, 5)  D) (5, 4)
**Answer: D.** Rows come first.

**Question 2:** (10, 3) times (3, 2) gives
A) (10, 2)  B) (2, 10)  C) an error  D) (3, 3)
**Answer: A.** The outer sizes remain.

**Question 3:** The model is on a GPU and data on the CPU. What happens?
A) It runs faster  B) An error  C) Data is deleted  D) Nothing
**Answer: B.** They must share a device.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch

X = torch.tensor([[1., 2.], [2., 3.], [3., 4.]])   # 3 houses, 2 features each
W = torch.tensor([[10.], [5.]])                    # 2 weights as a column
print("shapes:", tuple(X.shape), tuple(W.shape), "->", tuple((X @ W).shape))
print(X @ W)                                       # matrix multiplication: (3,2) x (2,1) = (3,1)

# Element-wise operations keep the shape; reductions remove an axis
print(X * 2)
print("sum of each row:", X.sum(dim=1))

# Moving a tensor to the GPU when there is one
device = "cuda" if torch.cuda.is_available() else "cpu"
print("device:", device, "| tensor on:", X.to(device).device)
```
