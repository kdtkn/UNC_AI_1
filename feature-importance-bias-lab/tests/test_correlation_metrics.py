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
