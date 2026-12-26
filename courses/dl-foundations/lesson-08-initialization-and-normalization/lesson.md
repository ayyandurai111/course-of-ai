# Lesson 8: Initialization and Normalization

Goal: Choose a start and normalise values.
Module: Training

## Step 1: Concept
### Why the start matters
If all weights start equal, neurons in a layer compute the same thing and stay copies. So weights start as small random numbers.

### The right size
Weights that are too large make signals grow layer by layer, and too small make them fade. He initialization, used with ReLU, sets the variance to 2 divided by the number of inputs.

### Normalization
Normalization rescales values to mean 0 and spread 1 inside the network. Values 10, 20 and 30 become −1.22, 0 and 1.22.

### Batch norm and layer norm
Batch normalization computes the mean and spread across the examples of a batch, for each feature. Layer normalization computes them across the features of one example. Learned scale and shift numbers let the network undo the change where useful.

### Where it is used
Good initialization and normalization are what let deep networks train steadily.

## Step 2: Math
### Formula
z = (x − μ) ÷ σ. Subtract the mean and divide by the standard deviation. If you already know this formula, you can move on.

### Formula explanation
- **z** = normalised value (read as: zee). The value after normalising: how many standard deviations it lies from the mean. The value 30 becomes z = 1.22
- **x** = value. The number before normalising. Here x = 30
- **μ** = mean (read as: mu). The average of the values: (10 + 20 + 30) ÷ 3 = 20
- **σ** = standard deviation (read as: sigma). The typical distance from the mean: √(200 ÷ 3) = 8.16
- **x − μ** = deviation from the mean. How far a value is from the average. 30 − 20 = 10
- **÷ σ** = divide by the spread. Puts every column on the same scale, which keeps training stable. 10 ÷ 8.16 = 1.22

### Normalise three values
- Mean = (10 + 20 + 30) ÷ 3 = 20
- Squared gaps: 100, 0, 100
- Variance = 200 ÷ 3 = 66.67, σ = 8.16
- −10 ÷ 8.16 = −1.22, 0 ÷ 8.16 = 0, 10 ÷ 8.16 = 1.22
- He start with 200 inputs: variance = 2 ÷ 200 = 0.01, spread 0.1

## Step 3: Questions and answers
**Question 1:** Mean of 10, 20, 30?
A) 20  B) 15  C) 60  D) 30
**Answer: A.** 60 ÷ 3 = 20.

**Question 2:** He variance for 100 inputs?
A) 0.5  B) 0.02  C) 2  D) 100
**Answer: B.** 2 ÷ 100 = 0.02.

**Question 3:** Which norm does not depend on other examples in the batch?
A) Neither  B) Batch norm  C) Layer norm  D) Both
**Answer: C.** It works inside one example.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch
torch.manual_seed(0)

x = torch.tensor([10., 20., 30.])
mu, sigma = x.mean(), x.std(correction=0)         # mean and standard deviation
print("mean:", mu.item(), "std:", round(sigma.item(), 2))
print("normalised by hand:", ((x - mu) / sigma).round(decimals=2))
print("LayerNorm:", torch.nn.LayerNorm(3, elementwise_affine=False)(x).round(decimals=2))

# Initialization: He initialization keeps the spread of the signals steady (variance 2 / inputs)
layer = torch.nn.Linear(200, 100)
torch.nn.init.kaiming_normal_(layer.weight, nonlinearity="relu")
print("weight spread:", round(layer.weight.std().item(), 3), "(expected about", round((2 / 200) ** 0.5, 3), ")")
```
