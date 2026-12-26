# Lesson 14: Deep RL: DQN, Policy Gradient

Goal: Make one policy gradient update.
Module: Alignment and RL

## Step 1: Concept
### From table to network
A Q table cannot hold every possible screen or sensor state. A deep network takes the state and estimates values or action probabilities.

### DQN
DQN learns Q-values with a network. It stores past steps in a replay buffer and samples from it, and uses a slowly updated target network to steady training.

### Policy gradient
A policy gradient method adjusts the policy itself. Actions followed by high return become more likely.

### One update
Two actions start with probability 0.5 each, action 1 is taken and the return is 2. After one update its probability is 0.550.

### Baselines and safety
Returns are noisy, so a baseline is subtracted to compare with what was expected. PPO also limits how far the policy moves in one update.

### Where it is used
Deep reinforcement learning is used in games, robotics and in aligning language models.

## Step 2: Math
### Formula
θ ← θ + α × G × ∇ln π(a). Move the policy numbers in the direction that raises the chosen action, scaled by the return. If you already know this formula, you can move on.

### Formula explanation
- **θ** = policy parameters (read as: theta). The numbers that decide the policy. Here two action scores, starting at (0, 0)
- **α** = learning rate (read as: alpha). The step size. Here α = 0.1
- **G** = return. The total reward the episode earned. A positive G pushes toward the action that was taken. Here G = 2
- **∇** = gradient (read as: nabla). The direction in which a quantity rises fastest. ∇ ln π(a) points toward making the chosen action likelier
- **ln π(a)** = log probability of the action (read as: log pi of a). The log of the policy's probability for the action it took. For softmax scores its gradient is (1, 0) − (0.5, 0.5) = (0.5, −0.5)
- **←** = update. Replace θ with θ + α × G × ∇ ln π(a): (0, 0) + 0.1 × 2 × (0.5, −0.5) = (0.1, −0.1)

### One policy gradient step
- Probabilities are (0.5, 0.5)
- Gradient for action 1 = (1, 0) − (0.5, 0.5) = (0.5, −0.5)
- Times G: (1, −1)
- Times 0.1: θ = (0.1, −0.1)
- New probability = e^0.1 ÷ (e^0.1 + e^−0.1) = 1.105 ÷ 2.010 = 0.550

## Step 3: Questions and answers
**Question 1:** What does the replay buffer store?
A) Images of the GPU  B) Weights  C) Past experience  D) Labels only
**Answer: C.** Old steps are reused.

**Question 2:** With a positive return, the chosen action becomes
A) impossible  B) unchanged  C) less likely  D) more likely
**Answer: D.** The gradient raises it.

**Question 3:** A baseline is used to
A) reduce noise in the update  B) remove the policy  C) stop learning  D) add actions
**Answer: A.** It centres the returns.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch

logits = torch.zeros(2, requires_grad=True)       # policy parameters theta: two action scores
G, lr = 2.0, 0.1                                  # return of the episode, learning rate
p = torch.softmax(logits, dim=0)
print("probabilities at the start:", p)

# By hand: the gradient of ln pi(action 1) is (one-hot - probabilities)
one_hot = torch.tensor([1., 0.])                  # action 1 was taken
grad_log_pi = one_hot - p
print("gradient of ln pi:", grad_log_pi, "| times G:", grad_log_pi * G)
print("theta after the step, by hand:", lr * G * grad_log_pi)

# With autograd: minimise minus (log probability * return)
loss = -torch.log_softmax(logits, dim=0)[0] * G
loss.backward()
with torch.no_grad():
    logits -= lr * logits.grad
print("theta after the step, autograd:", logits)
print("new probabilities:", torch.softmax(logits, dim=0).round(decimals=3))
```
