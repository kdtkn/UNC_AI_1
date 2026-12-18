"""Independent recalculation of importance comparisons on selected repeats."""
import unittest

import numpy as np
import pandas as pd

from src.run_experiments import PROJECT_DIR


class SampleMetricTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.t = pd.read_csv(PROJECT_DIR / "experiments/repeated_results.csv")

    def test_sample_metrics_without_ranking_helpers(self):
        # Direct counts give average ranks for ties, including the feature itself.
        def ranks(x):
            return np.array([1 + (x > v).sum() + ((x == v).sum() - 1) / 2 for v in x])

        for repeat in range(1, 6):
            rows = self.t[self.t.repeat_id == repeat].set_index(["experiment_id", "feature"])
            base = rows.loc["E00"].sort_index()
            for case in ("E00", "E09", "N03", "U03"):
                current = rows.loc[case].loc[base.index]
                for method, col in (("mdi", "mdi"), ("pi", "pi_mean"), ("mdi_oob", "mdi_oob")):
                    before, after = ranks(base[col]), ranks(current[col])
                    diff = after - before
                    for suffix, value in (
                        ("rank_shift", diff),
                        ("importance_shift", current[col] - base[col]),
                        ("mean_absolute_rank_shift", np.abs(diff).mean()),
                        ("spearman", np.corrcoef(before, after)[0, 1]),
                    ):
                        np.testing.assert_allclose(current[method + "_" + suffix], value, atol=1e-12)
