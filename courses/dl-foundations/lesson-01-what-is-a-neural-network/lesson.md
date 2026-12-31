# Lesson 1: What is a Neural Network

Goal: Understand a neuron, a layer and learning.
Module: Basics

## Step 1: Concept
### What you will study in this course

This course has four parts, in this order.

- **Neural networks:** neurons, PyTorch, tensors and the forward pass.
- **Training:** loss, backpropagation, optimizers, regularization and debugging.
- **Images:** convolution, ResNet, transfer learning and object detection.
- **Text and sequences:** embeddings, RNN, LSTM and GRU.

### From rules to learning
A neural network is a model that learns its own numbers from examples. Writing rules by hand for reading a photo or a voice is very hard. We instead show many inputs with their actual values.

### One neuron
A neuron multiplies each input by a weight, adds the results and adds a bias. For a house with size 2 (hundred square metres) and 3 rooms, weights 10 and 5 with bias 5 give 40 lakh.

### Weights and bias
A weight says how strongly an input changes the output. The bias shifts the result up or down. Training means finding good weights and biases.

### Layers
Neurons side by side form a layer, and layers stacked after one another form a network. The layers between input and output are called hidden layers. Between layers a simple non-linear function is applied, and deep learning means many such layers.

### Where it is used
Neural networks are used for images, speech, text and forecasting, while small table data is often handled as well or better by tree models.

## Step 2: Math
### Formula
ŷ = w₁x₁ + w₂x₂ + b. Multiply each input by its weight, add them and add the bias. If you already know this formula, you can move on.

### Formula explanation
- **ŷ** = predicted value (read as: y-hat). The output of the neuron: the price it predicts. Here ŷ = 40 lakh
- **x₁** = first input (read as: x-one). The first feature of the house, its size. x₁ = 2
- **x₂** = second input (read as: x-two). The second feature, the number of rooms. x₂ = 3
- **w₁** = first weight (read as: w-one). How strongly the size pushes the output: each unit of size adds w₁ to the prediction. w₁ = 10
- **w₂** = second weight (read as: w-two). How strongly the rooms push the output. w₂ = 5
- **b** = bias. A constant added at the end, which shifts the output up or down whatever the inputs are. b = 5

### Calculate the output
- Size part: 10 × 2 = 20
- Rooms part: 5 × 3 = 15
- Sum with bias: 20 + 15 + 5 = 40

## Step 3: Questions and answers
**Question 1:** What does a neuron do first?
A) Sorts inputs  B) Multiplies inputs by weights  C) Deletes a column  D) Picks a tree
**Answer: B.** It forms a weighted sum.

**Question 2:** Size 3, rooms 2, weights 10 and 5, bias 5. Output?
A) 35  B) 50  C) 45  D) 40
**Answer: C.** 30 + 10 + 5 = 45.

**Question 3:** What changes during training?
A) The actual values  B) The file name  C) The inputs  D) The weights and biases
**Answer: D.** Training finds these numbers.

## Step 4: Code (Google Colab)
Practice: open colab.research.google.com, create a new notebook, paste this into one cell and press run.

```python
import torch

x = torch.tensor([2.0, 3.0])        # inputs: size, rooms
w = torch.tensor([10.0, 5.0])       # one weight per input
b = 5.0                             # bias

# The neuron by hand: multiply each input by its weight, add them, add the bias
print("size part:", (w[0] * x[0]).item())
print("rooms part:", (w[1] * x[1]).item())
print("output:", ((w * x).sum() + b).item(), "lakh")

# The same neuron as a PyTorch layer with these weights
neuron = torch.nn.Linear(2, 1)
with torch.no_grad():
    neuron.weight.copy_(w.reshape(1, 2))
    neuron.bias.fill_(b)
print("nn.Linear output:", neuron(x).item())
```
