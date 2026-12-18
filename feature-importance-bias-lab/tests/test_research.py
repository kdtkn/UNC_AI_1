import unittest

import pandas as pd

from src.research import ROOT, age_rank_map, contrasts, load_runs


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

    def test_report_tables(self):
        folder = ROOT / "research"
        for name, raw, keys in (
            ("scenarios", self.scenarios, ["experiment_id"]),
            ("methods", self.runs, ["experiment_id", "method"]),
            ("contrasts", contrasts(self.runs), ["pair", "method"]),
        ):
            saved = pd.read_csv(folder / (name + ".csv")).set_index(keys)
            grouped = raw.groupby(keys)
            self.assertTrue(grouped.size().eq(5).all())
            for col in saved:
                field, stat = col.rsplit("_", 1)
                expected = grouped[field].agg(stat)
                pd.testing.assert_series_equal(saved[col], expected, check_names=False,
                                               atol=1e-8, rtol=0)

    def test_missing_control(self):
        with self.assertRaises(ValueError):
            contrasts(self.runs[~((self.runs.experiment_id == "N03") & (self.runs.model_seed == 42))])

    def test_saved_pairs(self):
        pd.testing.assert_frame_equal(
            pd.read_csv(ROOT / "research/paired.csv"),
            contrasts(self.runs).set_index(["pair", "method", "repeat_id", "model_seed"]).reset_index(),
            atol=1e-8, rtol=0)

    def test_age_rank_map_uses_original_features_and_all_seeds(self):
        table = age_rank_map()
        self.assertEqual(len(table), 27)
        self.assertTrue(table.n.eq(5).all())
        self.assertTrue(table.mean_rank.between(1, 13).all())
        self.assertAlmostEqual(table.loc[(10, 0.8, "pi"), "mean_rank"], 8.0)
        self.assertAlmostEqual(table.loc[(10, 0.8, "pi"), "baseline_mean_rank"], 6.6)
        pd.testing.assert_frame_equal(
            pd.read_csv(ROOT / "research/age_rank_map.csv"), table.reset_index(),
            check_dtype=False, atol=1e-8, rtol=0,
        )
