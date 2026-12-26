# Lesson 10: Feature Engineering and Feature Selection

Goal: Make and choose features.
Module: Features

## Step 1: Concept
### Features carry the signal
A feature is an input column. Better features often help more than a more complex model.

### Make a ratio
Two customers both spent 600, one on 4 items and one on 12. Spend per item is 150 and 50, which tells them apart.

### Dates and groups
A date can give weekday, month or days since the last order. Counts over earlier rows must not use information from the future.

### Selection
Selection removes columns that do not help, such as a constant column or an exact copy. Methods include simple filters, trying subsets and importance from a model.

### Where it is used
Feature work is central for table data in credit, retail and operations.

## Step 2: Math
### Formula
per item = spend ÷ items. Divide the total spend by the number of items. If you already know this formula, you can move on.

### Formula explanation
- **per item** = new feature. A ratio built from two columns. It exposes what the raw columns hide: customer A pays 150 per item and customer B 50
- **spend** = total amount. The money a customer spent in total. Both customers spent 600
- **items** = item count. How many items were bought. Customer A bought 4 and customer B bought 12
- **÷** = divide. spend ÷ items gives the price paid per item. 600 ÷ 4 = 150 and 600 ÷ 12 = 50

### Two customers
- A: 600 ÷ 4 = 150
- B: 600 ÷ 12 = 50
- Same spend, three times the price per item

## Step 3: Questions and answers
**Question 1:** Total 900 over 3 orders. Average per order?
A) 450  B) 900  C) 300  D) 3
**Answer: C.** 900 ÷ 3 = 300.

**Question 2:** A column with one value in every row is
A) the label  B) a date  C) very useful  D) useless for prediction
**Answer: D.** It cannot separate rows.

**Question 3:** Selection should be done using
A) training data  B) future data  C) random choice  D) the test set
**Answer: A.** Otherwise the test score is inflated.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import pandas as pd

# Two customers who spent the same amount
df = pd.DataFrame({
    "spend": [600, 600],
    "items": [4, 12],
    "country": ["IN", "IN"],
    "date": pd.to_datetime(["2026-03-02", "2026-03-07"]),
})

# New features made from the old ones
df["per_item"] = df.spend / df["items"]      # 150 and 50
df["weekday"] = df.date.dt.day_name()        # a date becomes a useful category
print(df[["per_item", "weekday"]])

# Feature selection: a column that never changes tells the model nothing
print("columns that never change:", [c for c in df if df[c].nunique() == 1])
df = df.loc[:, df.nunique() > 1]
print(df)
```
