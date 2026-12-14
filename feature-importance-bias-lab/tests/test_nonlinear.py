"""Training-only quantile boundaries and nonlinear dependence diagnostics."""
import unittest

import numpy as np
import pandas as pd

from src.random_forest import load_experiment_data
from src.run_experiments import PROJECT_DIR, nonlinear_experiment


class NonlinearTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.s = pd.read_csv(PROJECT_DIR / "experiments/scenario_results.csv")
        cls.base = load_experiment_data(PROJECT_DIR / "data/processed/experiments/E00")

    def test_nonlinear_train_boundaries_and_raw_phik(self):
        train, _, test, _ = self.base
        for row in self.s[self.s.experiment_id.str.startswith("U")].itertuples():
            k = {"U01": 2, "U02": 10, "U03": 50}[row.experiment_id]
            self.assertEqual(row.requested_cardinality, k)
            params, data = nonlinear_experiment(self.base, k, row.model_seed)
            rng = np.random.default_rng([row.model_seed, k])
            for split, x, generated in (("train", train, data[0]), ("test", test, data[2])):
                z = ((x.age - train.age.median()) / train.age.std()) ** 2 + rng.normal(0, .05, len(x))
                if split == "train":
                    ordered = np.sort(z)
                    cuts = np.arange(1, k) * len(z) // k
                    bounds = (ordered[cuts-1] + ordered[cuts]) / 2
                codes = np.searchsorted(bounds, z, side="right")
                np.testing.assert_array_equal(generated[row.configuration], codes)
                self.assertEqual(len(np.unique(codes)), getattr(row, split + "_cardinality"))
                if split == "train":
                    self.assertEqual(len(np.unique(codes)), k)
                key = split + "_phik_age_synthetic_raw"
                self.assertAlmostEqual(params[key], getattr(row, key), places=10)
