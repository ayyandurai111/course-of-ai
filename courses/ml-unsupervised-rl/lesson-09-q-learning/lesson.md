# Lesson 9: Q-Learning

Goal: Update a table of action values from experience.
Module: Reinforcement learning

## Step 1: Concept
### A table of values
A Q-value is the expected return of taking an action in a state and then acting well. Q-learning keeps these values in a table with one row per state and one column per action.

### Act with epsilon-greedy
Most of the time the agent picks the action with the highest Q-value. With a small chance epsilon it picks a random action so that it keeps exploring.

### A better estimate
After one move the agent sees a reward and a new state. The target is the reward plus the discounted best Q-value of the new state. The robot takes right in s1, gets −1 and lands in s2, where the best value is 8.

### Move part of the way
The learning rate alpha says how far the old value moves towards the target. With alpha 0.5 it goes half way. After many visits the table settles, under suitable conditions such as trying every action often enough.

### Where it is used
Q-learning suits small problems with few states, and deep Q-networks replace the table with a neural network for large ones.

## Step 2: Math
### Formula
Q(s,a) ← Q(s,a) + α × [r + γ × max Q(s′,a′) − Q(s,a)]. Find the target, subtract the old value, take a fraction alpha of the gap and add it to the old value. If you already know this formula, you can move on.

### Formula explanation
- **Q(s,a)** = action value (read as: Q of s and a). How good it is to take action a in state s. The action right in state s1 starts with the old value 2
- **←** = update. Replace the left side with the value on the right
- **α** = learning rate (read as: alpha). How big a step to take toward the new target. α = 0.5 moves half of the way
- **r** = reward. What the move earned right now. Here r = −1
- **γ** = discount factor (read as: gamma). How much the future counts. Here γ = 0.9
- **max Q(s′,a′)** = best next value (read as: max of Q of s prime and a prime). The value of the best action in the next state s′. In state s2 it is 8
- **target** = target value. r + γ × max Q is what the value should be, according to this one experience. −1 + 0.9 × 8 = 6.2

### First update
- Target = −1 + 0.9 × 8 = −1 + 7.2 = 6.2
- Gap = 6.2 − 2 = 4.2
- Step = 0.5 × 4.2 = 2.1
- New Q = 2 + 2.1 = 4.1

### Second update
- The same move happens again with the same next value
- Gap = 6.2 − 4.1 = 2.1
- Step = 0.5 × 2.1 = 1.05
- New Q = 4.1 + 1.05 = 5.15

## Step 3: Questions and answers
**Question 1:** Q = 4, target = 10, alpha = 0.5. New Q?
A) 10  B) 7  C) 6  D) 14
**Answer: B.** 4 + 0.5 × 6 = 7.

**Question 2:** If the next state is terminal, the target is
A) the old Q  B) gamma only  C) the reward only  D) zero
**Answer: C.** There is no next action.

**Question 3:** Why choose random actions sometimes?
A) To lower alpha  B) To end early  C) To save memory  D) To explore
**Answer: D.** Untried actions may be better.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
Q, alpha, gamma = 2.0, 0.5, 0.9              # old value, learning rate, discount
reward, best_next = -1, 8                    # what the move earned, best value in the next state

target = reward + gamma * best_next          # r + gamma * max Q(s', a')
print("target:", round(target, 2))

for visit in range(1, 6):
    gap = target - Q                         # how far the old value is from the target
    step = alpha * gap                       # take a fraction alpha of the gap
    Q = Q + step
    print("visit", visit, "gap", round(gap, 3), "step", round(step, 3), "new Q", round(Q, 2))
```
