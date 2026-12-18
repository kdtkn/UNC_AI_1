"""Coverage and consistency of saved Cleveland repeats."""
import unittest

import numpy as np
import pandas as pd

from src.audit_results import verify_ranks
from src.random_forest import load_experiment_data
from src.run_experiments import PROJECT_DIR


class RepeatedResultsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.t = pd.read_csv(PROJECT_DIR / "experiments/repeated_results.csv")
        cls.s = pd.read_csv(PROJECT_DIR / "experiments/scenario_results.csv")
        cls.base = load_experiment_data(PROJECT_DIR / "data/processed/experiments/E00")
        cls.features = cls.base[0].columns.tolist()

    def test_all_repeats_and_methods(self):
        verify_ranks(self.t, self.features)
        keys = ["experiment_id", "repeat_id", "model_seed"]
        scenarios = [f"E{i:02}" for i in range(10)] + [
            f"{family}{i:02}" for family in ("N", "U") for i in range(1, 4)
        ]
        expected = {(case, repeat, 41 + repeat) for case in scenarios for repeat in range(1, 6)}
        self.assertEqual(len(self.s), len(expected))
        self.assertFalse(self.s.duplicated(keys[:2]).any())
        self.assertEqual(set(self.s[keys].itertuples(index=False, name=None)), expected)
        common = self.t[self.s.columns].drop_duplicates()
        pd.testing.assert_frame_equal(common.set_index(keys).sort_index(),
                                      self.s.set_index(keys).sort_index())

    def test_importance_profiles_are_unique(self):
        columns = ["feature", "mdi", "pi_mean", "pi_std", "mdi_oob"]
        profiles = {}
        for key, group in self.t.sort_values("feature").groupby(["repeat_id", "experiment_id"]):
            profile = tuple(group[columns].itertuples(index=False, name=None))
            self.assertNotIn(profile, profiles, f"Identical importance profiles: {key} and {profiles.get(profile)}")
            profiles[profile] = key
        self.assertEqual(len(profiles), 80)

    def test_static_cardinalities_match_prepared_data(self):
        prepared = PROJECT_DIR / "data/processed/experiments"
        static = self.s[self.s.dependency_type.isin(["linear", "independent"])]
        for case, rows in static.groupby("experiment_id"):
            with self.subTest(case=case):
                train, _, test, _ = load_experiment_data(prepared / case)
                self.assertEqual(rows.configuration.nunique(), 1)
                feature = rows.configuration.iloc[0]
                train_count = train[feature].nunique()
                self.assertTrue(rows.requested_cardinality.eq(train_count).all())
                self.assertTrue(rows.train_cardinality.eq(train_count).all())
                self.assertTrue(rows.test_cardinality.eq(test[feature].nunique()).all())

    def test_bad_pair_duplicate_and_missing_run(self):
        bad = self.t.copy()
        bad.loc[(bad.experiment_id == "E00") & (bad.repeat_id == 1), "repeat_id"] = 6
        with self.assertRaisesRegex(ValueError, "unpaired"):
            verify_ranks(bad, self.features)
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            verify_ranks(pd.concat([self.t, self.t.iloc[:1]]), self.features)
        with self.assertRaises(ValueError):
            verify_ranks(self.t.iloc[13:], self.features)

    def test_all_associations(self):
        details = pd.read_csv(PROJECT_DIR / "experiments/correlation_results.csv")
        self.assertEqual(len(details), 2100)
        self.assertFalse(details.isna().any().any())
        self.assertTrue(details.phik.between(0, 1).all())
        self.assertTrue(details[["pearson", "spearman"]].abs().le(1).all().all())
        keys = ["experiment_id", "repeat_id", "model_seed"]
        expected = self.s[self.s.experiment_id != "E00"].set_index(keys).sort_index()
        for split, n in (("train", 242), ("test", 61)):
            part = details[details.split == split]
            self.assertTrue(part.n.eq(n).all())
            self.assertFalse(part.duplicated(keys + ["reference"]).any())
            self.assertEqual(set(part.reference), set(self.features + ["target"]))
            self.assertTrue(part.groupby(keys).size().eq(14).all())
            age = part[part.reference == "age"].set_index(keys).sort_index()
            pd.testing.assert_index_equal(age.index, expected.index)
            self.assertTrue(age.feature.eq(expected.configuration).all())
            for col, suffix in (("pearson", "correlation_with_age"), ("spearman", "spearman_with_age"),
                                ("phik", "phik_with_age"), ("cardinality", "cardinality")):
                np.testing.assert_allclose(age[col], expected[split + "_" + suffix], atol=1e-10, rtol=1e-10)
