"""Independent checks for the released Cleveland tables and paired E00 metrics."""
import unittest

import numpy as np
import pandas as pd

from src.audit_results import verify_ranks
from src.prepare_heart_disease import TARGET, apply_imputer, fit_train_imputer, load_raw_data
from src.run_experiments import PROJECT_DIR, nonlinear_experiment
from src.random_forest import load_experiment_data


class ClevelandQA(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        folder = PROJECT_DIR / "experiments"
        cls.t = pd.read_csv(folder / "repeated_results.csv")
        cls.s = pd.read_csv(folder / "scenario_results.csv")
        cls.base = load_experiment_data(PROJECT_DIR / "data/processed/experiments/E00")
        cls.features = cls.base[0].columns.tolist()

    def test_saved_split_and_train_only_imputation(self):
        data = PROJECT_DIR / "data"
        raw = load_raw_data(data / "raw/processed.cleveland.data")
        x = raw.drop(columns=TARGET)
        folder = data / "processed/splits"
        train = pd.read_csv(folder / "record_ids.csv").record_id
        test = pd.read_csv(folder / "record_ids_test.csv").record_id
        self.assertEqual((len(train), len(test)), (242, 61))
        self.assertFalse(set(train) & set(test))
        self.assertEqual(set(train) | set(test), set(range(len(raw))))
        filled = apply_imputer(x, fit_train_imputer(x.iloc[train]))
        for indices, saved_x, saved_y in ((train, *self.base[:2]), (test, *self.base[2:])):
            pd.testing.assert_frame_equal(filled.iloc[indices].reset_index(drop=True), saved_x,
                                          check_dtype=False)
            np.testing.assert_array_equal(raw[TARGET].iloc[indices] > 0, saved_y)

    def test_all_repeats_and_methods(self):
        verify_ranks(self.t, self.features)
        keys = ["experiment_id", "repeat_id", "model_seed"]
        self.assertEqual(len(self.s), 80)
        self.assertFalse(self.s.duplicated(keys[:2]).any())
        common = self.t[self.s.columns].drop_duplicates()
        pd.testing.assert_frame_equal(common.set_index(keys).sort_index(),
                                      self.s.set_index(keys).sort_index())

    def test_bad_pair_duplicate_and_missing_run(self):
        bad = self.t.copy()
        bad.loc[(bad.experiment_id == "E00") & (bad.repeat_id == 1), "repeat_id"] = 6
        with self.assertRaisesRegex(ValueError, "unpaired"):
            verify_ranks(bad, self.features)
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            verify_ranks(pd.concat([self.t, self.t.iloc[:1]]), self.features)
        with self.assertRaises(ValueError):
            verify_ranks(self.t.iloc[13:], self.features)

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

    def test_nonlinear_train_boundaries_and_raw_phik(self):
        train, _, test, _ = self.base
        for row in self.s[self.s.experiment_id.str.startswith("U")].itertuples():
            k = int(row.requested_cardinality)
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
                key = split + "_phik_age_synthetic_raw"
                self.assertAlmostEqual(params[key], getattr(row, key), places=10)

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
