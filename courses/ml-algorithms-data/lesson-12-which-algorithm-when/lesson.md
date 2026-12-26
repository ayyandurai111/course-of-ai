# Lesson 12: Which Algorithm When

Goal: Pick a starting model for a table problem.
Module: Workflow

## Step 1: Concept
### No single winner
No algorithm is best for every problem. Data size, the kind of data, speed and the need to explain all matter.

### Start with a baseline
Begin with a very simple model such as linear or logistic regression. A complex model has to beat it to be worth its cost.

### Good starting points
For table data try boosting or a random forest, for text counts try Naive Bayes or a linear model, and for images and audio use neural networks.

### Tabular foundation models
Models such as TabPFN are pretrained on many tables and can do well on small datasets with little tuning. Check their current size limits, licence and speed before relying on them, because some newer model weights are for non-commercial use only.

### Compare fairly
Use the same splits and the same measure for every candidate. If two are close, prefer the one that is easier to run and explain.

### Where it is used
This decision opens almost every applied project.

## Step 2: Math
### No formula in this lesson
There is nothing new to calculate. Compare candidates on the same data with the same measure, then weigh accuracy against speed, cost and how easy it is to explain.

## Step 3: Questions and answers
**Question 1:** What should you build first?
A) A simple baseline  B) Nothing to compare  C) An ensemble of ten  D) The largest model
**Answer: A.** It sets the bar.

**Question 2:** For photos, a common starting point is
A) Naive Bayes  B) a pretrained neural network  C) k-means  D) a single rule
**Answer: B.** Images suit neural networks.

**Question 3:** Two models score the same. Prefer
A) the slower  B) the more complex  C) the simpler one  D) neither ever
**Answer: C.** It is cheaper to run and explain.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import time
from sklearn.datasets import load_breast_cancer
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import cross_val_score

X, y = load_breast_cancer(return_X_y=True)

# The same data, the same measure (5-fold accuracy) for every candidate
candidates = {
    "logistic regression": make_pipeline(StandardScaler(), LogisticRegression()),
    "random forest": RandomForestClassifier(random_state=0),
    "gradient boosting": HistGradientBoostingClassifier(random_state=0),
}
for name, model in candidates.items():
    start = time.time()
    score = cross_val_score(model, X, y, cv=5).mean()
    print(name, "accuracy:", round(score, 3), "time:", round(time.time() - start, 1), "seconds")

# Accuracy is only one criterion: also weigh speed, cost and how easy the model is to explain
```
