# Lesson 10: Model Interpretability (SHAP)

Goal: Split one prediction into what each feature added.
Module: Responsible ML

## Step 1: Concept
### Why explain a prediction
A model says a house is worth 55 lakh, and the buyer asks why. Interpretability means showing what led to the output. It also helps find a model that relies on the wrong thing.

### Base value and contributions
The base value is the average prediction, here 50 lakh. SHAP gives each feature a contribution that adds to or subtracts from the base. Size adds 11 and age subtracts 6, so 50 + 11 − 6 = 55.

### Sharing fairly
A feature can add a different amount depending on which features are already known. SHAP, based on Shapley values from game theory, averages that added amount over all orders of adding features.

### Read with care
A SHAP value explains the model, not the real world. A large value does not prove that the feature causes the price, and related features can share or shift credit.

### Where it is used
SHAP is used to explain loan decisions, check medical models and find data leakage.

## Step 2: Math
### Formula
f(x) = base + Σ φᵢ. Start at the base value and add every feature contribution, including negative ones. If you already know this formula, you can move on.

### Formula explanation
- **f(x)** = model prediction (read as: f of x). What the model predicts for this house. Here 55 lakh
- **base** = base value. The average prediction when nothing is known about the house. Here 50 lakh
- **Σ** = summation (read as: sigma). Add up all the feature contributions, positive and negative: 11 + (−6) = 5
- **φᵢ** = SHAP value (read as: phi-i). How much feature i pushed the prediction up or down, averaged over the order in which features are revealed. Size: +11, age: −6
- **i** = feature index. Which feature we mean: 1 for size, 2 for age
- **base + Σ φᵢ** = the check. 50 + 11 − 6 = 55, which is exactly the model's prediction

### Predictions with known features
- No features known: 50
- Only size known: 60
- Only age known: 43
- Both known: 55

### Average the added amounts
- Size first adds 60 − 50 = 10, size second adds 55 − 43 = 12
- Size = (10 + 12) ÷ 2 = 11
- Age first adds 43 − 50 = −7, age second adds 55 − 60 = −5
- Age = (−7 − 5) ÷ 2 = −6
- Check: 50 + 11 − 6 = 55

## Step 3: Questions and answers
**Question 1:** Base 50, contributions +11 and −6. Prediction?
A) 61  B) 67  C) 55  D) 45
**Answer: C.** 50 + 11 − 6 = 55.

**Question 2:** A feature with a large SHAP value
A) is always correct  B) is the label  C) causes the outcome  D) had a large effect on this model output
**Answer: D.** It describes the model.

**Question 3:** Why average over orders?
A) A feature’s added amount depends on what came before  B) To remove the base  C) To add features  D) To save time
**Answer: A.** This gives a fair split.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
from itertools import permutations

# The model's average prediction when only some features are known (lakh)
f = {frozenset(): 50, frozenset({"size"}): 60, frozenset({"age"}): 43, frozenset({"size", "age"}): 55}
features = ["size", "age"]

# SHAP value = the average extra amount a feature adds, over every order of revealing the features
shap = {name: 0.0 for name in features}
orders = list(permutations(features))
for order in orders:
    known = frozenset()
    for name in order:
        shap[name] += f[known | {name}] - f[known]    # what this feature adds now
        known = known | {name}
shap = {name: total / len(orders) for name, total in shap.items()}

print("SHAP values:", shap)
print("base + contributions:", f[frozenset()] + sum(shap.values()), "= prediction", f[frozenset({"size", "age"})])
```
