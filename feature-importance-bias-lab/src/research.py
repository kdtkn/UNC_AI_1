"""Paired descriptive analysis of the frozen Cleveland runs. No model fitting."""
import argparse
from pathlib import Path

import numpy as np
import pandas as pd

from .audit_results import verify_ranks
from .prepare_heart_disease import CARDINALITIES, CORRELATIONS
from .run_experiments import scenario_results

ROOT = Path(__file__).resolve().parents[1]
KEY = ["experiment_id", "repeat_id", "model_seed"]
METHODS = {"mdi": "mdi", "pi": "pi_mean", "mdi_oob": "mdi_oob"}
METRICS = ["importance", "rank", "age_shift", "age_rank_shift", "mean_abs_shift",
           "mars", "rho", "auc_delta"]


def load_runs():
    folder = ROOT / "experiments"
    t = pd.read_csv(folder / "repeated_results.csv")
    s = pd.read_csv(folder / "scenario_results.csv")
    features = pd.read_csv(ROOT / "data/processed/experiments/E00/X_train.csv", nrows=0).columns
    verify_ranks(t, list(features))
    pd.testing.assert_frame_equal(
        scenario_results(t).set_index(KEY).sort_index(), s.set_index(KEY).sort_index(),
        check_dtype=False, check_like=True)
    s = s.set_index(KEY).sort_index()
    extra = t[t.feature == t.configuration].set_index(KEY)
    age = t[t.feature == "age"].set_index(KEY)
    parts = []
    for m, score in METHODS.items():
        d = pd.DataFrame(index=s.index)
        d["method"] = m
        d["importance"] = extra[score]
        d["rank"] = extra[m + "_rank"]
        d["age_shift"] = age[m + "_importance_shift"]
        d["age_rank_shift"] = age[m + "_rank_shift"]
        d["mean_abs_shift"] = t[m + "_importance_shift"].abs().groupby(
            [t[k] for k in KEY]).mean()
        d["mars"] = s[m + "_mean_absolute_rank_shift"]
        d["rho"] = s[m + "_spearman"]
        d["auc_delta"] = s["ROC-AUC"] - s.loc["E00", "ROC-AUC"]
        parts.append(d.reset_index())
    return s.reset_index(), pd.concat(parts, ignore_index=True)


def contrasts(runs):
    keys = ["method", "repeat_id", "model_seed"]
    cases = {k: g.set_index(keys)[METRICS].sort_index()
             for k, g in runs.groupby("experiment_id")}
    pairs = [("N02", "N01"), ("N03", "N01")]
    for i in range(3):
        control = f"N0{i+1}"
        pairs.extend((case, control) for case in
                     [f"E0{3*i+j}" for j in (1, 2, 3)] + [f"U0{i+1}"])
    rows = []
    for case, control in pairs:
        diff = cases[case] - cases[control]
        if len(diff) != 15 or not np.isfinite(diff.to_numpy()).all():
            raise ValueError(f"Incomplete matches for {case} and {control}")
        rows.append(diff.assign(pair=case + "-" + control).reset_index())
    return pd.concat(rows, ignore_index=True)


def summary(df, keys, columns):
    out = df.groupby(keys)[columns].agg(["mean", "std"])
    out.columns = ["_".join(c) for c in out.columns]
    return out


def age_rank_map():
    age = pd.read_csv(ROOT / "experiments" / "repeated_results.csv")
    age = age.loc[age.feature.eq("age")]
    linear = age.loc[age.dependency_type.eq("linear")]
    rows = []
    for (cardinality, correlation), cell in linear.groupby(
        ["requested_cardinality", "requested_correlation"],
    ):
        for method in METHODS:
            ranks = cell[f"{method}_original_rank"]
            baseline = age.loc[age.experiment_id.eq("E00"), f"{method}_original_rank"]
            rows.append({
                "cardinality": int(cardinality), "target_pearson": correlation,
                "method": method, "scenario": cell.experiment_id.iloc[0],
                "n": len(ranks), "mean_rank": ranks.mean(), "rank_sd": ranks.std(),
                "min_rank": ranks.min(), "max_rank": ranks.max(),
                "baseline_mean_rank": baseline.mean(),
                "mean_rank_shift": cell[f"{method}_rank_shift"].mean(),
                "train_pearson": cell.train_correlation_with_age.mean(),
                "test_pearson": cell.test_correlation_with_age.mean(),
            })
    return pd.DataFrame(rows).set_index(["cardinality", "target_pearson", "method"])


def plot_rank_map(table, path):
    import matplotlib.pyplot as plt

    fig, axes = plt.subplots(1, 3, figsize=(12.6, 4.5), layout="constrained")
    for ax, (method, label) in zip(axes, (("mdi", "MDI"), ("pi", "PI"), ("mdi_oob", "MDI-OOB"))):
        data = table.xs(method, level="method")
        values = data.mean_rank.unstack().reindex(index=CARDINALITIES, columns=CORRELATIONS)
        grid = ax.imshow(values, vmin=1, vmax=13, cmap="Blues", aspect="auto")
        for row, k in enumerate(CARDINALITIES):
            for col, rho in enumerate(CORRELATIONS):
                cell = data.loc[(k, rho)]
                color = "white" if cell.mean_rank >= 8.5 else "#152b45"
                ax.text(col, row, f"{cell.mean_rank:.1f}\n[{cell.min_rank:g}–{cell.max_rank:g}]",
                        ha="center", va="center", color=color, fontsize=11)
        ax.set_xticks(range(len(CORRELATIONS)), CORRELATIONS, fontsize=10)
        ax.set_yticks(range(len(CARDINALITIES)), CARDINALITIES, fontsize=10)
        ax.set_xlabel("Заданный Pearson на train")
        ax.set_title(f"{label} · E00: {data.baseline_mean_rank.iloc[0]:.1f}")
    axes[0].set_ylabel("Число категорий на train")
    fig.colorbar(grid, ax=axes, label="Место возраста из 13", ticks=[1, 4, 7, 10, 13],
                 shrink=0.82)
    fig.suptitle("Место возраста на сетке Cleveland\nСреднее и диапазон по пяти seed",
                 fontsize=15, fontweight="bold")
    fig.savefig(path, dpi=160)
    plt.close(fig)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check-only", action="store_true", help="Compare the saved CSVs without writing.")
    args = parser.parse_args()
    s, runs = load_runs()
    paired = contrasts(runs)
    folder = ROOT / "research"
    outputs = {
        "scenarios": summary(s, ["experiment_id"], [c for c in s.select_dtypes("number")
                             if c not in KEY and not c.startswith(tuple(METHODS))]),
        "methods": summary(runs, ["experiment_id", "method"], METRICS),
        "paired": paired.set_index(["pair", "method", "repeat_id", "model_seed"]),
        "contrasts": summary(paired, ["pair", "method"], METRICS),
        "age_rank_map": age_rank_map(),
    }
    if not args.check_only:
        folder.mkdir(exist_ok=True)
    for name, table in outputs.items():
        path = folder / (name + ".csv")
        if args.check_only:
            pd.testing.assert_frame_equal(
                pd.read_csv(path), table.reset_index(), check_dtype=False, atol=1e-8, rtol=0,
            )
        else:
            table.to_csv(path, float_format="%.8f")
    if not args.check_only:
        plot_rank_map(outputs["age_rank_map"], folder / "age_rank_map.png")
    print(f"{'Verified' if args.check_only else 'Wrote'} {len(outputs)} research tables.")


if __name__ == "__main__":
    main()
