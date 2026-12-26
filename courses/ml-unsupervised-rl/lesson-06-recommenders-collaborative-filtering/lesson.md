# Lesson 6: Recommenders: Collaborative Filtering

Goal: Predict a missing rating from the ratings of many users.
Module: Recommender systems

## Step 1: Concept
### The rating matrix
A recommender predicts what a user will like. Ratings form a matrix with users as rows and films as columns. Asha rated film M1 as 5 and film M3 as 2, and has not seen film M2.

### People like you
Collaborative filtering uses only the pattern of ratings, not what the films are about. If two users agreed in the past, what one of them liked is a good guess for the other.

### Hidden factors
Matrix factorisation gives each user and each film a short list of numbers called factors. The model learns them from the known ratings. Asha has factors (2, 1) and film M2 has factors (1, 2); we may read the two factors as taste for action and for drama, although real factors often have no clear name.

### Cold start
A new user or a new film has no ratings, so this method cannot place them. This is called the cold start problem, and content-based methods or popular items are used until ratings arrive.

### Where it is used
Collaborative filtering is used by shops, music apps and video services to rank items.

## Step 2: Math
### Formula
r̂ = p · q. Multiply the user and item factors pair by pair and add. If you already know this formula, you can move on.

### Formula explanation
- **r̂** = predicted rating (read as: r-hat). The rating we expect a user to give a film. Asha on M2: r̂ = 4
- **p** = user factors. A short list of numbers that describes what a user likes, learned from ratings. Asha: p = (2, 1)
- **q** = item factors. A short list of numbers that describes a film in the same terms. M2: q = (1, 2)
- **·** = dot product (read as: dot). Multiply matching numbers and add. A high result means the film matches the user's taste. 2 × 1 + 1 × 2 = 4

### Predict three films for Asha
- Film factors: M1 (2, 1), M2 (1, 2), M3 (0, 1)
- M1: 2 × 2 + 1 × 1 = 5
- M2: 2 × 1 + 1 × 2 = 4
- M3: 2 × 0 + 1 × 1 = 1

### Compare with known ratings
- M1: actual 5, predicted 5, error 0
- M3: actual 2, predicted 1, error 1, squared 1
- Training changes the factors to make squared errors small, with a penalty on large factors
- M2 is unrated, so the prediction 4 is used to recommend it

## Step 3: Questions and answers
**Question 1:** User factors (2, 1) and item factors (0, 1) give which prediction?
A) 3  B) 0  C) 1  D) 2
**Answer: C.** 2 × 0 + 1 × 1 = 1.

**Question 2:** What does collaborative filtering learn from?
A) Film length  B) Passwords  C) Film posters  D) Patterns of ratings
**Answer: D.** It uses who rated what.

**Question 3:** What is the cold start problem?
A) No ratings for a new user or item  B) Too many factors  C) Low temperature  D) Slow servers
**Answer: A.** There is nothing to learn from yet.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import numpy as np

users = {"Asha": np.array([2, 1]), "Ravi": np.array([0.5, 2])}
films = {"M1": np.array([2, 1]), "M2": np.array([1, 2]), "M3": np.array([0, 1])}
known = {"Asha": {"M1": 5, "M3": 2}}         # M2 is unrated by Asha

# Predicted rating = dot product of user factors and film factors
for user, p in users.items():
    print(user, {film: float(p @ q) for film, q in films.items()})

# Check the model against Asha's known ratings
squared = 0
for film, actual in known["Asha"].items():
    predicted = float(users["Asha"] @ films[film])
    squared += (actual - predicted) ** 2
    print(film, "actual", actual, "predicted", predicted, "error", actual - predicted)
print("sum of squared errors:", squared)

# Recommend the unrated film with the highest prediction
unrated = [f for f in films if f not in known["Asha"]]
best = max(unrated, key=lambda f: users["Asha"] @ films[f])
print("recommend to Asha:", best)
```
