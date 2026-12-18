"""Verify the grouped permutation and the published five-fold evidence."""
import unittest

import numpy as np
import pandas as pd

from src.prepare_heart_disease import CARDINALITIES, CORRELATIONS
from src.sensitivity import PROJECT_DIR, permutation_drops
from src.sensitivity_report import fold_contrasts, summarize


class GroupPermutationTests(unittest.TestCase):
    def test_columns_move_together_with_one_row_order(self):
        class AveragePredictor:
            classes_ = [0, 1]

            def predict_proba(self, X):
                positive = X[["age", "synthetic"]].mean(axis=1).to_numpy()
                return np.column_stack((1 - positive, positive))

        X = pd.DataFrame({"age": [0, 0, 1, 1], "synthetic": [0, 0, 1, 1]})
        age, both = ("age",), ("age", "synthetic")
        result = permutation_drops(
            AveragePredictor(), X, [0, 0, 1, 1], [age, both],
            np.array([[0, 1, 2, 3], [3, 2, 1, 0]]), baseline_auc=1,
        )
        np.testing.assert_array_equal(result[age], [0, 0.5])
        np.testing.assert_array_equal(result[both], [0, 1])


class SavedSensitivityTests(unittest.TestCase):
    def test_coverage_and_paired_summary(self):
        folder = PROJECT_DIR / "research" / "sensitivity"
        runs = pd.read_csv(folder / "runs.csv")
        features = pd.read_csv(folder / "features.csv")
        ids = pd.read_csv(folder / "test_ids.csv")
        expected_cases = {"E00"} | {
            f"K{k}_R{r:.1f}" for k in CARDINALITIES for r in (0, *CORRELATIONS)
        }
        self.assertEqual(len(runs), 65)
        self.assertEqual(set(ids.record_id), set(range(303)))
        self.assertFalse(ids.record_id.duplicated().any())
        self.assertEqual(ids.groupby("fold").size().tolist(), [61, 61, 61, 60, 60])
        for _, group in runs.groupby("fold"):
            self.assertEqual(set(group.experiment_id), expected_cases)
        counts = features.groupby(["fold", "experiment_id"]).feature.nunique()
        self.assertEqual(len(features), 905)
        self.assertEqual(counts.xs("E00", level="experiment_id").tolist(), [13] * 5)
        self.assertTrue(counts.drop(index="E00", level="experiment_id").eq(14).all())
        age = features.loc[features.feature.eq("age"), ["fold", "experiment_id", "pi_mean"]]
        pd.testing.assert_series_equal(
            runs.set_index(["fold", "experiment_id"]).age_pi,
            age.set_index(["fold", "experiment_id"]).pi_mean,
            check_names=False,
        )
        contrasts = fold_contrasts(runs)
        pd.testing.assert_frame_equal(
            pd.read_csv(folder / "paired.csv"), contrasts, check_dtype=False, atol=1e-10,
        )
        pd.testing.assert_frame_equal(
            pd.read_csv(folder / "contrasts.csv"), summarize(contrasts), check_dtype=False, atol=1e-10,
        )

    def test_browser_snapshots_match_audited_exports(self):
        for name in ("scenario_results.csv", "repeated_results.csv"):
            reference = (PROJECT_DIR / "experiments" / name).read_bytes()
            for site in ("сайт", "сайт-v2/public/course"):
                with self.subTest(site=site, name=name):
                    self.assertEqual(reference, (PROJECT_DIR / site / name).read_bytes())
