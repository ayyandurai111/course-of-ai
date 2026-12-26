# Lesson 11: Autoencoders, VAE, GANs

Goal: Compare three generative ideas.
Module: Generative models

## Step 1: Concept
### Autoencoder
An autoencoder squeezes an input into a short code and rebuilds it. The narrow middle forces it to keep what matters.

### Variational autoencoder
A VAE encodes each input as a mean and a spread, then draws a code from them. A penalty keeps these codes near a standard bell curve, so new codes can be sampled and decoded.

### The KL idea
KL divergence measures how different one distribution is from another. Our code with mean 1 and spread 0.5 has a KL of 0.818 from the standard curve.

### GANs
A GAN has a generator that makes samples and a discriminator that tries to tell them from real ones. Each improves against the other, but training can be unstable and may produce little variety.

### Where it is used
These ideas are used for compression, anomaly detection, image synthesis and inside larger image generators.

## Step 2: Math
### Formula
KL = 0.5 × (μ² + σ² − 1 − ln σ²). This is the KL from a bell curve with mean μ and spread σ to the standard one. If you already know this formula, you can move on.

### Formula explanation
- **KL** = KL divergence (read as: K L divergence). How far the learned bell curve is from the standard bell curve (mean 0, spread 1). The VAE adds it to its loss. Here KL = 0.818
- **μ** = mean (read as: mu). The centre of the learned bell curve for one input. Here μ = 1
- **σ** = standard deviation (read as: sigma). The spread of the learned bell curve. Here σ = 0.5, so σ² = 0.25
- **ln** = natural logarithm (read as: L N). The power to which e is raised to get the number. ln 0.25 = −1.386
- **ε** = random noise (read as: epsilon). A random number from the standard bell curve. It lets us sample while keeping the network differentiable
- **z** = sampled code. z = μ + σ × ε is the reparameterization trick. With ε = 2 the sample is 1 + 0.5 × 2 = 2

### KL and sampling
- μ² = 1 and σ² = 0.25
- ln 0.25 = −1.386
- 1 + 0.25 − 1 + 1.386 = 1.636
- KL = 0.5 × 1.636 = 0.818
- With ε = 2 the sample is z = 1 + 0.5 × 2 = 2

## Step 3: Questions and answers
**Question 1:** What forces an autoencoder to learn?
A) A large output  B) Random weights  C) Labels  D) The narrow code
**Answer: D.** It cannot copy everything.

**Question 2:** KL of a distribution with itself is
A) 0  B) infinite  C) 0.5  D) 1
**Answer: A.** No difference.

**Question 3:** In a GAN the discriminator
A) makes images  B) judges real or made  C) labels classes  D) compresses files
**Answer: B.** It is the critic.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch
torch.manual_seed(0)

mu, sigma = torch.tensor(1.0), torch.tensor(0.5)

# KL from the learned bell curve to the standard one: 0.5 * (mu^2 + sigma^2 - 1 - ln sigma^2)
parts = (mu ** 2, sigma ** 2, -1.0, -torch.log(sigma ** 2))
print("terms:", [round(float(p), 3) for p in parts], "sum:", round(float(sum(parts)), 3))
kl = 0.5 * sum(parts)
print("KL:", round(kl.item(), 3))
print("KL of the standard curve itself:", (0.5 * (0 ** 2 + 1 ** 2 - 1 - torch.log(torch.tensor(1.0)))).item())

# Reparameterization: z = mu + sigma * epsilon
print("sample with epsilon = 2:", (mu + sigma * 2.0).item())
eps = torch.randn(10000)
z = mu + sigma * eps
print("many samples: mean", round(z.mean().item(), 2), "std", round(z.std().item(), 2))
```
