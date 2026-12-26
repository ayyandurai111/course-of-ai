# Lesson 7: Recommenders: Content-based

Goal: Recommend items similar to what a user liked.
Module: Recommender systems

## Step 1: Concept
### Describe each item
A content-based recommender looks at what an item contains. A news app scores each article on three topics: sports, finance and technology. Article A is (6, 8, 0), article B is (4, 0, 3) and article C is (0, 0, 5).

### Build the user profile
A user profile is the average of the vectors of items the user liked. Our reader liked (2, 5, 0) and (4, 3, 0), so the profile is (3, 4, 0).

### Cosine similarity
Cosine similarity compares the direction of two vectors and ignores their length. It is 1 for the same direction and 0 when they share no topic.

### Strengths and limits
A new article can be recommended at once because only its content is needed. The risk is that the user keeps seeing more of the same, so systems often mix in collaborative filtering and some variety.

### Where it is used
Content-based methods are used for news, job matching and product pages with similar items.

## Step 2: Math
### Formula
cos = (u · v) ÷ (|u| × |v|). Take the dot product and divide by the two lengths. If you already know this formula, you can move on.

### Formula explanation
- **cos** = cosine similarity (read as: cosine). How well two vectors point the same way, from 0 (nothing in common) to 1 (identical direction). Article A gives cos = 1
- **u** = user profile. The average of the articles the user liked: (3, 4, 0)
- **v** = item vector. The article described by the same features. Article A: v = (6, 8, 0)
- **·** = dot product (read as: dot). Multiply matching numbers and add: 3 × 6 + 4 × 8 + 0 × 0 = 50
- **|u|** = vector length (read as: length of u). √(9 + 16 + 0) = 5. Dividing by lengths removes the effect of article size and keeps only direction

### Lengths and article A
- Profile: ((2 + 4) ÷ 2, (5 + 3) ÷ 2, 0) = (3, 4, 0)
- |u| = √(9 + 16 + 0) = 5
- A: dot = 18 + 32 + 0 = 50, length = √(36 + 64) = 10, cos = 50 ÷ (5 × 10) = 1

### Articles B and C
- B: dot = 12 + 0 + 0 = 12, length = √(16 + 9) = 5, cos = 12 ÷ 25 = 0.48
- C: dot = 0 + 0 + 0 = 0, length = 5, cos = 0 ÷ 25 = 0
- Ranking: A, then B, then C

## Step 3: Questions and answers
**Question 1:** Cosine similarity of (1, 0) and (0, 1)?
A) 2  B) 0.5  C) 1  D) 0
**Answer: D.** They share no direction.

**Question 2:** If every score of an article is doubled, the cosine with the profile
A) stays the same  B) becomes 0  C) halves  D) doubles
**Answer: A.** Cosine ignores length.

**Question 3:** What can a content-based system do that collaborative filtering cannot at first?
A) Delete items  B) Recommend a brand new item  C) Count users  D) Store ratings
**Answer: B.** It needs only the item content.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import numpy as np

# The user liked two articles; the profile is their average
liked = np.array([[2, 5, 0], [4, 3, 0]])
profile = liked.mean(axis=0)
print("profile:", profile, "length:", np.linalg.norm(profile))

articles = {"A": [6, 8, 0], "B": [4, 0, 3], "C": [0, 0, 5]}
scores = {}
for name, v in articles.items():
    dot = profile @ v
    cos = dot / (np.linalg.norm(profile) * np.linalg.norm(v))
    scores[name] = round(float(cos), 2)
    print(name, "dot:", dot, "cosine:", scores[name])

print("ranking:", sorted(scores, key=scores.get, reverse=True))
```
