# Lesson 1: k-Means

Goal: Split unlabelled data into k groups.
Module: Clustering

## Step 1: Concept
### What you will study in this course

This course has four parts, in this order.

- **Without labels:** clustering, dimension reduction and anomaly detection.
- **Recommenders:** collaborative and content-based filtering.
- **Learning from rewards:** reinforcement learning and Q-learning.
- **Responsible use:** explaining, fairness, monitoring and fixing a failing model.

### Data without labels
A shop has the monthly spend of six customers but no group names. The values in thousands are 2, 3, 4, 10, 11 and 12. Learning from data that has no actual values is called unsupervised learning. Finding groups of similar rows is called clustering.

### Centroid and k
A centroid is the middle point of a group. The letter k is the number of groups we ask for, and here k = 2. We start the two centroids at 2 and 3.

### Assign, then move
Each customer joins the nearest centroid. Then each centroid moves to the mean of its own group. First the groups are 2 alone and the other five, so the centroids become 2 and 8.

### Repeat until nothing changes
The same two actions repeat until no customer changes group. In round 2 the groups become 2, 3, 4 and 10, 11, 12, with centroids 3 and 11. Round 3 changes nothing, so k-means stops.

### Choosing k and the limits
Inertia is the total squared distance from every point to its own centroid. Inertia always falls when k grows, so we look for the elbow, the k after which it falls only slowly. k-means suits round groups of similar size, and a bad start can give a bad result, so libraries try several starts.

### Where it is used
k-means is used to segment customers, group similar documents and reduce the colours in an image.

## Step 2: Math
### Formula
J = Σ (xᵢ − μ of its cluster)². Take each point, subtract its own centroid, square the result and add all six. If you already know this formula, you can move on.

### Formula explanation
- **J** = inertia (read as: J). The total squared distance from every point to its own cluster centre. k-means tries to make it as small as possible. For our six customers J = 4
- **Σ** = summation (read as: sigma). Add the term for every point: 1 + 0 + 1 + 1 + 0 + 1 = 4. With i = 1 below and n above, let i go from 1 to n and add every term
- **xᵢ** = data point (read as: x-i). The i-th data point, here customer number i's monthly spend. x₁ = 2 and x₄ = 10
- **μ** = centroid (read as: mu). The mean of the points in one cluster, its centre. The first cluster {2, 3, 4} has μ = 3
- **xᵢ − μ** = distance to the centre. How far a point is from its own centroid. For x₁ = 2 and μ = 3 it is 2 − 3 = −1
- **²** = square. Multiply a number by itself so the sign does not matter and big gaps count more. (2 − 3)² = −1 × −1 = 1

### Round 1 by hand
- Distances to 2 and 3: point 2 gives 0 and 1, so it joins centroid 2
- Point 3 gives 1 and 0, point 4 gives 2 and 1, point 10 gives 8 and 7, point 11 gives 9 and 8, point 12 gives 10 and 9: all join centroid 3
- New centroid 1 = 2 ÷ 1 = 2
- New centroid 2 = (3 + 4 + 10 + 11 + 12) ÷ 5 = 40 ÷ 5 = 8

### Round 2 and inertia
- Distances to 2 and 8: point 2 gives 0 and 6, point 3 gives 1 and 5, point 4 gives 2 and 4, so these join group 1
- Points 10, 11 and 12 give 8 and 2, 9 and 3, 10 and 4, so these join group 2
- New centroids: (2 + 3 + 4) ÷ 3 = 3 and (10 + 11 + 12) ÷ 3 = 11
- Squared distances: 1, 0, 1, 1, 0, 1, so J = 1 + 0 + 1 + 1 + 0 + 1 = 4
- With one group the mean is 7 and J = 25 + 16 + 9 + 9 + 16 + 25 = 100

## Step 3: Questions and answers
**Question 1:** What does a centroid equal?
A) The largest point  B) The mean of its group  C) The first point  D) The value of k
**Answer: B.** A centroid is moved to the mean of its group.

**Question 2:** With centroids 3 and 11, where does a new customer who spends 6 go?
A) To a new group  B) Nowhere  C) To 3  D) To 11
**Answer: C.** The distance to 3 is 3 and the distance to 11 is 5.

**Question 3:** What happens to inertia when k grows?
A) It becomes negative  B) It rises  C) It stays equal  D) It falls
**Answer: D.** More centroids are closer to the points.

## Step 4: Code (Google Colab)
Practice: open colab.research.google.com, create a new notebook, paste this into one cell and press run.

```python
import numpy as np
from sklearn.cluster import KMeans

x = np.array([2, 3, 4, 10, 11, 12]).reshape(-1, 1)   # monthly spend of six customers
centroids = np.array([2.0, 3.0])                      # same starting centres as the lesson

# k-means by hand: assign every point to its nearest centre, then move the centres
for round_ in (1, 2, 3):
    distance = np.abs(x - centroids)                  # every point to every centre
    labels = distance.argmin(axis=1)
    centroids = np.array([x[labels == k].mean() for k in range(2)])
    print("round", round_, "labels", labels, "centres", centroids)

inertia = ((x.ravel() - centroids[labels]) ** 2).sum()
print("inertia J:", inertia)

# scikit-learn does the same
km = KMeans(n_clusters=2, init=np.array([[2.0], [3.0]]), n_init=1).fit(x)
print(km.cluster_centers_.ravel(), km.labels_, km.inertia_)
```
