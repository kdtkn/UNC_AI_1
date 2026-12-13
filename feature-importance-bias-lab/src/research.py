"""Paired descriptive analysis of the frozen Cleveland runs. No model fitting."""
from pathlib import Path

import numpy as np
import pandas as pd

from .audit_results import verify_ranks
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


def main():
    s, runs = load_runs()
    paired = contrasts(runs)
    folder = ROOT / "research"
    folder.mkdir(exist_ok=True)
    outputs = {
        "scenarios": summary(s, ["experiment_id"], [c for c in s.select_dtypes("number")
                             if c not in KEY and not c.startswith(tuple(METHODS))]),
        "methods": summary(runs, ["experiment_id", "method"], METRICS),
        "paired": paired.set_index(["pair", "method", "repeat_id", "model_seed"]),
        "contrasts": summary(paired, ["pair", "method"], METRICS),
    }
    for name, table in outputs.items():
        table.to_csv(folder / (name + ".csv"), float_format="%.8f")


if __name__ == "__main__":
    main()
