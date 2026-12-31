# Lesson 1: What is Machine Learning

Goal: Understand what machine learning is, and the words you will use all course: feature, label, model, training and prediction.
Module: ML Foundations

## Step 1: Concept
### What you will study in this course

This course has four parts, in this order.

- **Basics:** what a model is, your first model and looking at data.
- **Regression:** linear regression, loss, gradient descent and many features.
- **Trusting a model:** train and test splits, overfitting, regularization and tuning.
- **Classification and metrics:** logistic regression and how to score a model.

### Rules versus learning
**Normal programming**
In normal programming a person writes the rules. For example: if the order is above 5,000 rupees, give free delivery. This works when you can state the rule clearly.

**Machine learning**
Some problems have rules nobody can write down. How much does an extra 100 square feet add to the price of a house? The answer depends on the area, the market and many things at once. In machine learning we do not write the rule. We give the computer many examples together with the right answers, and the computer finds the rule itself.

**The result**
The rule the computer finds is called a model. Machine learning is the way of building a model from examples.

### Our first problem: house prices
**The data**
Throughout this course we use one small data set. It has 8 houses. For each house we know its size in units of 100 square feet and the price it sold for, in lakh rupees.

**The pattern**
Look at the points: bigger houses cost more. But the points do not sit exactly on one line, because price depends on more than size. Machine learning finds the pattern while accepting that it is not perfect.

### Feature and label
**Feature**
A feature is an input, something we already know about each example. Here the feature is the size of the house.

**Label**
A label (also called the target) is the answer we want the model to predict. Here the label is the price.

**Example**
One row of the data, one house with its size and its price, is called an example or a sample. Our data has 8 examples.

### Training and prediction
**Training**
Training means showing the model the examples with their labels so that it can find the pattern. The data used for this is the training data.

**Prediction**
Prediction means using the trained model on a new case. A new house of size 20 (that is 2,000 square feet) has no price yet. The model we will build in this course predicts about 67.4 lakh.

**Two phases**
- Phase 1, training: examples with labels go in, a model comes out
- Phase 2, prediction: a new house with no label goes in, a predicted price comes out

### Kinds of machine learning
**Supervised learning**
The examples come with labels, like our house prices. Predicting a number is called regression. Predicting a category, such as spam or not spam, is called classification.

**Unsupervised learning**
The examples have no labels. The computer looks for structure by itself, for example grouping customers who behave alike.

**Reinforcement learning**
There are no examples. A program tries actions and receives rewards or penalties, and learns which actions pay off. Game-playing programs and robots work this way.

### Where it is used
**Everyday uses**
- Predicting prices, sales or demand
- Spotting fraud in card payments
- Recommending what to watch or buy next
- Reading text, speech and images

**What you need**
Machine learning needs data. The better and more plentiful the examples, the better the model can become.

## Step 2: Math
### No calculation in this lesson
**What is coming**
- Lesson 3: looking at data and the average
- Lesson 4: drawing the best line through the points
- Lesson 5: measuring how wrong a model is
- Lesson 6: improving a model step by step

**Why no formula yet**
This lesson only introduces the words. Every formula from here on is explained symbol by symbol, with the numbers of our 8 houses.

## Step 3: Questions and Answers
**Question 1:** In our house problem, which one is the label?
A) The size of the house  B) The price of the house  C) The number of houses  D) The model
**Answer: B.** The label is the answer we want to predict, which is the price.

**Question 2:** A model is trained on examples that come with answers. What kind of learning is this?
A) Unsupervised learning  B) Supervised learning  C) Reinforcement learning  D) Rule-based programming
**Answer: B.** Examples with labels mean supervised learning.

**Question 3:** What is prediction?
A) Showing the model the training data  B) Using the trained model on a new case  C) Collecting more data  D) Writing the rules by hand
**Answer: B.** Training builds the model; prediction uses it on new cases.

## Step 4: Code (Google Colab)
Practice: open colab.research.google.com, start a new notebook, paste this into one cell and press run.

```python
import numpy as np

# House size (100 sq ft) and price (lakh): our 8 houses
size = np.array([6, 9, 11, 14, 16, 19, 22, 25])
price = np.array([30, 30, 47, 46, 61, 59, 78, 80])

# Training: find the best straight line through the examples
slope, intercept = np.polyfit(size, price, 1)

# Prediction: a new house of size 20
print("Predicted price:", round(slope * 20 + intercept, 1), "lakh")
```
