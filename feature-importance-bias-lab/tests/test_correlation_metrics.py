import unittest
import pandas as pd
import numpy as np
from src.correlation_metrics import associations

class TestAssociations(unittest.TestCase):
    def test_linear(self):
        x = pd.Series(range(20))
        a = associations(x, 2*x, with_phik=False)
        self.assertAlmostEqual(a['pearson'], 1)
        self.assertAlmostEqual(a['spearman'], 1)

    def test_constant(self):
        a = associations(pd.Series([1,1]), pd.Series([1,2]))
        self.assertTrue(np.isnan(a['pearson']))
        self.assertTrue(np.isnan(a['phik']))

    def test_missing_pairs(self):
        x = pd.Series([1., 2., np.nan, 3., 4.])
        y = pd.Series([2., 4., 7., np.nan, 8.])
        actual = associations(x, y)
        self.assertEqual(actual["n"], 3)
        self.assertAlmostEqual(actual["pearson"], 1.)
        self.assertAlmostEqual(actual["spearman"], 1.)
        self.assertTrue(0 <= actual["phik"] <= 1)

    def test_fifty_categories_are_not_rebinned(self):
        import phik
        age = pd.Series(np.tile(np.arange(50), 8))
        category = (age % 10) * 5 + age // 10
        frame = pd.DataFrame({"age": age, "category": category})
        ref = frame.phik_matrix(interval_cols=["age"], bins=10, njobs=1)
        actual = associations(category, age, interval_y=True)
        self.assertAlmostEqual(actual["phik"], ref.loc["age", "category"])
        rebinned = associations(category, age, interval_x=True, interval_y=True)
        self.assertGreater(actual["phik"], rebinned["phik"])

    def test_nonlinear(self):
        x = pd.Series(np.linspace(-1,1,201))
        a = associations(x*x, x, interval_x=True, interval_y=True)
        self.assertAlmostEqual(a['pearson'], 0)
        self.assertGreater(a['phik'], 0.5)

    def test_exact_independence_on_balanced_contingency_table(self):
        x = pd.Series(np.repeat(np.arange(4), 60))
        y = pd.Series(np.tile(np.arange(3), 80))
        self.assertAlmostEqual(associations(x, y)["phik"], 0.0)

    def test_perfect_categorical_association_is_label_invariant(self):
        x = pd.Series(np.repeat(np.arange(3), 100))
        labels = x.map({0: "b", 1: "c", 2: "a"})
        self.assertAlmostEqual(associations(x, labels, linear=False)["phik"], 1.0)

    def test_symmetry_when_only_one_variable_is_continuous(self):
        x = pd.Series(np.linspace(-1, 1, 401))
        category = pd.Series(np.digitize(x**2, [0.1, 0.4, 0.8]))
        forward = associations(x, category, interval_x=True)
        reverse = associations(category, x, interval_y=True)
        self.assertGreater(forward["phik"], 0.5)
        self.assertAlmostEqual(forward["phik"], reverse["phik"])

    def test_missing_pairs_match_explicit_complete_cases(self):
        x = pd.Series(np.arange(100, dtype=float))
        y = (x // 10) % 3
        x.loc[[0, 60]] = np.nan
        y.loc[[1, 99]] = np.nan
        complete = x.notna() & y.notna()
        actual = associations(x, y, interval_x=True)
        self.assertEqual(actual["n"], 96)
        self.assertAlmostEqual(
            actual["phik"],
            associations(x[complete], y[complete], interval_x=True)["phik"],
        )

    def test_no_complete_pairs_or_constant_after_filtering(self):
        for x, y, expected_n in (
            ([1, np.nan], [np.nan, 2], 0),
            ([1, 1, 2], [1, 2, np.nan], 2),
        ):
            with self.subTest(expected_n=expected_n):
                result = associations(pd.Series(x), pd.Series(y))
                self.assertEqual(result["n"], expected_n)
                self.assertTrue(np.isnan(result["phik"]))
