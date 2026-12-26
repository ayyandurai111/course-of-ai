# Lesson 3: Gaussian Mixture Models

Goal: Give each point a probability for each group.
Module: Clustering

## Step 1: Concept
### Hard and soft groups
k-means puts each point in exactly one group. A Gaussian mixture model instead gives a probability for every group. Six delivery times in minutes are 18, 20, 22 from nearby orders and 34, 40, 46 from far orders.

### A Gaussian is a bell curve
A Gaussian is a bell shaped curve set by a mean and a variance. The mean is the centre and the variance says how wide the curve is. The near group has mean 20 and variance 2.67, and the far group has mean 40 and variance 24.

### The mixture
A mixture adds the curves, each with a weight that says how common that group is. Each group here holds 3 of the 6 orders, so each weight is 0.5.

### EM finds the curves
We usually do not know which order belongs where, so the Expectation-Maximisation method alternates two actions. The E step computes each point’s probability for each group. The M step recomputes means, variances and weights using those probabilities, and this repeats until they stop changing.

### Where it is used
Gaussian mixtures are used when groups overlap or have different widths, such as customer behaviour, sensor states and speaker sounds.

## Step 2: Math
### Formula
r = w_far × N_far(x) ÷ (w_near × N_near(x) + w_far × N_far(x)). Multiply each curve height by its weight, then divide the far value by the total. If you already know this formula, you can move on.

### Formula explanation
- **r** = responsibility. The probability that a point belongs to one group. For a 28-minute order, r = 0.9996 for the far group
- **w** = mixture weight. The share of all the data that one group holds. Each group holds half the orders, so w = 0.5
- **N(x)** = Gaussian density (read as: N of x). The height of the group's bell curve at x: how typical x is for that group. At 28 minutes the far curve has height 0.00405
- **x** = data point. The new value we classify. Here x = 28 minutes
- **×** = multiply. Weight times curve height gives the group's claim on the point. 0.5 × 0.00405 = 0.00203
- **÷** = divide. Dividing the far claim by the total claim turns the two values into shares that add to 1

### Mean and variance
- Near mean = (18 + 20 + 22) ÷ 3 = 20
- Near variance = (4 + 0 + 4) ÷ 3 = 2.67
- Far mean = (34 + 40 + 46) ÷ 3 = 40
- Far variance = (36 + 0 + 36) ÷ 3 = 24

### A new order of 28 minutes
- The curve height is exp(−(x − mean)² ÷ (2 × variance)) ÷ √(2 × 3.1416 × variance)
- Near: (28 − 20)² = 64, 64 ÷ 5.33 = 12, exp(−12) = 0.0000061, divided by 4.09 gives 0.0000015
- Far: (28 − 40)² = 144, 144 ÷ 48 = 3, exp(−3) = 0.0498, divided by 12.28 gives 0.00405
- Weighted: 0.5 × 0.0000015 = 0.00000075 and 0.5 × 0.00405 = 0.00203
- r = 0.00203 ÷ (0.00000075 + 0.00203) = 0.9996

## Step 3: Questions and answers
**Question 1:** What does the variance control?
A) The weight  B) The number of groups  C) The centre  D) The width
**Answer: D.** Variance is spread.

**Question 2:** A new order takes 28 minutes. Which group is more likely?
A) Far, because its curve is wide  B) Both equal  C) Neither is possible  D) Near, because 28 is closer to 20
**Answer: A.** The narrow curve has almost no height at 28.

**Question 3:** What does the E step compute?
A) Distances only  B) Probabilities for each point  C) The value of k  D) A decision tree
**Answer: B.** The E step assigns responsibilities.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import numpy as np
from scipy.stats import norm
from sklearn.mixture import GaussianMixture

near_times = np.array([18, 20, 22])          # short deliveries (minutes)
far_times = np.array([34, 40, 46])           # long deliveries

# Mean and variance of each group, by hand
for name, t in (("near", near_times), ("far", far_times)):
    print(name, "mean:", t.mean(), "variance:", round(t.var(), 2))

x = 28                                       # a new order
near = 0.5 * norm.pdf(x, near_times.mean(), np.sqrt(near_times.var()))   # weight * curve height
far = 0.5 * norm.pdf(x, far_times.mean(), np.sqrt(far_times.var()))
print("near:", near, "far:", far)
print("P(far) =", round(far / (near + far), 4))

# scikit-learn finds the groups itself
data = np.concatenate([near_times, far_times]).reshape(-1, 1)
gm = GaussianMixture(n_components=2, random_state=0).fit(data)
print("means:", np.sort(gm.means_.ravel()).round(1), "weights:", gm.weights_.round(2))
```
