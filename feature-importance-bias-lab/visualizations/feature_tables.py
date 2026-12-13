import numpy as np
import pandas as pd

# Reproduced from ml-engineer-assistant: src/prepare_heart_disease.py and src/run_experiments.py.
def _fit_quantile_boundaries(values: np.ndarray, cardinality: int) -> np.ndarray:
    """Fit deterministic, balanced category boundaries on training values."""
    ordered = np.sort(np.asarray(values, dtype=float))
    if len(ordered) < cardinality:
        raise ValueError("Для заданной кардинальности недостаточно обучающих наблюдений")
    # Midpoints between adjacent sorted values avoid assigning a training value
    # to the wrong side of a boundary and produce all requested train categories.
    cut_positions = [int(np.floor(i * len(ordered) / cardinality)) for i in range(1, cardinality)]
    boundaries = [(ordered[pos - 1] + ordered[pos]) / 2.0 for pos in cut_positions]
    return np.asarray(boundaries, dtype=float)


def _apply_quantile_boundaries(values: np.ndarray, boundaries: np.ndarray) -> np.ndarray:
    """Apply previously fitted boundaries; this function never fits on input."""
    return np.digitize(np.asarray(values, dtype=float), boundaries, right=False).astype("int64")


def nonlinear_experiment(baseline, cardinality, seed):
    X_train, y_train, X_test, y_test = baseline
    rng = np.random.default_rng(np.random.SeedSequence([seed, cardinality]))
    center = X_train["age"].median()
    scale = X_train["age"].std()
    train_values = ((X_train["age"] - center) / scale) ** 2 + rng.normal(0, 0.05, len(X_train))
    test_values = ((X_test["age"] - center) / scale) ** 2 + rng.normal(0, 0.05, len(X_test))
    boundaries = _fit_quantile_boundaries(train_values, cardinality)
    name = f"synthetic_age_squared_c{cardinality}"
    train = X_train.assign(**{name: _apply_quantile_boundaries(train_values, boundaries)})
    test = X_test.assign(**{name: _apply_quantile_boundaries(test_values, boundaries)})
    parameters = {
        "configuration": name,
        "dependency_type": "nonlinear",
        "requested_cardinality": cardinality,
        "train_cardinality": train[name].nunique(),
        "test_cardinality": test[name].nunique(),
    }
    for partition, features in (("train", train), ("test", test)):
        age, synthetic = features["age"], features[name]
        varies = age.nunique() > 1 and synthetic.nunique() > 1
        parameters[f"{partition}_correlation_with_age"] = age.corr(synthetic) if varies else np.nan
        parameters[f"{partition}_spearman_with_age"] = (
            age.corr(synthetic, method="spearman") if varies else np.nan
        )
    return parameters, (train, y_train, test, y_test)


def feature_tables(root, row):
    folder = root / "data/processed/experiments"
    scenario = row["experiment_id"]
    if not scenario.startswith("U"):
        return tuple(pd.read_csv(folder / scenario / f"X_{part}.csv") for part in ("train", "test"))
    base = folder / "E00"
    train, test = (pd.read_csv(base / f"X_{part}.csv") for part in ("train", "test"))
    params, data = nonlinear_experiment((train, None, test, None), int(row["requested_cardinality"]), int(row["model_seed"]))
    for part in ("train", "test"):
        for suffix in ("correlation_with_age", "spearman_with_age"):
            key = f"{part}_{suffix}"
            if not np.isclose(params[key], row[key], equal_nan=True):
                raise ValueError(f"Reconstructed {key} differs from ML results")
    return data[0], data[2]

def raw_nonlinear(train, test, cardinality, seed):
    rng = np.random.default_rng(np.random.SeedSequence([seed, cardinality]))
    center, scale = train["age"].median(), train["age"].std()
    return tuple(((x["age"] - center) / scale)**2 + rng.normal(0, 0.05, len(x)) for x in (train, test))
