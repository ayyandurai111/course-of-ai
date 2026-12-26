# Lesson 11: Fairness and Bias

Goal: Measure whether a model treats groups differently.
Module: Responsible ML

## Step 1: Concept
### Where bias comes from
Bias here means a model that systematically disadvantages a group. It can come from past decisions in the data, from too few examples of a group, or from a target that measures the wrong thing.

### Removing the column is not enough
Deleting a sensitive column does not remove bias. Other columns such as postcode can stand in for it, and we need the group label to measure the problem.

### Selection rate
The selection rate is the share of a group that gets a yes. A loan model approves 60 of 100 applicants in group A and 30 of 100 in group B.

### Equal opportunity
Equal opportunity compares only the people who should get a yes. In group A 56 of 70 qualified people are approved, and in group B 25 of 50, which is 80 and 50 percent. Several fairness measures exist, and they usually cannot all be satisfied at once.

### Where it is used
Fairness checks are used in lending, hiring, insurance and health, followed by a human decision about what is acceptable.

## Step 2: Math
### Formula
DI = SR of B ÷ SR of A. Divide the selection rate of one group by the rate of the other. A value of 1 means equal rates. If you already know this formula, you can move on.

### Formula explanation
- **DI** = disparate impact ratio (read as: D I). The selection rate of one group divided by the rate of the other. 1 means equal rates. Here DI = 0.5. US hiring guidance treats 0.8 as a warning line, a rule of thumb and not proof
- **SR** = selection rate (read as: S R). The share of applicants who are approved: approved ÷ applicants. Group A: 60 ÷ 100 = 0.6
- **A** = reference group. The group we compare against. Its selection rate is 0.6
- **B** = compared group. The group we are checking. Its selection rate is 0.3
- **÷** = divide. SR of B ÷ SR of A compares the two rates as a ratio. 0.3 ÷ 0.6 = 0.5

### Selection rates
- Group A: 60 ÷ 100 = 0.6
- Group B: 30 ÷ 100 = 0.3
- Difference: 0.6 − 0.3 = 0.3, which is 30 points
- Ratio: 0.3 ÷ 0.6 = 0.5, below 0.8

### Qualified applicants only
- Group A: 56 ÷ 70 = 0.8
- Group B: 25 ÷ 50 = 0.5
- Gap: 0.8 − 0.5 = 0.3
- Qualified people in group B are approved less often

## Step 3: Questions and answers
**Question 1:** 30 of 100 approved in B and 60 of 100 in A. Ratio B to A?
A) 30  B) 0.9  C) 2  D) 0.5
**Answer: D.** 30 ÷ 60 = 0.5.

**Question 2:** Which group of people does equal opportunity compare?
A) Qualified applicants  B) Rejected only  C) Staff  D) All applicants
**Answer: A.** It compares true positive rates.

**Question 3:** Does dropping the sensitive column guarantee fairness?
A) Yes  B) No, proxies remain  C) Only with more data  D) Only for small models
**Answer: B.** Other columns can carry the same signal.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
approved = {"A": 60, "B": 30}                # people approved in each group
total = {"A": 100, "B": 100}                 # applicants in each group
qualified_ok = {"A": 56, "B": 25}            # qualified people who were approved
qualified = {"A": 70, "B": 50}               # qualified people in total

for g in ("A", "B"):
    print("group", g, "selection rate:", approved[g] / total[g],
          "| qualified approved:", qualified_ok[g] / qualified[g])

di = (approved["B"] / total["B"]) / (approved["A"] / total["A"])
print("disparate impact ratio:", di, "-> below 0.8, investigate" if di < 0.8 else "-> above 0.8")
print("gap among qualified applicants:", round(56 / 70 - 25 / 50, 2))
```
