# Lesson 4: Tokenization (BPE)

Goal: Run two BPE merges by hand.
Module: Language models

## Step 1: Concept
### What a token is
A language model reads tokens, which are words or pieces of words, each with an id number. Whole words only would fail on new words, and single letters make text very long.

### Byte Pair Encoding
BPE starts from small units and repeatedly merges the most frequent neighbouring pair. Our text has the word low 5 times and lower 2 times.

### First merge
The pair l o appears 7 times, as does o w, and we break the tie by taking l o. It becomes one token, lo.

### Second merge
Now the pair lo w appears 7 times and becomes low. The text shrinks from 25 units to 11.

### Practical effects
The merge list is learned once and reused to cut new text. The number of tokens affects cost and context length, and languages with less training text often need more tokens.

### Where it is used
BPE and related methods are used by most large language models.

## Step 2: Math
### Formula
count(pair) = Σ (word count × times the pair appears in it). Add the pair’s occurrences over all words, each multiplied by the word count. If you already know this formula, you can move on.

### Formula explanation
- **count(pair)** = pair frequency. How often two neighbouring symbols occur together in the whole data. The pair l o occurs 7 times
- **Σ** = summation (read as: sigma). Add the pair's occurrences over all words: 5 + 2 = 7
- **×** = multiply. Each word's count multiplies how often the pair appears inside that word. 5 × 1 = 5 for the word low

### Count the pairs
- l o: 5 × 1 + 2 × 1 = 7
- o w: 5 × 1 + 2 × 1 = 7
- w e: 2 × 1 = 2 and e r: 2 × 1 = 2

### Count the units
- Before: 5 × 3 + 2 × 5 = 25
- After merge 1: 5 × 2 + 2 × 4 = 18
- After merge 2: 5 × 1 + 2 × 3 = 11

## Step 3: Questions and answers
**Question 1:** What does BPE merge?
A) The most frequent pair  B) Whole sentences  C) Ids  D) The rarest pair
**Answer: A.** Frequent neighbours are joined.

**Question 2:** After learning low, how is lower cut here?
A) l o w e r  B) low e r  C) lowe r  D) one token
**Answer: B.** Only two merges were learned.

**Question 3:** More tokens for the same text means
A) better accuracy  B) lower cost  C) higher cost and more context used  D) no change
**Answer: C.** Models process each token.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
words = {("l", "o", "w"): 5, ("l", "o", "w", "e", "r"): 2}     # each word with its count

def units(words):                                              # total number of symbols in the data
    return sum(len(w) * n for w, n in words.items())

print("units before:", units(words))
for step in (1, 2):
    pairs = {}
    for w, n in words.items():
        for p in zip(w, w[1:]):                                # every neighbouring pair
            pairs[p] = pairs.get(p, 0) + n
    best = max(pairs, key=pairs.get)                           # the most frequent pair (the first one wins a tie)
    merged = {}
    for w, n in words.items():
        s = " ".join(w).replace(" ".join(best), "".join(best))  # merge the pair into one symbol
        merged[tuple(s.split())] = n
    words = merged
    print("merge", step, best, "count", pairs[best], "-> units:", units(words))
    print("  words:", words)
```
