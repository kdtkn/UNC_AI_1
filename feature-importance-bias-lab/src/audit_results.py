"""Verify saved Cleveland runs and refresh dependence metrics without retraining."""
import argparse

import numpy as np
import pandas as pd
from scipy.stats import rankdata, spearmanr

from .correlation_metrics import age_diagnostics
from .random_forest import PROCESSED_DATA_DIR, load_experiment_data
from .run_experiments import (
    EXPERIMENTS, PROJECT_DIR, check_augmented_data, nonlinear_experiment,
    add_repeat_stability, scenario_results, write_results,
)


def verify_ranks(table, base_features):
    keys = ["model_seed", "experiment_id", "feature"]
    if table.duplicated(keys).any() or table.duplicated(["repeat_id", "experiment_id", "feature"]).any():
        raise ValueError("Duplicate feature rows")
    expected_cases = {*EXPERIMENTS, "U01", "U02", "U03"}
    model_metrics = [
        "ROC-AUC", "Average Precision", "Accuracy", "Precision", "Recall",
        "F1-score", "OOB Accuracy", "Baseline Accuracy (all zeros)",
    ]
    if set(table["model_seed"]) != set(range(42, 47)) or len(table) != 1115:
        raise ValueError("Expected 1115 feature rows for seeds 42–46")
    for seed, run in table.groupby("model_seed"):
        if set(run["experiment_id"]) != expected_cases or set(run["repeat_id"]) != {seed - 41}:
            raise ValueError(f"Incomplete or unpaired repeat: seed {seed}")
        baseline = run.loc[run["experiment_id"].eq("E00")].set_index("feature")
        for case, rows in run.groupby("experiment_id"):
            scores = rows[model_metrics]
            if not (scores.ge(0) & scores.le(1)).all().all() or not scores.nunique().eq(1).all():
                raise ValueError(f"Invalid or inconsistent model metrics: seed {seed}, {case}")
            group = rows.set_index("feature")
            expected_features = set(base_features)
            if case != "E00":
                expected_features.add(rows["configuration"].iloc[0])
            if set(group.index) != expected_features:
                raise ValueError(f"Unexpected features: seed {seed}, {case}")
            originals = group.loc[base_features]
            added = group.drop(index=base_features)
            for method, score in (("mdi", "mdi"), ("pi", "pi_mean"), ("mdi_oob", "mdi_oob")):
                context = f"seed {seed}, {case}, {method}"
                original_ranks = rankdata(-originals[score])
                shifts = original_ranks - rankdata(-baseline.loc[base_features, score])
                for suffix, actual, expected in (
                    ("rank", group, rankdata(-group[score])),
                    ("original_rank", originals, original_ranks),
                    ("rank_shift", originals, shifts),
                    ("importance_shift", originals, originals[score] - baseline.loc[base_features, score]),
                    ("mean_absolute_rank_shift", group, np.abs(shifts).mean()),
                    ("spearman", group, spearmanr(originals[score], baseline.loc[base_features, score]).statistic),
                ):
                    np.testing.assert_allclose(
                        actual[f"{method}_{suffix}"], expected, rtol=1e-12, atol=1e-12,
                        err_msg=f"{context}, {suffix}",
                    )
                if added[[f"{method}_{suffix}" for suffix in
                          ("original_rank", "rank_shift", "importance_shift")]].notna().any().any():
                    raise ValueError(f"Synthetic feature has baseline comparisons: {context}")


def refresh_dependence(table, baseline, experiments_dir):
    metrics_by_run = []
    static_metrics = {}
    for (case, seed), rows in table.groupby(["experiment_id", "model_seed"]):
        if case == "E00":
            continue
        configuration = rows["configuration"].iloc[0]
        if case.startswith("U"):
            params, data = nonlinear_experiment(baseline, int(rows["requested_cardinality"].iloc[0]), seed)
            check_augmented_data(data, baseline, configuration)
            metrics = {key: value for key, value in params.items() if key.startswith(("train_", "test_"))}
        else:
            if case not in static_metrics:
                data = load_experiment_data(experiments_dir / case)
                check_augmented_data(data, baseline, configuration)
                static_metrics[case] = age_diagnostics(data, configuration)
            metrics = static_metrics[case]
        metrics_by_run.append(dict(experiment_id=case, model_seed=seed, **metrics))
    diagnostics = pd.DataFrame(metrics_by_run)
    phik_columns = ["train_phik_with_age", "test_phik_with_age"]
    if not (diagnostics[phik_columns].ge(0) & diagnostics[phik_columns].le(1)).all().all():
        raise ValueError("Missing or out-of-range categorical Phi_K")
    keys = ["experiment_id", "model_seed"]
    # Keep baseline rows with empty dependence fields.
    updated = table.merge(diagnostics, on=keys, how="left", suffixes=("", "_checked"),
                          validate="many_to_one")
    for column in updated.filter(regex="_checked$"):
        original = column.removesuffix("_checked")
        reported = updated[original].notna()
        np.testing.assert_allclose(updated.loc[reported, original], updated.loc[reported, column],
                                   atol=1e-10, rtol=1e-10, err_msg=original)
        updated[original] = updated.pop(column)
    return updated


def main(*, check_only=False):
    experiments_dir = PROCESSED_DATA_DIR / "experiments"
    baseline = load_experiment_data(experiments_dir / "E00")
    output = PROJECT_DIR / "experiments"
    repeated = output / "repeated_results.csv"
    scenario = output / "scenario_results.csv"
    table = pd.read_csv(repeated)
    verify_ranks(table, baseline[0].columns.tolist())
    pd.testing.assert_frame_equal(table, add_repeat_stability(table), atol=1e-10, rtol=1e-10)
    pd.testing.assert_frame_equal(
        scenario_results(table).reset_index(drop=True), pd.read_csv(scenario),
        check_dtype=False, check_like=True, rtol=1e-10, atol=1e-10,
    )
    updated = refresh_dependence(table, baseline, experiments_dir)
    if check_only:
        pd.testing.assert_frame_equal(table, updated, check_like=True, check_dtype=False,
                                      atol=1e-10, rtol=1e-10)
    else:
        write_results(updated, repeated)
        write_results(scenario_results(updated), scenario)
    print("Verified 80 saved runs and 240 method/scenario comparisons.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check-only", action="store_true", help="Reject missing diagnostics without writing CSVs.")
    main(check_only=parser.parse_args().check_only)
