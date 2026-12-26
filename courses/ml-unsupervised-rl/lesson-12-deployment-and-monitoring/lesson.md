# Lesson 12: Using the Model and Monitoring (Data Drift)

Goal: Deploy a model and notice when the data changes.
Module: Responsible ML

## Step 1: Concept
### Putting a model to work
Deployment means making a model available to real users. It can score in batches, for example each night, or answer one request at a time through a service.

### The world changes
Data drift means live inputs no longer look like training inputs. Concept drift means the link between inputs and the right answer has changed. Either can make a good model worse without any error message.

### Compare two distributions
A shop splits order value into low, mid and high. In training the shares were 50, 30 and 20 percent. Live they are 20, 30 and 50 percent.

### What to watch and do
Watch input shares, prediction shares, errors once true answers arrive, and service speed. When drift is found, check the data pipeline first, then retrain on recent data and keep the old model ready to restore.

### Where it is used
Monitoring is needed for every live model, such as demand forecasts, fraud scores and recommendations.

## Step 2: Math
### Formula
PSI = Σ (live − train) × ln(live ÷ train). For each bin multiply the change in share by the natural log of the share ratio, then add the bins. If you already know this formula, you can move on.

### Formula explanation
- **PSI** = population stability index (read as: P S I). One number for how much a feature's distribution moved. Here 0.55. Common rule of thumb: below 0.1 stable, above 0.25 a large shift; it also depends on sample size
- **Σ** = summation (read as: sigma). Add the term of every bin: 0.275 + 0 + 0.275 = 0.55
- **live** = live share. The share of today's data that falls in a bin. Low bin: 0.2
- **train** = training share. The share of the training data in the same bin. Low bin: 0.5
- **ln** = natural logarithm (read as: L N). Measures how many times bigger one share is than the other. ln(1) = 0, so an unchanged bin adds nothing. ln(0.2 ÷ 0.5) = −0.916

### Term for each bin
- Low: (0.2 − 0.5) × ln(0.2 ÷ 0.5) = −0.3 × −0.916 = 0.275
- Mid: (0.3 − 0.3) × ln(1) = 0
- High: (0.5 − 0.2) × ln(0.5 ÷ 0.2) = 0.3 × 0.916 = 0.275

### Add and decide
- PSI = 0.275 + 0 + 0.275 = 0.55
- 0.55 is above 0.25, so this is a large shift
- Investigate before trusting new predictions

## Step 3: Questions and answers
**Question 1:** Inputs shift but no true answers have arrived. What can you watch?
A) Input distributions  B) Nothing  C) Profit only  D) Accuracy
**Answer: A.** Distributions need no answers.

**Question 2:** PSI of 0.55 is
A) stable  B) a large shift  C) impossible  D) zero
**Answer: B.** It is well above 0.25.

**Question 3:** What should you check first after a drift alert?
A) Add layers  B) Lower the threshold  C) The data pipeline  D) Delete the model
**Answer: C.** A broken column can look like drift.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import numpy as np

def psi(train, live):
    train, live = np.array(train), np.array(live)
    parts = (live - train) * np.log(live / train)     # one term per bin
    return parts, parts.sum()

def verdict(value):
    return "stable" if value < 0.1 else "some shift" if value < 0.25 else "large shift: investigate"

train = [0.5, 0.3, 0.2]                      # share of training data in the low, mid and high bin
for name, live in {"no change": [0.5, 0.3, 0.2],
                   "small drift": [0.45, 0.3, 0.25],
                   "lesson example": [0.2, 0.3, 0.5]}.items():
    parts, value = psi(train, live)
    print(name, "terms:", parts.round(3), "PSI =", round(value, 2), "->", verdict(value))
```
