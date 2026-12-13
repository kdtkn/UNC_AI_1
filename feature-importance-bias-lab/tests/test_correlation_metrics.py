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

    def test_nonlinear(self):
        x = pd.Series(np.linspace(-1,1,201))
        a = associations(x*x, x, interval_y=True)
        self.assertAlmostEqual(a['pearson'], 0)
        self.assertGreater(a['phik'], 0.5)
