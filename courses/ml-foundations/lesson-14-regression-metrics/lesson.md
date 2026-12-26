# Lesson 14: Regression Metrics: MAE, RMSE and R²

Goal: Measure a regression model in the units of the problem, and know how good it is compared with a plain average.
Module: ML Foundations

## Step 1: Concept
### Beyond MSE
**The problem with MSE**
MSE is measured in squared units: lakh squared. Nobody can picture a squared lakh, so MSE is hard to explain to a client.

**Three readable numbers**
- MAE: the average mistake in lakh
- RMSE: a typical mistake in lakh that punishes big errors
- R²: how much better the model is than just predicting the average

**Our test**
We score the good-fit line and the overfit curve of lesson 9 on the same 4 test houses, with actual prices 28, 50, 56 and 82 lakh.

### MAE: mean absolute error
**The idea**
Take each error without its sign, then average. The result is in lakh, the unit of the price.

**Our good fit**
The errors are −3.8, 3.9, −4.3, 4.7. Without signs: 3.8, 3.9, 4.3, 4.7. The average is 4.18, so the model is off by about 4.2 lakh on average.

**Treats all mistakes alike**
A mistake of 10 counts exactly twice as much as a mistake of 5.

### RMSE: root mean squared error
**The idea**
Compute the MSE, then take its square root. This returns the number to the original unit.

**Our good fit**
MSE = 17.56, so RMSE = √17.56 = 4.19 lakh.

**Punishes big errors**
Because errors are squared first, one large mistake raises the RMSE much more than the MAE.

### MAE or RMSE?
**Compare on the overfit curve**
The overfit curve has MAE 23.75 and RMSE 28.51. RMSE is higher than MAE because one error, 43.4, is very large.

**Choosing**
- Use MAE when every mistake costs the same per unit
- Use RMSE when big mistakes are much worse than small ones
- Always report the unit

### R²: better than the average?
**The baseline**
The simplest model always predicts the average actual price, here 54.0 lakh. Its total squared error is called SST: −26.0, −4.0, 2.0, 28.0 squared and added gives 1480.

**The comparison**
Our model's squared error is SSE = 70.23. R² = 1 − SSE ÷ SST = 1 − 70.23 ÷ 1480 = 0.95.

**Reading R²**
- R² = 1: perfect predictions
- R² = 0: no better than the average
- R² below 0: worse than the average

### A model worse than the average
**The overfit curve**
Its SSE is 3250.84, far above SST = 1480. So R² = 1 − 3250.84 ÷ 1480 = −1.2.

**Meaning**
A negative R² says the model does worse than a lazy model that always answers with the average. It is a strong warning sign of overfitting.

**Where it is used**
These three numbers are reported for almost every regression model, usually on the test set.

## Step 2: Math
### Formulas
**Formulas**
- MAE = (1/n) × Σ |yᵢ − ŷᵢ|
- RMSE = √( (1/n) × Σ (yᵢ − ŷᵢ)² )
- R² = 1 − SSE ÷ SST
- with SSE = Σ (yᵢ − ŷᵢ)² and SST = Σ (yᵢ − ȳ)²

**How to read them**
MAE averages the sizes of the errors. RMSE is the square root of the average squared error. R² asks how much of the variation around the average the model explains.

### Symbol guide
**Symbols**
- y = actual value. The real price. For house 1, y = 28
- ŷ = predicted value (read as: y-hat). The model's price. For house 1 of the good fit, ŷ = 31.8
- ȳ = mean of y (read as: y-bar). The average actual price. ȳ = (28 + 50 + 56 + 82) ÷ 4 = 54.0
- | | = absolute value. The number without its sign. |−3.8| = 3.8
- √ = square root. The number that gives the original when multiplied by itself. √17.56 = 4.19
- Σ = summation (read as: sigma). Add up everything that follows, for i from 1 to n
- n = number of samples. Here n = 4 test houses
- SSE = sum of squared errors. Σ (yᵢ − ŷᵢ)². For the good fit SSE = 70.23
- SST = total sum of squares. Σ (yᵢ − ȳ)². Here SST = 1480

### Worked MAE and RMSE
**MAE**
- Errors: −3.8, 3.9, −4.3, 4.7
- Absolute: 3.8, 3.9, 4.3, 4.7
- Sum: 16.7
- Divide by 4: 16.7 ÷ 4 = 4.18

**RMSE**
- Squares: 14.44, 15.21, 18.49, 22.09
- Sum: 70.23
- Divide by 4: 70.23 ÷ 4 = 17.56
- Square root: √17.56 = 4.19

### Worked R²
**SST**
- Mean actual price ȳ = 54.0
- Deviations: −26.0, −4.0, 2.0, 28.0
- Squares: 676.0, 16.0, 4.0, 784.0
- SST = 1480

**Good fit**
R² = 1 − 70.23 ÷ 1480 = 0.95

**Overfit**
R² = 1 − 3250.84 ÷ 1480 = −1.2

## Step 3: Questions and Answers
**Question 1:** Errors are −2, 4 and −6. What is the MAE?
A) −1.33  B) 4  C) 2  D) 12
**Answer: B.** Absolute values 2, 4 and 6 add to 12, and 12 ÷ 3 = 4.

**Question 2:** The MSE is 25 lakh². What is the RMSE?
A) 5 lakh  B) 625 lakh  C) 12.5 lakh  D) 2.5 lakh
**Answer: A.** √25 = 5, back in lakh.

**Question 3:** A model has R² = −0.4. What does it mean?
A) It is perfect  B) It is worse than predicting the average  C) It explains 40 percent  D) It has no error
**Answer: B.** A negative R² means the model is worse than the plain average.

## Step 4: Code (Google Colab)
Optional: open colab.research.google.com, start a new notebook, paste this into one cell and press run. Or skip it and go to the next lesson.

```python
import numpy as np

actual = np.array([28, 50, 56, 82])
models = {
    "good fit": np.array([31.8, 46.1, 60.3, 77.3]),
    "overfit": np.array([-7.0, 43.2, 65.8, 125.4]),
}

sst = ((actual - actual.mean()) ** 2).sum()
for name, pred in models.items():
    error = actual - pred
    mae = np.abs(error).mean()
    mse = (error ** 2).mean()
    rmse = np.sqrt(mse)
    r2 = 1 - (error ** 2).sum() / sst
    print(name, "MAE:", round(mae, 2), "RMSE:", round(rmse, 2), "R2:", round(r2, 2))
```
