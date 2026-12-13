import unittest

import pandas as pd

from src.research import ROOT, contrasts, load_runs


class ResearchTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.scenarios, cls.runs = load_runs()

    def test_pairs_by_seed(self):
        pairs = contrasts(self.runs.sample(frac=1, random_state=5))
        self.assertEqual(len(pairs), 210)
        self.assertTrue(pairs.groupby(["pair", "method"]).model_seed.nunique().eq(5).all())
        for row in pairs.itertuples():
            first, second = row.pair.split("-")
            subset = self.scenarios[self.scenarios.model_seed == row.model_seed].set_index("experiment_id")
            if not first.startswith("N"):
                self.assertEqual(subset.at[first, "train_cardinality"], subset.at[second, "train_cardinality"])
            col = row.method + "_mean_absolute_rank_shift"
            self.assertAlmostEqual(row.mars, subset.at[first, col] - subset.at[second, col])
            self.assertAlmostEqual(row.auc_delta, subset.at[first, "ROC-AUC"] - subset.at[second, "ROC-AUC"])

    def test_missing_control(self):
        with self.assertRaises(ValueError):
            contrasts(self.runs[~((self.runs.experiment_id == "N03") & (self.runs.model_seed == 42))])

    def test_saved_pairs(self):
        pd.testing.assert_frame_equal(
            pd.read_csv(ROOT / "research/paired.csv"),
            contrasts(self.runs).set_index(["pair", "method", "repeat_id", "model_seed"]).reset_index(),
            atol=1e-8, rtol=0)
