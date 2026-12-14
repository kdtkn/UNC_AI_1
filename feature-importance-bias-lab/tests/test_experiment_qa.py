"""Raw Cleveland split and imputation checks."""
import unittest

import numpy as np
import pandas as pd

from src.prepare_heart_disease import TARGET, apply_imputer, fit_train_imputer, load_raw_data
from src.random_forest import load_experiment_data
from src.run_experiments import PROJECT_DIR


class ClevelandDataTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.base = load_experiment_data(PROJECT_DIR / "data/processed/experiments/E00")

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
