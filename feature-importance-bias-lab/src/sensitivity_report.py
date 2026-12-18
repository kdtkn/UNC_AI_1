"""Summarize paired fold differences and plot the Cleveland sensitivity checks."""
import argparse
from pathlib import Path

import pandas as pd

from .prepare_heart_disease import CARDINALITIES
from .sensitivity import METHODS, N_FOLDS, PROJECT_DIR


OUTCOMES = [
    "roc_auc", "age_pi", "synthetic_pi", "group_pi", "joint_minus_max_single_pi",
    "synthetic_mdi", "synthetic_mdi_oob",
    *(f"synthetic_{method}_rank" for method in METHODS),
    *(f"{method}_original_rank" for method in METHODS),
    *(f"{method}_mean_absolute_rank_shift" for method in METHODS),
]


def fold_contrasts(runs):
    conditions = runs.loc[runs.experiment_id.ne("E00")].set_index(["experiment_id", "fold"])
    if not conditions.index.is_unique:
        raise ValueError("A scenario must occur only once per fold.")
    by_case = {case: frame.droplevel("experiment_id")[OUTCOMES].sort_index()
               for case, frame in conditions.groupby(level="experiment_id")}
    noise = by_case["K50_R0.0"] - by_case["K2_R0.0"]
    dependence = {k: by_case[f"K{k}_R0.8"] - by_case[f"K{k}_R0.0"] for k in CARDINALITIES}
    pairs = {
        "cardinality_at_noise_50_minus_2": noise,
        **{f"dependence_at_k{k}_r0.8_minus_noise": diff for k, diff in dependence.items()},
        "interaction_k50_minus_k2": dependence[50] - dependence[2],
    }
    result = pd.concat(pairs, names=["contrast"]).reset_index()
    result[OUTCOMES] = result[OUTCOMES].mask(result[OUTCOMES].abs() < 1e-12, 0)
    return result


def summarize(differences):
    grouped = differences.melt(id_vars=["contrast", "fold"], var_name="outcome")
    return grouped.groupby(["contrast", "outcome"]).value.agg(
        n="count", mean="mean", sd="std", minimum="min", maximum="max",
        positive=lambda x: x.gt(0).sum(), negative=lambda x: x.lt(0).sum(),
    ).reset_index()


def plot(runs, differences, path):
    import matplotlib.pyplot as plt
    import numpy as np

    fig, axes = plt.subplots(1, 3, figsize=(13.5, 4.5), layout="constrained")
    colors = ("#1e59a0", "#aa4b22", "#2b7856")
    columns = range(len(CARDINALITIES))
    control = runs.loc[runs.requested_pearson.eq(0)]
    for method, name, color in zip(METHODS, ("MDI", "PI", "MDI-OOB"), colors):
        rank = f"synthetic_{method}_rank"
        for _, fold in control.groupby("fold"):
            axes[0].plot(columns, fold.sort_values("requested_cardinality")[rank],
                         color=color, alpha=0.17, lw=0.8)
        mean = control.groupby("requested_cardinality")[rank].mean().reindex(CARDINALITIES)
        axes[0].plot(columns, mean, marker="o", color=color, label=name)
    axes[0].set(ylim=(14.5, 0.5), ylabel="Место шума из 14", title="Кардинальность шума")
    axes[0].legend(frameon=False, loc="upper right")

    for index, k in enumerate(CARDINALITIES):
        diff = differences.loc[differences.contrast.eq(f"dependence_at_k{k}_r0.8_minus_noise"), "age_pi"]
        axes[1].scatter(index + np.linspace(-0.15, 0.15, len(diff)), diff, color=colors[0], alpha=0.68)
        axes[1].scatter(index, diff.mean(), marker="D", color="#122339", s=32)
    axes[1].axhline(0, color="#8492a1", lw=1)
    axes[1].set(ylabel="Разность PI возраста (ΔROC-AUC)",
                title="Связь 0,8 против шума")

    strong = runs.loc[runs.requested_pearson.eq(0.8)]
    for score, idx, label in (("age_pi", 0, "Возраст"), ("synthetic_pi", 1, "Добавленный"),
                               ("group_pi", 2, "Оба столбца")):
        mean = strong.groupby("requested_cardinality")[score].mean().reindex(CARDINALITIES)
        axes[2].plot(columns, mean, marker="o", color=colors[idx], label=label)
    axes[2].axhline(0, color="#8492a1", lw=1)
    axes[2].set(ylabel="Падение ROC-AUC", title="PI при связи 0,8")
    axes[2].legend(frameon=False)
    for ax in axes:
        ax.set_xticks(columns, CARDINALITIES)
        ax.set_xlabel("Число категорий на train")
        ax.spines[["top", "right"]].set_visible(False)
    fig.suptitle("Cleveland · пять стратифицированных разбиений", fontsize=15, fontweight="bold")
    fig.savefig(path, dpi=160)
    plt.close(fig)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--folder", type=Path, default=PROJECT_DIR / "research" / "sensitivity")
    parser.add_argument("--check-only", action="store_true")
    args = parser.parse_args()
    runs = pd.read_csv(args.folder / "runs.csv")
    differences = fold_contrasts(runs)
    if not differences.groupby("contrast").fold.nunique().eq(N_FOLDS).all():
        raise ValueError(f"Every contrast requires {N_FOLDS} folds.")
    for name, table in {"paired": differences, "contrasts": summarize(differences)}.items():
        path = args.folder / f"{name}.csv"
        if args.check_only:
            pd.testing.assert_frame_equal(
                pd.read_csv(path), table, check_dtype=False, atol=1e-10, rtol=0,
            )
        else:
            table.to_csv(path, index=False, float_format="%.12g")
    if not args.check_only:
        plot(runs, differences, args.folder / "sensitivity.png")
    print(f"{'Verified' if args.check_only else 'Wrote'} {len(differences)} fold contrasts.")


if __name__ == "__main__":
    main()
