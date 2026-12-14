"""Enrich existing results without retraining or modifying source datasets."""
from pathlib import Path
import numpy as np
import pandas as pd
from .correlation_metrics import associations, INTERVAL
from .run_experiments import nonlinear_experiment, check_augmented_data
from .random_forest import load_experiment_data, PROCESSED_DATA_DIR

def main():
    root = Path(__file__).resolve().parents[1] / 'experiments'
    table = pd.read_csv(root / 'scenario_results.csv')
    base = load_experiment_data(PROCESSED_DATA_DIR / 'experiments/E00')
    details, cache = [], {}
    for i, row in table.iterrows():
        exp, seed, name = row.experiment_id, int(row.model_seed), row.configuration
        if exp == 'E00':
            continue
        key = (exp, seed if exp.startswith('U') else None)
        if key not in cache:
            data = (nonlinear_experiment(base, int(row.requested_cardinality), seed)[1]
                    if exp.startswith('U') else load_experiment_data(PROCESSED_DATA_DIR / 'experiments' / exp))
            check_augmented_data(data, base, name)
            metrics = {}
            records = []
            for split, X, y in [('train', data[0], data[1]), ('test', data[2], data[3])]:
                for ref, values in [(c, X[c]) for c in X if c != name] + [('target', y)]:
                    a = associations(values, X[name], interval_x=ref in INTERVAL)
                    if ref == "age":
                        metrics[f"{split}_cardinality"] = X[name].nunique()
                        for field, label in (("pearson", "correlation"), ("spearman", "spearman"), ("phik", "phik")):
                            metrics[f"{split}_{label}_with_age"] = a[field]
                    records.append(dict(split=split, reference=ref, cardinality=X[name].nunique(), **a))
            cache[key] = metrics, records
        metrics, records = cache[key]
        for col, value in metrics.items():
            if col in table and pd.notna(row.get(col)) and not np.isclose(row[col], value, atol=1e-10, rtol=1e-10):
                raise ValueError(f'{exp}/{seed}: mismatch {col}: {row[col]} vs {value}')
            table.loc[i, col] = value
        details.extend(dict(experiment_id=exp, model_seed=seed, repeat_id=row.repeat_id, feature=name, **r) for r in records)
    table.to_csv(root / 'scenario_results_enriched.csv', index=False)
    pd.DataFrame(details).to_csv(root / 'correlation_results.csv', index=False)
    print(f'Checked {len(table)} scenarios; {len(details)} association rows')

if __name__ == '__main__':
    main()
