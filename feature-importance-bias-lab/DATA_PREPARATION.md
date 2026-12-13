# Heart Disease data preparation

## Dataset

The project uses the processed Cleveland subset of the UCI Heart Disease dataset (`data/raw/processed.cleveland.data`): 303 records, 13 predictors and the original `num` target (0–4). The project target is binary: `num == 0` becomes 0 (no disease); `num in {1,2,3,4}` becomes 1 (disease).

## Reproducible preparation

From the `feature-importance-bias-lab` directory:

```bash
python -m pip install -r requirements.txt
python src/prepare_heart_disease.py
python -m unittest discover -s tests -v
```

The split is stratified, 80/20, with `random_state=42`. Imputation values are learned only from the training partition: median for continuous variables and mode for categorical variables. The same split is reused for every experiment.

## Experiment design

- `E00`: original predictors only.
- `E01`–`E09`: one ordinal synthetic feature, across cardinalities 2, 10, 50 and requested Pearson correlations with `age` of 0.1, 0.5, 0.8.
- `N01`–`N03`: independent categorical noise features with cardinalities 2, 10, 50.

The requested correlation can be mathematically unattainable at low cardinality. The pipeline therefore records the achieved correlation and absolute error instead of claiming the requested value was reached. Synthetic features are generated deterministically with fixed seeds.

## Output

Each experiment directory under `data/processed/experiments/` contains `X_train.csv`, `X_test.csv`, `y_train.csv`, `y_test.csv`, and `metadata.json`. Global metadata and experiment summaries are also written to `data/processed/`.


## Association audit

Run `python -m src.audit_correlations` from the project directory after installing requirements. It verifies saved metadata against actual data and writes `experiments/scenario_results_enriched.csv` and `experiments/correlation_results.csv` without overwriting existing model results.

Pearson and Spearman use numeric codes, so nominal category results depend on coding. Phi_K uses noise correction and ten equal-width bins for continuous variables only (age, trestbps, chol, thalach, oldpeak and the raw quadratic score). Every synthetic category is retained even at 50 levels. Bins for this descriptive diagnostic are computed separately per partition. The model's quantile boundaries are fitted only on train. Small test samples and sparse tables limit reliability. Phi_K is unsigned. Cardinality counts distinct nonmissing values before binning. Undefined coefficients remain missing.

U01–U03 use squared standardized age with Gaussian noise (SD 0.05), train median and standard deviation, and train-fitted quantile boundaries. Seeds 42–46 vary both model and U data; E/N data remain fixed. The audit checks original predictors and targets against E00. Nonzero Pearson is possible with asymmetric age distributions.

Both ML exports already include the age diagnostics. The detailed audit covers the 13 original predictors and the target on both splits for all 75 augmented runs (2,100 rows). Filter reference=age to compare with the ML exports. E00 has no additional feature. Use `python -m src.audit_results --check-only` for read-only validation.
