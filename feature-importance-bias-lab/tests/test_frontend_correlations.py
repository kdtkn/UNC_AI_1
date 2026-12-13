from pathlib import Path
import unittest
import pandas as pd
import numpy as np
import phik
from visualizations.feature_tables import feature_tables

ROOT = Path(__file__).resolve().parents[1]

class CorrelationTests(unittest.TestCase):
    def test_matrices(self):
        rows = pd.read_csv(ROOT / "experiments/scenario_results.csv")
        for scenario in ["E00", "E01", "N01", "U01", "U02", "U03"]:
            row = rows[rows.experiment_id == scenario].iloc[0]
            for x in feature_tables(ROOT, row):
                for method in ["pearson", "spearman"]:
                    matrix = x.corr(method=method, numeric_only=True)
                    np.testing.assert_allclose(matrix, matrix.T, equal_nan=True)
                matrix = x.phik_matrix(interval_cols=[c for c in x.columns if c in {"age","trestbps","chol","thalach","oldpeak"}], njobs=1)
                np.testing.assert_allclose(matrix, matrix.T, equal_nan=True)
                self.assertTrue(((matrix.to_numpy()[np.isfinite(matrix)] >= 0) & (matrix.to_numpy()[np.isfinite(matrix)] <= 1)).all())
                if scenario.startswith("U"):
                    self.assertTrue(np.isfinite(matrix.loc["age", row.configuration]))
