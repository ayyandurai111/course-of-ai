# Lesson 4: PCA, t-SNE and UMAP

Goal: Describe data with fewer numbers.
Module: Dimensionality reduction

## Step 1: Concept
### Too many columns
Real data can have hundreds of columns, which are hard to plot and slow to use. Dimensionality reduction makes fewer columns that keep most of the information. Our four students have hours of study and practice score: (1, 2), (3, 3), (5, 7) and (7, 8).

### Direction of most spread
PCA, principal component analysis, finds the direction along which the data is most spread out. That direction is the first principal component. The points lie almost on one slanted line.

### Projection
Projection means dropping each point onto that line and keeping only its position along it. Two numbers per student become one, about −4.23, −2.16, 2.16 and 4.23. This keeps 98.3 percent of the spread.

### t-SNE and UMAP
t-SNE and UMAP are curved methods made mainly for drawing data in two dimensions. They try to keep near neighbours near. In their plots the gaps between far groups and the group sizes should not be trusted, and results change with settings.

### Where it is used
PCA is used to compress features and remove noise, while t-SNE and UMAP are used to look at embeddings.

## Step 2: Math
### Formula
z = (x − x̄) · v. Subtract the mean from a row, multiply part by part with the direction and add. If you already know this formula, you can move on.

### Formula explanation
- **z** = component score (read as: z). The new single number that replaces the two original ones. Student 4 has z = 4.23
- **x** = data row. One student's numbers, for example (7, 8) for hours studied and score
- **x̄** = mean vector (read as: x-bar). The average of each column: (4, 5). Subtracting it centres the data on zero
- **v** = principal component. The direction along which the data is most spread out, with length 1. Here v = (0.66, 0.75)
- **·** = dot product (read as: dot). Multiply matching numbers and add: 3 × 0.66 + 3 × 0.75 = 4.23. It measures how far a row lies along v
- **C** = covariance matrix. The table (5, 5.5) and (5.5, 6.5) that records how spread out each column is and how they move together. v is its strongest direction

### Centre the data and build the covariance matrix
- Means: (1 + 3 + 5 + 7) ÷ 4 = 4 and (2 + 3 + 7 + 8) ÷ 4 = 5
- Centred rows: (−3, −3), (−1, −2), (1, 2), (3, 3)
- Variance of hours = (9 + 1 + 1 + 9) ÷ 4 = 5
- Variance of score = (9 + 4 + 4 + 9) ÷ 4 = 6.5
- Covariance = (9 + 2 + 2 + 9) ÷ 4 = 5.5
- The covariance matrix has rows (5, 5.5) and (5.5, 6.5)

### Direction and projection
- The matrix keeps the direction of v and only stretches it by a number λ: C v = λ v
- λ solves λ² − 11.5λ + 2.25 = 0, giving 11.30 and 0.20
- For λ = 11.30 the direction is (5.5, 6.30), and dividing by its length 8.36 gives v = (0.66, 0.75)
- Scores use unrounded v: −4.23, −2.16, 2.16, 4.23
- Kept spread = 11.30 ÷ 11.5 = 0.983, which is 98.3 percent

## Step 3: Questions and answers
**Question 1:** What is the first principal component?
A) The direction of most spread  B) The mean  C) A cluster  D) The first column
**Answer: A.** It is the direction with the largest variance.

**Question 2:** In a t-SNE plot, what should you not trust?
A) Near neighbours  B) Distances between far groups  C) That points exist  D) The number of points
**Answer: B.** Far distances are not preserved.

**Question 3:** Why scale columns before PCA?
A) To pick k  B) To add rows  C) So a large unit does not dominate  D) To remove the mean only
**Answer: C.** PCA follows variance, which depends on units.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import numpy as np
from sklearn.decomposition import PCA

# Four students: hours studied and score
X = np.array([[1, 2], [3, 3], [5, 7], [7, 8]], float)
mean = X.mean(axis=0)
print("mean:", mean)

C = np.cov(X.T, bias=True)                   # covariance matrix (divide by n)
print("covariance matrix:\n", C)

values, vectors = np.linalg.eigh(C)          # eigenvalues, smallest first
v = vectors[:, -1] * np.sign(vectors[0, -1]) # the strongest direction
print("eigenvalues:", values[::-1].round(2), "direction v:", v.round(2))

z = (X - mean) @ v                           # component score of every student
print("scores z:", z.round(2))
print("share of the spread kept:", round(values[-1] / values.sum(), 3))

# scikit-learn gives the same share
print("PCA says:", PCA(n_components=1).fit(X).explained_variance_ratio_.round(3))
```
