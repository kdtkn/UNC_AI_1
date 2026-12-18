"""Re-check the Cleveland findings across five stratified test folds."""
import argparse
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import StratifiedKFold

from .mdi import compare_forest_mdi
from .mdi_oob import calculate_mdi_oob
from .prepare_heart_disease import (
    CARDINALITIES, CORRELATIONS, TARGET, _apply_quantile_boundaries,
    _fit_quantile_boundaries, apply_imputer, fit_train_imputer,
    load_raw_data, make_correlated_feature,
)
from .random_forest import train_random_forest
from .run_experiments import PROJECT_DIR, add_rank_comparisons


SPLIT_SEED = 31415
MODEL_SEED = 42
NOISE_SEED = 27180
PERMUTATION_SEED = 16180
N_FOLDS = 5
N_PERMUTATIONS = 30
EXTRA = "synthetic"
METHODS = ("mdi", "pi", "mdi_oob")


def permutation_drops(model, X, y, groups, permutations, baseline_auc):
    """Permute all columns of a group together using the same row order."""
    data = X.to_numpy()
    positive = list(model.classes_).index(1)
    drops = {}
    for group in groups:
        indices = X.columns.get_indexer(group)
        if (indices < 0).any():
            raise ValueError(f"Unknown columns in {group}")
        batch = np.repeat(data[None, :, :], len(permutations), axis=0)
        batch[:, :, indices] = data[permutations[:, :, None], indices]
        frame = pd.DataFrame(batch.reshape(-1, data.shape[1]), columns=X.columns)
        predictions = model.predict_proba(frame)[:, positive].reshape(len(permutations), len(X))
        drops[group] = np.array([baseline_auc - roc_auc_score(y, row) for row in predictions])
    return drops


def evaluate(X_train, y_train, X_test, y_test, permutations):
    model = train_random_forest(X_train, y_train, seed=MODEL_SEED)
    auc = roc_auc_score(y_test, model.predict_proba(X_test)[:, list(model.classes_).index(1)])
    groups = [(column,) for column in X_test]
    age_group = ("age", EXTRA)
    if EXTRA in X_test:
        groups.append(age_group)
    drops = permutation_drops(model, X_test, y_test, groups, permutations, auc)
    importance = compare_forest_mdi(model, X_train.columns).join(
        calculate_mdi_oob(model, X_train, y_train).set_index("feature")
    )
    importance["pi_mean"] = [drops[(column,)].mean() for column in importance.index]
    importance["pi_std"] = [drops[(column,)].std() for column in importance.index]
    group_pi = drops[age_group].mean() if age_group in drops else np.nan
    return importance.reset_index(), auc, group_pi


def scenarios(train, test, noise_seed):
    yield "E00", 0, np.nan, train, test
    rng = np.random.default_rng(noise_seed)
    train_noise = rng.normal(size=len(train))
    test_noise = rng.normal(size=len(test))
    for cardinality in CARDINALITIES:
        boundaries = _fit_quantile_boundaries(train_noise, cardinality)
        yield f"K{cardinality}_R0.0", cardinality, 0.0, train.assign(
            synthetic=_apply_quantile_boundaries(train_noise, boundaries)
        ), test.assign(synthetic=_apply_quantile_boundaries(test_noise, boundaries))
        for correlation in CORRELATIONS:
            # The generator draws the same latent noise vectors for every cell.
            a, b, _ = make_correlated_feature(
                train.age, test.age, cardinality, correlation, noise_seed,
            )
            yield f"K{cardinality}_R{correlation:.1f}", cardinality, correlation, train.assign(
                synthetic=a
            ), test.assign(synthetic=b)


def run(raw, folds=None, *, report=print):
    y = (raw[TARGET] > 0).astype(int)
    x = raw.drop(columns=TARGET)
    cv = StratifiedKFold(n_splits=N_FOLDS, shuffle=True, random_state=SPLIT_SEED)
    tables, runs, splits = [], [], []
    for fold, (train_ids, test_ids) in enumerate(cv.split(x, y), 1):
        if folds is not None and fold not in folds:
            continue
        splits.extend({"fold": fold, "record_id": index} for index in test_ids)
        train = x.iloc[train_ids]
        test = x.iloc[test_ids]
        fills = fit_train_imputer(train)
        train, test = apply_imputer(train, fills), apply_imputer(test, fills)
        rng = np.random.default_rng(PERMUTATION_SEED + fold)
        permutations = np.array([rng.permutation(len(test)) for _ in range(N_PERMUTATIONS)])
        fold_tables = []
        for ident, k, r, a, b in scenarios(train, test, NOISE_SEED + fold):
            scores, auc, group_pi = evaluate(a, y.iloc[train_ids], b, y.iloc[test_ids], permutations)
            fold_tables.append(scores.assign(experiment_id=ident, fold=fold))
            summary = {
                "fold": fold, "experiment_id": ident, "requested_cardinality": k,
                "requested_pearson": r, "roc_auc": auc, "group_pi": group_pi,
            }
            if k:
                summary.update(
                    test_cardinality=b[EXTRA].nunique(), train_cardinality=a[EXTRA].nunique(),
                    test_pearson=b.age.corr(b[EXTRA]), train_pearson=a.age.corr(a[EXTRA]),
                )
            runs.append(summary)
        tables.append(add_rank_comparisons(pd.concat(fold_tables, ignore_index=True)))
        report(f"Fold {fold}: {len(fold_tables)} models", flush=True)
    return pd.concat(tables, ignore_index=True), pd.DataFrame(runs), pd.DataFrame(splits)


def paired_results(features, runs):
    """Define all contrasts within a fold on identical test records."""
    key = ["fold", "experiment_id"]
    pi = features.pivot(index=key, columns="feature", values="pi_mean")
    rank_metrics = [f"{m}_{metric}" for m in METHODS
                    for metric in ("original_rank", "mean_absolute_rank_shift")]
    age = features.loc[features.feature.eq("age")].set_index(key)[rank_metrics]
    result = runs.set_index(key).join(age).join(pi[["age", EXTRA]].rename(
        columns={"age": "age_pi", EXTRA: "synthetic_pi"},
    ))
    result["joint_minus_max_single_pi"] = result.group_pi - result[
        ["age_pi", "synthetic_pi"]
    ].max(axis=1)
    noise = features.loc[features.feature.eq(EXTRA)].set_index(key)
    result = result.join(noise[[f"{m}_rank" for m in METHODS]].add_prefix("synthetic_"))
    result["synthetic_mdi"] = noise.mdi
    result["synthetic_mdi_oob"] = noise.mdi_oob
    return result.reset_index()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=PROJECT_DIR / "research" / "sensitivity")
    parser.add_argument("--fold", nargs="+", type=int, choices=range(1, N_FOLDS + 1))
    args = parser.parse_args()
    if args.fold and args.output.resolve() == (PROJECT_DIR / "research" / "sensitivity").resolve():
        parser.error("Use --output with a separate directory for selected folds.")
    raw = load_raw_data(PROJECT_DIR / "data" / "raw" / "processed.cleveland.data")
    features, runs, splits = run(raw, args.fold)
    args.output.mkdir(parents=True, exist_ok=True)
    for name, table in {
        "features": features, "runs": paired_results(features, runs), "test_ids": splits,
    }.items():
        table.to_csv(args.output / f"{name}.csv", index=False, float_format="%.12g")


if __name__ == "__main__":
    main()
