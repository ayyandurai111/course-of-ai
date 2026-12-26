# Lesson 2: Your First Model

Goal: Build two simple models by hand, a constant model and a line model, and see what learning means.
Module: ML Foundations

## Step 1: Concept
### A model is a function
**Definition**
A model is a function: a rule that takes the features as input and gives a prediction as output. For our houses, the input is the size and the output is the price.

**Inside the model**
The rule has fixed parts and adjustable parts. The adjustable parts are the parameters, and they are what the model learns.

### The simplest model: the average
**Constant model**
Add the 8 prices and divide by 8. The average price is 53.9 lakh. A model that answers 53.9 for every house, whatever its size, is the simplest possible model.

**Why it matters**
This model ignores the feature, so it cannot see that bigger houses cost more. It is still useful: it is the baseline every better model must beat.

### A better model: a line
**Line model**
The line model says: price = slope × size + intercept. Slope and intercept are its two parameters.

**Slope**
The slope says how much the price grows when the size grows by one unit (100 square feet).

**Intercept**
The intercept is the price the line gives at size 0, the starting point of the line.

### Parameters are knobs
**Knobs**
- Turning the slope knob tilts the line
- Turning the intercept knob moves the line up or down

**Learning**
Learning means finding the setting of the knobs that makes the line fit the examples well. Every model in this course, from this line to the biggest neural network, learns in this way: it has parameters, and training chooses them.

### Using the model
**A new house**
Take a new house of size 20. The line model gives slope × 20 + intercept = 2.84 × 20 + 10.53 = 67.4 lakh. The constant model gives 53.9 lakh whatever the size.

**Which is better?**
The line model uses the size, so for a large house it gives a higher price, as the data suggests. How to measure which model is better is the topic of lesson 5.

### Where it is used
**Same idea everywhere**
- A line with 2 parameters predicts house prices
- A neural network with millions of parameters reads images
- A language model with billions of parameters writes text

**What changes**
Only the size and shape of the model change. The idea of choosing parameters from data stays the same.

## Step 2: Math
### No new formula yet
**Reading the line**
Our fitted line is price = 2.84 × size + 10.53. The slope 2.84 means each extra 100 square feet adds about 2.84 lakh. How the computer finds these two numbers comes in lessons 4 to 6.

**Check by hand**
Size 10: 2.84 × 10 + 10.53 = 39.0 lakh. Size 20: 2.84 × 20 + 10.53 = 67.4 lakh.

## Step 3: Questions and Answers
**Question 1:** What are the parameters of the line model?
A) The house sizes  B) The slope and the intercept  C) The prices  D) The number of houses
**Answer: B.** Slope and intercept are the numbers the model learns.

**Question 2:** The constant model always answers the average price. Why is it useful?
A) It is the best possible model  B) It is a baseline a better model must beat  C) It uses the size  D) It has many parameters
**Answer: B.** A baseline tells us whether a more complex model really helps.

**Question 3:** What does learning mean for a model with parameters?
A) Memorizing the data  B) Choosing parameter values that fit the examples  C) Deleting parameters  D) Adding more houses
**Answer: B.** Training chooses the parameter values.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, start a new notebook, paste this into one cell and press run. Or skip it and go to the next lesson.

```python
import numpy as np

size = np.array([6, 9, 11, 14, 16, 19, 22, 25])
price = np.array([30, 30, 47, 46, 61, 59, 78, 80])

# Model 1: always the average price
print("Constant model says:", round(price.mean(), 1), "lakh for every house")

# Model 2: a line, with two parameters
slope, intercept = np.polyfit(size, price, 1)
print("Line: price =", round(slope, 2), "x size +", round(intercept, 2))
print("Line says for size 20:", round(slope * 20 + intercept, 1), "lakh")
```
