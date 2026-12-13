# Feature importance bias lab — frontend

Запуск из этой папки:

```bash
pip install -r requirements.txt
streamlit run app.py
```

Источник: ветка ml-engineer-assistant, experiments/repeated_results.csv и scenario_results.csv. Фильтры сценариев, повторов и методов применяются к графикам результатов. Матрицы связей используют сохранённые X_train/X_test и не зависят от фильтра повторов. U01–U03 представлены в результатах, но исходные таблицы для них отсутствуют; Phi_K для U не рассчитан. Старые HTML доступны в резервной ветке. MDI, PI и MDI-OOB имеют разные шкалы. Графики формируются при запуске приложения.
