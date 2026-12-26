# Lesson 2: Naive Bayes

Goal: Use Bayes’ rule on words.
Module: Algorithms

## Step 1: Concept
### Start with counts
Of 10 past emails, 4 are spam and 6 are normal. Before reading a new email, the chance of spam is 0.4.

### Look at the evidence
The word free appears in 3 of the 4 spam emails and in 1 of the 6 normal ones. So the word points towards spam.

### Bayes’ rule
Bayes’ rule combines the starting chance with the evidence. For an email containing free the chance of spam rises from 0.4 to 0.75.

### The naive step
Naive Bayes assumes the words are independent once the class is known. It multiplies their probabilities, and with free and win the chance of spam becomes 0.9.

### Zero counts
A word never seen in a class would make the whole product 0. Smoothing adds a small count to every word to prevent this.

### Where it is used
Naive Bayes is used for spam filtering and as a fast text baseline.

## Step 2: Math
### Formula
P(spam | words) = S ÷ (S + N). S is the spam prior times its word chances and N is the same for normal mail. If you already know this formula, you can move on.

### Formula explanation
- **P(spam)** = posterior probability (read as: P of spam given the words). The chance that an email is spam after we have seen its words. With the word free alone it is 0.75
- **|** = given. Read it as 'given that'. P(spam | free) means the chance of spam given that the email contains free
- **S** = spam score. The prior chance of spam multiplied by the chance of each word in spam. For free and win: 0.4 × 0.75 × 0.5 = 0.15
- **N** = normal score. The prior chance of normal mail multiplied by the chance of each word in normal mail. 0.6 × 0.167 × 0.167 = 0.0167
- **÷** = divide. S ÷ (S + N) is the share of the total score that belongs to spam. 0.15 ÷ (0.15 + 0.0167) = 0.9

### Only the word free
- S = 0.4 × 3 ÷ 4 = 0.3
- N = 0.6 × 1 ÷ 6 = 0.1
- P = 0.3 ÷ 0.4 = 0.75

### Words free and win
- win appears in 2 of 4 spam and 1 of 6 normal emails
- S = 0.3 × 0.5 = 0.15
- N = 0.1 × 0.167 = 0.0167
- P = 0.15 ÷ 0.1667 = 0.9

## Step 3: Questions and answers
**Question 1:** Spam is 2 of 10 emails. Prior of spam?
A) 0.5  B) 2  C) 0.2  D) 0.8
**Answer: C.** 2 ÷ 10 = 0.2.

**Question 2:** Why is it called naive?
A) It ignores classes  B) It needs no data  C) It is slow  D) It assumes words are independent given the class
**Answer: D.** The assumption is simple and often untrue.

**Question 3:** What does smoothing prevent?
A) A zero wiping out the product  B) Overlong emails  C) Extra classes  D) Large files
**Answer: A.** Unseen words get a small chance.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
# Counts from the lesson: 4 spam emails and 6 normal emails
prior = {"spam": 0.4, "normal": 0.6}
chance = {                                   # chance of a word in each kind of mail
    "spam":   {"free": 3 / 4, "win": 2 / 4},
    "normal": {"free": 1 / 6, "win": 1 / 6},
}

def spam_probability(words):
    s, n = prior["spam"], prior["normal"]    # start with the prior
    for w in words:
        s *= chance["spam"][w]               # multiply by each word's chance
        n *= chance["normal"][w]
    return s, n, s / (s + n)

for words in (["free"], ["free", "win"]):
    s, n, p = spam_probability(words)
    print(words, "S =", round(s, 4), "N =", round(n, 4), "P(spam) =", round(p, 2))
```
