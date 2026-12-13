# Feature importance bias lab — frontend

Запуск из этой папки:

```bash
pip install -r requirements.txt
streamlit run app.py
```

Источник: ветка ml-engineer-assistant, experiments/repeated_results.csv и scenario_results.csv. Фильтры сценариев, повторов и методов применяются к графикам результатов. Матрицы используют сохранённые X_train/X_test; U01–U03 воспроизводятся из E00 по алгоритму ML Engineer с выбранным seed и проверкой Pearson/Spearman. Старые HTML доступны в резервной ветке. MDI, PI и MDI-OOB имеют разные шкалы. Графики формируются при запуске приложения.

Проверка: `python -m unittest discover -s tests -p 'test_frontend_data.py'`.
Выводы: `visualizations/FINDINGS.md`.

В боковой панели выберите Plotly или Seaborn catplot. Catplot строит boxplot по тем же фильтрам; для U01–U03 предусмотрены отдельные панели методов с независимыми шкалами. Scatter и тепловые карты остаются Plotly.
