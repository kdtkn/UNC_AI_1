from pathlib import Path
import unittest
import pandas as pd
import numpy as np
from visualizations.feature_tables import raw_nonlinear, feature_tables

ROOT = Path(__file__).resolve().parents[1]

class FinalAnalysisTests(unittest.TestCase):
    def test_report(self):
        a = pd.read_csv(ROOT / "experiments/repeated_results.csv")
        b = pd.read_csv(ROOT / "experiments/scenario_results.csv")
        base = ROOT / "data/processed/experiments/E00"
        train, test = (pd.read_csv(base / f"X_{part}.csv") for part in ("train", "test"))
        expected = {"U01": [0.0165, 0.0002, 0.0007, -0.379, -0.237],
                    "U02": [0.0452, 0.0020, 0.0003, -0.381, -0.238],
                    "U03": [0.0632, -0.0003, 0.0003, -0.380, -0.240]}
        for scenario, values in expected.items():
            rows = a[(a.experiment_id == scenario) & (a.feature == a.configuration)]
            self.assertEqual(len(rows), 5)
            np.testing.assert_allclose(rows[["mdi","pi_mean","mdi_oob"]].mean(), values[:3], atol=0.00006, rtol=0)
            corr = []
            for _, row in b[b.experiment_id == scenario].iterrows():
                z, _ = raw_nonlinear(train, test, int(row.requested_cardinality), int(row.model_seed))
                corr.append([train.age.corr(z), train.age.corr(z, method="spearman")])
                feature_tables(ROOT, row)
            np.testing.assert_allclose(np.mean(corr, axis=0), values[3:], atol=0.0006, rtol=0)
        self.assertAlmostEqual(b[b.experiment_id == "U03"].test_cardinality.mean(), 34.2)
