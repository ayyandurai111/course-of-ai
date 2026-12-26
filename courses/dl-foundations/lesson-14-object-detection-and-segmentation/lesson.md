# Lesson 14: Object Detection and Segmentation

Goal: Tell tasks apart and compute IoU.
Module: Vision

## Step 1: Concept
### Three tasks
Classification says what is in an image. Detection also draws a box around each object, and segmentation labels each pixel.

### Comparing boxes
Intersection over union, IoU, is the overlap area divided by the total covered area. It is 1 for identical boxes and 0 for boxes that do not touch.

### Removing duplicates
Detectors often propose several boxes for one object. Non-maximum suppression keeps the box with the highest confidence and drops others that overlap it too much.

### Common models
YOLO is a well known family of fast detectors, Mask R-CNN gives a mask for each object and U-Net is widely used for segmentation.

### Where it is used
Detection and segmentation are used in inspection, traffic cameras and medical scans.

## Step 2: Math
### Formula
IoU = I ÷ (A + B − I). Divide the shared area by the area covered by both boxes together. If you already know this formula, you can move on.

### Formula explanation
- **IoU** = intersection over union (read as: I O U). How well two boxes overlap, from 0 (no overlap) to 1 (the same box). Here IoU = 0.33
- **I** = intersection area. The area the two boxes share. Here I = 8
- **A** = area of the first box. The first box runs from (0, 0) to (4, 4), so A = 4 × 4 = 16
- **B** = area of the second box. The second box runs from (2, 0) to (6, 4), so B = 4 × 4 = 16
- **A + B − I** = union area. The area covered by either box. The shared part is counted twice in A + B, so we remove it once: 16 + 16 − 8 = 24

### Two boxes
- Box A goes from (0, 0) to (4, 4), box B from (2, 0) to (6, 4)
- Areas: 4 × 4 = 16 each
- Overlap: width 4 − 2 = 2, height 4, area 8
- Union: 16 + 16 − 8 = 24
- IoU = 8 ÷ 24 = 0.33

## Step 3: Questions and answers
**Question 1:** Overlap 5 and union 20. IoU?
A) 0.5  B) 4  C) 0.25  D) 15
**Answer: C.** 5 ÷ 20 = 0.25.

**Question 2:** Which task labels every pixel?
A) Detection  B) Regression  C) Classification  D) Segmentation
**Answer: D.** Pixels get labels.

**Question 3:** IoU of boxes that do not touch?
A) 0  B) 0.5  C) −1  D) 1
**Answer: A.** There is no overlap.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, create a new notebook, paste this into one cell and press run. You may also skip it and go to the next lesson.

```python
def area(r):
    return (r[2] - r[0]) * (r[3] - r[1])

def iou(a, b):                       # a box is (x1, y1, x2, y2)
    w = max(0, min(a[2], b[2]) - max(a[0], b[0]))      # width of the shared part
    h = max(0, min(a[3], b[3]) - max(a[1], b[1]))      # height of the shared part
    inter = w * h
    return inter / (area(a) + area(b) - inter)

a, b = (0, 0, 4, 4), (2, 0, 6, 4)
print("areas:", area(a), area(b))
print("IoU of the lesson's boxes:", round(iou(a, b), 2))
print("same box:", iou(a, a), "| no overlap:", iou(a, (10, 10, 14, 14)))
print("counts as a correct detection (IoU >= 0.5)?", iou(a, b) >= 0.5)
```
