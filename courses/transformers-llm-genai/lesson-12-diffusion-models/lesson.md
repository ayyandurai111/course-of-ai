# Lesson 12: Diffusion Models

Goal: Add noise and take it away.
Module: Generative models

## Step 1: Concept
### The idea
A diffusion model learns to remove noise. Once it can clean a slightly noisy image, repeating that step can turn pure noise into a new image.

### Forward process
The forward process adds a little Gaussian noise many times. It has no learned weights.

### Jump to any step
We can reach any step in one calculation from the clean data. Our clean data is (4, 2), the kept signal is 0.64 and the noise is (1, −1), giving (3.8, 1.0).

### What the network learns
The network sees the noisy data and the step number and predicts the noise. The loss is the mean squared error between predicted and true noise.

### Sampling and guidance
To generate, we start from random noise and denoise over many steps. A text prompt can guide each step, and many systems work in a smaller latent space to save computation.

### Where it is used
Diffusion models are used to generate and edit images, video and audio.

## Step 2: Math
### Formula
xₜ = √ᾱ × x₀ + √(1 − ᾱ) × ε. Shrink the clean data, shrink the noise and add them. If you already know this formula, you can move on.

### Formula explanation
- **xₜ** = noisy data at step t (read as: x-t). The data after t noising steps. Here xₜ = (3.8, 1.0)
- **ᾱ** = kept signal share (read as: alpha bar). How much of the original signal remains after all the steps so far. Two steps that each keep 0.8 give ᾱ = 0.8 × 0.8 = 0.64
- **x₀** = clean data (read as: x-zero). The original data point before any noise. Here x₀ = (4, 2)
- **ε** = true Gaussian noise (read as: epsilon). The random noise that was added, drawn from a bell curve. Here ε = (1, −1)
- **√** = square root (read as: root). √0.64 = 0.8 scales the signal and √0.36 = 0.6 scales the noise
- **ε̂** = predicted noise (read as: epsilon hat). What the network guesses the noise was. Training makes ε̂ close to ε. Here ε̂ = (0.8, −0.8)

### Make the noisy data
- Two noise steps each keep 0.8 of the signal share: 0.8 × 0.8 = 0.64
- First part: 0.8 × 4 + 0.6 × 1 = 3.8
- Second part: 0.8 × 2 + 0.6 × (−1) = 1.0

### Predict and recover
- Predicted noise is (0.8, −0.8), true noise is (1, −1)
- Loss = (0.04 + 0.04) ÷ 2 = 0.04
- Estimate: (3.8 − 0.6 × 0.8) ÷ 0.8 = 4.15
- Estimate: (1.0 + 0.6 × 0.8) ÷ 0.8 = 1.85
- With the exact noise we would get back (4, 2)

## Step 3: Questions and answers
**Question 1:** Which part is learned?
A) Predicting the noise  B) The random seed  C) The file format  D) Adding noise
**Answer: A.** The reverse direction needs a model.

**Question 2:** If the kept signal is 1, the noisy data is
A) pure noise  B) the clean data  C) zero  D) doubled
**Answer: B.** No noise is added.

**Question 3:** Clean 2, kept signal 0.64, noise 0. Noisy value?
A) 1.28  B) 2  C) 1.6  D) 0.8
**Answer: C.** 0.8 × 2 = 1.6.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch

x0 = torch.tensor([4., 2.])                       # clean data
eps = torch.tensor([1., -1.])                     # the noise that is added
abar = 0.8 * 0.8                                  # two noising steps, each keeps 0.8 of the signal
print("kept signal share:", abar, "| signal weight:", abar ** 0.5, "| noise weight:", round((1 - abar) ** 0.5, 2))

xt = abar ** 0.5 * x0 + (1 - abar) ** 0.5 * eps   # forward process: add noise in one jump
print("noisy data:", xt)

pred = torch.tensor([0.8, -0.8])                  # an imperfect noise prediction from the network
print("training loss:", round(((pred - eps) ** 2).mean().item(), 2))

# Undo the noise using the prediction: x0 = (xt - sqrt(1 - abar) * noise) / sqrt(abar)
print("estimate of the clean data:", ((xt - (1 - abar) ** 0.5 * pred) / abar ** 0.5).round(decimals=2))
print("with the exact noise:", ((xt - (1 - abar) ** 0.5 * eps) / abar ** 0.5).round(decimals=2))
```
