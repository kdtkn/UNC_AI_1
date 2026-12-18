# Feature Importance Bias Lab

[Проверка 80 обучений, метрик и зависимостей](QA_REPORT.md)

[Научный отчёт и сравнение смещений](RESEARCH.md) · [Ноутбук с расчётами](notebooks/results_analysis.ipynb)

Исследование влияния кардинальности, линейных и нелинейных зависимостей на оценки важности признаков Random Forest.

- [Карта рангов, гипотезы и выводы](RESEARCH.md)
- [Проверка устойчивости на пяти разбиениях](research/sensitivity/README.md)
- [История работы и вклад команды](../BACKLOG.md)
## Онлайн-демонстрация

[Открыть интерактивное приложение](https://unc-ai-feature-importance.streamlit.app/)

Графики, фильтры и результаты экспериментов доступны в браузере без локальной установки Python.

## Датасет

UCI Heart Disease Dataset — processed Cleveland.

- 303 наблюдения;
- 13 исходных признаков;
- num: 0 — отсутствие заболевания, 1–4 — наличие;
- пропуски ca — 4, thal — 2;
- Train/Test — 80/20 (242/61);
- стратификация, random_state=42;
- импутация по статистикам Train.

## Экспериментальный дизайн

- E00 — исходные признаки (baseline).
- E01–E09 — комбинации кардинальности 2, 10, 50 и корреляции с age 0.1, 0.5, 0.8.
- N01–N03 — независимые шумовые признаки.
- U01–U03 — нелинейные U-образные зависимости.

Всего 16 сценариев и 5 повторов на seed 42, 43, 44, 45, 46.

Все повторы основной серии используют фиксированное стратифицированное
разбиение данных. Для дополнительной проверки на каждом из пяти
стратифицированных разбиений обучено 13 моделей. Всего 65 дополнительных
обучений, с отдельными выгрузками и групповым PI.

## Методы исследования

- Mean Decrease in Impurity (MDI).
- Permutation Importance (PI).
- MDI-OOB.
- Pearson, Spearman и Phi_K.
- MARS, Rank Shift и Importance Shift.

## Визуализация

- Интерактивные графики Plotly.
- Boxplot и Seaborn catplot.
- Тепловые карты устойчивости ранжирования.
- Матрицы Pearson, Spearman и Phi_K.
- Визуализация нелинейных сценариев.
- Фильтры, светлая и тёмная темы.

Графики строятся динамически на основе результатов экспериментов.

## Структура

- data/raw/ — исходный датасет.
- data/processed/splits/ — разделение Train/Test.
- data/processed/experiments/ — экспериментальные наборы данных.
- data/processed/*summary.csv — сводки экспериментов.
- src/ — подготовка данных, обучение моделей и исследовательские метрики.
- experiments/ — результаты экспериментов.
- visualizations/ — визуализации и аналитические выводы.
- notebooks/ — исследовательские блокноты.
- tests/ — автоматические тесты.
- app.py — интерфейс Streamlit.
- data_contract.py — контракт данных интерфейса.

## Результаты экспериментов

- experiments/repeated_results.csv — 1115 строк данных.
- experiments/scenario_results.csv — 80 строк данных.
- experiments/results.csv — архив исходного прогона.

## Установка

Все команды выполняются из каталога feature-importance-bias-lab.

    python -m venv .venv

Активация окружения в Linux или macOS:

    source .venv/bin/activate

Активация в Windows PowerShell:

    .venv\Scripts\Activate.ps1

Установка зависимостей:

    python -m pip install -r requirements.txt

## Подготовка данных

    python src/prepare_heart_disease.py

## Запуск приложения

    python -m streamlit run app.py

## Тестирование

Все автоматические тесты:

    python -m unittest discover -s tests -v

Отдельная проверка Frontend:

    python -m unittest discover -s tests -p 'test_frontend*.py' -v

## Документация

- [Описание экспериментов](experiments/README.md)
- [Инструкция Frontend](FRONTEND.md)
- [Итоговый отчёт Frontend Developer](FRONTEND_REPORT.md)
- [Критерии приёмки](ACCEPTANCE.md)
- [Описание визуализаций](visualizations/README.md)
- [Аналитические выводы](visualizations/FINDINGS.md)

## Ограничения

Исследование проводится на одном датасете и фиксированном разбиении Train/Test.

Оценки важности не доказывают причинно-следственную связь.

Результаты не являются медицинскими рекомендациями или диагностикой.
