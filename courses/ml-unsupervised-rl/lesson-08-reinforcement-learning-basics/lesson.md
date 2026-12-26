# Lesson 8: Reinforcement Learning: Basics

Goal: Understand agent, action, reward and return.
Module: Reinforcement learning

## Step 1: Concept
### Learning without answers
In reinforcement learning nobody gives the right answer for each step. A warehouse robot tries moves and receives a number called the reward. It learns which behaviour collects more reward.

### The words
The agent is the learner, and the environment is everything it acts in. The state is the current situation, the action is what the agent chooses, and a policy is the rule that picks an action in a state.

### Return
The return is the total reward from now to the end. Each move costs −1 and reaching the shelf gives 10. Path A has rewards −1, −1, −1, 10, so its return is 7. Path B has five moves of −1 and then 10, so its return is 5.

### Discount and exploring
A discount factor gamma between 0 and 1 makes later rewards count less. The agent must also explore, trying actions it is unsure of, as well as exploit what already works.

### Where it is used
Reinforcement learning is used in robotics, games, resource scheduling and in tuning language models.

## Step 2: Math
### Formula
G = r₁ + γ r₂ + γ² r₃ + ... Multiply each later reward by one more gamma and add them all. If you already know this formula, you can move on.

### Formula explanation
- **G** = return. The total reward of a whole path, with later rewards counted for less. Path A gives G = 4.58
- **r₁, r₂, r₃** = rewards (read as: r-one, r-two, r-three). The reward received at each step. Path A pays −1 for each of three moves and then 10 at the goal
- **γ** = discount factor (read as: gamma). A number between 0 and 1 that makes later rewards worth less than immediate ones. Here γ = 0.9
- **γ²** = gamma squared. The weight of the reward two steps later: 0.9 × 0.9 = 0.81. Each step further away multiplies by γ once more
- **…** = and so on. Keep adding terms, each with one more γ, until the episode ends

### Path A with gamma 0.9
- Weights: 1, 0.9, 0.81, 0.729
- Terms: −1, −0.9, −0.81, 7.29
- G = −1 − 0.9 − 0.81 + 7.29 = 4.58

### Path B with gamma 0.9
- Move terms: −1, −0.9, −0.81, −0.729, −0.6561
- Goal term: 10 × 0.59049 = 5.9049
- G = −4.0951 + 5.9049 = 1.81
- Path A is better: 4.58 against 1.81

## Step 3: Questions and answers
**Question 1:** What is a policy?
A) A rule that picks actions  B) The environment  C) A dataset  D) A reward
**Answer: A.** It maps states to actions.

**Question 2:** Rewards −1, −1, 10 give which undiscounted return?
A) 10  B) 8  C) 12  D) 9
**Answer: B.** −1 − 1 + 10 = 8.

**Question 3:** A smaller gamma makes the agent
A) explore only  B) care more about late rewards  C) care more about near rewards  D) ignore all rewards
**Answer: C.** Later rewards shrink faster.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
def discounted_return(rewards, gamma):
    # G = r1 + gamma*r2 + gamma^2*r3 + ...
    return sum(r * gamma ** t for t, r in enumerate(rewards))

paths = {"A": [-1, -1, -1, 10], "B": [-1, -1, -1, -1, -1, 10]}   # three moves to the goal, or five

for name, rewards in paths.items():
    weights = [round(0.9 ** t, 4) for t in range(len(rewards))]
    print("path", name, "weights:", weights)
    print("path", name, "no discount:", discounted_return(rewards, 1.0),
          "gamma 0.9:", round(discounted_return(rewards, 0.9), 2))
```
