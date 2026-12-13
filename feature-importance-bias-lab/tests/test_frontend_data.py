from pathlib import Path
import unittest
import pandas as pd
from visualizations.feature_tables import feature_tables

ROOT = Path(__file__).resolve().parents[1]

class DataTests(unittest.TestCase):
    def test_runs(self):
        a = pd.read_csv(ROOT / "experiments/repeated_results.csv")
        b = pd.read_csv(ROOT / "experiments/scenario_results.csv")
        self.assertEqual(len(b), 80)
        self.assertFalse(b.duplicated(["experiment_id", "repeat_id"]).any())
        self.assertFalse(a.duplicated(["experiment_id", "repeat_id", "feature"]).any())
        self.assertEqual(set(zip(a.experiment_id,a.repeat_id)), set(zip(b.experiment_id,b.repeat_id)))
    def test_nonlinear(self):
        b = pd.read_csv(ROOT / "experiments/scenario_results.csv")
        for _, row in b[b.experiment_id.str.startswith("U")].iterrows():
            train, test = feature_tables(ROOT, row)
            self.assertEqual(len(train), 242)
            self.assertEqual(len(test), 61)
            self.assertIn(row.configuration, train.columns)

if __name__ == "__main__":
    unittest.main()
