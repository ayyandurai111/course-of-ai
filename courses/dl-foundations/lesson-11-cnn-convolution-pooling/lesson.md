# Lesson 11: CNN: Convolution and Pooling

Goal: Slide a filter over an image.
Module: Vision

## Step 1: Concept
### Why not connect every pixel
A small colour image of 224 by 224 has 150528 numbers, so connecting each to many neurons needs a huge number of weights. Nearby pixels belong together, and the same pattern can appear anywhere.

### A filter
A filter is a small grid of weights that slides over the image. The same weights are used at every place. Our 4 by 4 image is dark (0) on the left and bright (9) on the right.

### The feature map
At each place we multiply filter and pixels and add, and the results form a feature map. Our filter gives 18 exactly where dark meets bright.

### Pooling
Max pooling keeps the largest value in each small window. It makes the map smaller and less sensitive to small shifts.

### Where it is used
CNNs are used for quality inspection, medical images and document scanning.

## Step 2: Math
### Formula
O = (n − k + 2p) ÷ s + 1. Take the input size, remove the filter size, add padding, divide by the stride and add 1. If you already know this formula, you can move on.

### Formula explanation
- **O** = output size. The width of the output feature map. Here O = 3
- **n** = input size. The width of the input image. Here n = 4
- **k** = filter size. The width of the sliding filter. Here k = 2
- **p** = padding. Zeros added around the border so the output can stay large. Here p = 0
- **s** = stride. How many pixels the filter moves each step. Here s = 1
- **O rule** = output size formula. O = (n − k + 2p) ÷ s + 1 counts how many positions the filter fits. (4 − 2 + 0) ÷ 1 + 1 = 3

### Slide the filter
- The filter has rows (−1, 1) and (−1, 1)
- Left window: (0 × −1) + (0 × 1) + (0 × −1) + (0 × 1) = 0
- Middle window: (0 × −1) + (9 × 1) + (0 × −1) + (9 × 1) = 18
- Right window: (9 × −1) + (9 × 1) + (9 × −1) + (9 × 1) = 0
- Each of the 3 rows is the same
- Output size = (4 − 2 + 0) ÷ 1 + 1 = 3

## Step 3: Questions and answers
**Question 1:** A 3 by 3 filter on one channel has how many weights, without bias?
A) 3  B) 27  C) 6  D) 9
**Answer: D.** 3 × 3 = 9.

**Question 2:** Image 6, filter 3, stride 1, no padding. Output size?
A) 4  B) 3  C) 2  D) 6
**Answer: A.** 6 − 3 + 1 = 4.

**Question 3:** Max of (1, 7, 2, 4)?
A) 14  B) 7  C) 4  D) 1
**Answer: B.** Max pooling keeps 7.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
import torch
import torch.nn.functional as F

img = torch.tensor([[0., 0., 9., 9.]] * 4).view(1, 1, 4, 4)       # a vertical edge: dark left, bright right
kernel = torch.tensor([[-1., 1.], [-1., 1.]]).view(1, 1, 2, 2)    # a filter that responds to such an edge

# Output size: (n - k + 2p) / s + 1
n, k, p, s = 4, 2, 0, 1
print("output size:", (n - k + 2 * p) // s + 1)

# One window by hand: multiply the filter with the 2x2 patch and add
patch = img[0, 0, 0:2, 1:3]                                      # the middle window of the first row
print("middle window by hand:", (patch * kernel[0, 0]).sum().item())

fmap = F.conv2d(img, kernel)                                     # the same for every window
print(fmap)                                                      # 0, 18, 0 in every row: the edge is found
print("after max pooling:", F.max_pool2d(fmap, 2, stride=1))
```
