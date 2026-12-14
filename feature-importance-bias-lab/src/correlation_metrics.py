"""Partition-local association diagnostics; never used to fit a model."""
import numpy as np
import pandas as pd

INTERVAL = {'age', 'trestbps', 'chol', 'thalach', 'oldpeak'}

def associations(x, y, *, interval_x=False, interval_y=False, linear=True, with_phik=True):
    """Only explicitly continuous variables are binned, regardless of cardinality."""
    pair = pd.DataFrame({'x': x, 'y': y}).dropna()
    result = dict(pearson=np.nan, spearman=np.nan, phik=np.nan, n=len(pair))
    if len(pair) < 2 or pair.nunique().min() < 2:
        return result
    if linear:
        result.update(pearson=pair.x.corr(pair.y), spearman=pair.x.corr(pair.y, method='spearman'))
    if with_phik:
        import phik
        intervals = (['x'] if interval_x else []) + (['y'] if interval_y else [])
        result['phik'] = pair.phik_matrix(interval_cols=intervals, bins=10, noise_correction=True, njobs=1).loc['x', 'y']
    return result

def age_diagnostics(data, feature, *, with_phik=True):
    result = {}
    for split, X in [('train', data[0]), ('test', data[2])]:
        a = associations(X.age, X[feature], interval_x=True, with_phik=with_phik)
        result.update({f'{split}_cardinality': X[feature].nunique(),
                       f'{split}_correlation_with_age': a['pearson'],
                       f'{split}_spearman_with_age': a['spearman'],
                       f'{split}_phik_with_age': a['phik']})
    return result
