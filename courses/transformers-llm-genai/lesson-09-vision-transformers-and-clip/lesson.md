# Lesson 9: Vision Transformers and CLIP

Goal: Count patches and compare image with text.
Module: Multimodal

## Step 1: Concept
### Patches as tokens
A vision transformer cuts an image into small squares called patches and treats each as a token. A 224 by 224 image with 16 by 16 patches gives 196 patches.

### The Vision Transformer
Each patch is turned into a vector, position information is added and Transformer blocks process the sequence. It usually needs much data or a pretrained model to work well.

### CLIP
CLIP trains an image encoder and a text encoder together on pairs of images and captions. Matching pairs are pulled close and other pairs pushed apart.

### Zero-shot labelling
To classify an image we compare it with candidate captions and pick the nearest. Our image is (0.6, 0.8); a truck scores 1, a bicycle 0.96 and a chart 0.

### Where it is used
These models are used for image search by text, content filtering and as eyes for multimodal assistants.

## Step 2: Math
### Formula
N = (H ÷ P)². Divide the image side by the patch side and square the result, for square images. If you already know this formula, you can move on.

### Formula explanation
- **N** = number of patches. How many pieces the image is cut into. Here N = 196, so the transformer reads 196 tokens
- **H** = image side. The width (and height) of the square image in pixels. Here H = 224
- **P** = patch side. The width of each square patch. Here P = 16
- **H ÷ P** = patches per side. How many patches fit along one side. 224 ÷ 16 = 14
- **²** = square. Patches per side times patches per side. 14 × 14 = 196
- **P × P × 3** = numbers per patch. Each patch has 16 × 16 pixels and 3 colour channels, so 16 × 16 × 3 = 768 numbers

### Patches and similarity
- 224 ÷ 16 = 14 and 14 × 14 = 196
- Each patch has 16 × 16 × 3 = 768 numbers
- Truck: 0.36 + 0.64 = 1.00
- Bicycle: 0.48 + 0.48 = 0.96
- Chart: −0.48 + 0.48 = 0

## Step 3: Questions and answers
**Question 1:** A 160 by 160 image with 16 by 16 patches gives
A) 160  B) 100  C) 10  D) 256
**Answer: B.** 10 × 10 patches.

**Question 2:** CLIP is trained on
A) tables  B) labels only  C) image and caption pairs  D) audio
**Answer: C.** It learns from pairs.

**Question 3:** How does zero-shot classification pick a label?
A) The longest caption  B) By file name  C) At random  D) The caption most similar to the image
**Answer: D.** Highest similarity wins.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch

H, P = 224, 16
print("patches per side:", H // P, "| patches in total:", (H // P) ** 2)
print("numbers in one patch:", P * P * 3)

# A convolution with kernel = stride = patch size cuts the image into patches and embeds each one
img = torch.zeros(1, 3, H, H)
patches = torch.nn.Conv2d(3, 64, kernel_size=P, stride=P)(img)
print("tokens:", patches.flatten(2).shape[-1], "each of width", patches.shape[1])

# CLIP: compare an image vector with text vectors; vectors of length 1, so the dot product is the cosine
v = torch.tensor([0.6, 0.8])                                 # the image of a truck
for name, t in {"truck": [0.6, 0.8], "bicycle": [0.8, 0.6], "chart": [-0.8, 0.6]}.items():
    print(name, "similarity:", round(float(v @ torch.tensor(t)), 2))
```
