# Lesson 2: Hierarchical Clustering and DBSCAN

Goal: Group points using a distance threshold.
Module: Clustering

## Step 1: Concept
### The problem with choosing k
k-means needs the number of groups before it starts. A courier has six delivery stops at kilometres 1, 2, 3, 8, 9 and 20 and does not know how many areas there are. Both methods here use distance instead of k.

### Hierarchical clustering
Hierarchical clustering starts with every point alone and keeps merging the two closest groups. Here the distance between two groups is the distance between their closest points, called single linkage. The record of merges is a tree called a dendrogram.

### Cutting the tree
A distance threshold decides where to stop merging. With threshold 3 the merges at gap 1 happen, and the merges at gap 5 and 11 do not. The result is three groups: 1, 2, 3 then 8, 9 then 20.

### DBSCAN
DBSCAN grows groups from crowded places. It has two settings: eps, the radius around a point, and min points, how many points including itself must be inside that radius. A point that meets this is a core point, and a point near a core point that is not core is a border point.

### Noise
A point that belongs to no group is called noise. With eps 1.5 and min points 2, the stops form two groups and the stop at 20 is noise. DBSCAN can find groups of any shape, but one eps struggles when groups have very different density.

### Where it is used
Hierarchical clustering is used for product or species family trees, and DBSCAN for location hotspots and unusual records.

## Step 2: Math
### Formula
N(p) = number of points q with |p − q| ≤ eps. Count the points within eps of p, then p is core if N(p) is at least min points. If you already know this formula, you can move on.

### Formula explanation
- **N(p)** = neighbour count (read as: N of p). How many points lie within eps of p, counting p itself. For the stop at 2 km, N(2) = 3
- **p** = point being checked. The stop we are looking at, for example 2
- **q** = other point. Any stop, including p itself. We test each q against p
- **|p − q|** = distance (read as: absolute value of p minus q). The gap between two stops without its sign. |2 − 3| = 1
- **≤** = at most (read as: less than or equal to). |p − q| ≤ eps means q is inside the circle of radius eps around p
- **eps** = radius (read as: epsilon). How close counts as a neighbour. Here eps = 1.5 km
- **min points** = core threshold. A point with at least this many neighbours is a core point. Here min points = 2, so stop 20 with N = 1 is noise

### Merge distances
- Neighbouring gaps: 2 − 1 = 1, 3 − 2 = 1, 8 − 3 = 5, 9 − 8 = 1, 20 − 9 = 11
- Merges happen at 1, 1, 1, then 5, then 11
- Threshold 3 keeps only the merges at 1, giving three groups

### Neighbour counts
- Stop 1 has 1 and 2, so N = 2
- Stop 2 has 1, 2 and 3, so N = 3
- Stop 3 has 2 and 3, so N = 2
- Stop 8 has 8 and 9, so N = 2, and stop 9 the same
- Stop 20 has only itself, so N = 1: with min points 2 it is noise
- With min points 3 only stop 2 is core: stops 1 and 3 are border, and 8, 9, 20 are noise

## Step 3: Questions and answers
**Question 1:** Threshold 6 is used on the tree. How many groups remain?
A) Six  B) One  C) Two  D) Three
**Answer: C.** The merge at gap 5 happens and the merge at gap 11 does not.

**Question 2:** With eps 1.5 and min points 3, which stop is a core point?
A) 8  B) 20  C) 1  D) 2
**Answer: D.** Stop 2 has three points within 1.5: itself, 1 and 3.

**Question 3:** What does DBSCAN call a point in no group?
A) Noise  B) Leaf  C) Centroid  D) Core
**Answer: A.** Such points are noise.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import numpy as np
from sklearn.cluster import AgglomerativeClustering, DBSCAN

x = np.array([1, 2, 3, 8, 9, 20]).reshape(-1, 1)     # bus stops along a road, in km

# Hierarchical: the gaps between neighbouring stops are the merge distances
print("gaps between neighbours:", np.diff(x.ravel()))
h = AgglomerativeClustering(n_clusters=None, linkage="single", distance_threshold=3).fit(x)
print("tree cut at 3:", h.labels_)

# DBSCAN by hand: count the neighbours of every stop within eps
eps = 1.5
counts = [int((np.abs(x.ravel() - p) <= eps).sum()) for p in x.ravel()]
print("N(p) for every stop:", counts)

# DBSCAN with scikit-learn (-1 means noise)
print("DBSCAN:", DBSCAN(eps=1.5, min_samples=2).fit(x).labels_)
```
