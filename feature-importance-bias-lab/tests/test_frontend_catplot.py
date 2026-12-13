import unittest
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
from visualizations.categorical import categorical_box

class CatplotTests(unittest.TestCase):
    def test_facets(self):
        data = pd.DataFrame({"cardinality": [2,10,50]*3, "importance": [0.01,0.04,0.06,0.001,0.002,0,0.001,0,0], "method": ["MDI"]*3+["PI"]*3+["MDI-OOB"]*3})
        grid = categorical_box(data, "cardinality", "importance", col="method")
        self.assertEqual(len(grid.axes.flat), 3)
        grid.figure.canvas.draw()
        plt.close(grid.figure)
