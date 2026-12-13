# Feature Importance Bias Lab

Исследование смещения оценок важности признаков Random Forest на Cleveland.

## Онлайн-демонстрация

[Открыть интерактивный сайт с результатами исследований](https://unc-ai-feature-importance.streamlit.app/)

Графики, фильтры и результаты экспериментов доступны в браузере без локальной установки Python.

## Запуск
```bash
pip install -r requirements.txt
python -m streamlit run app.py
```
Запускайте из папки feature-importance-bias-lab.

## Проверка
```bash
python -m unittest discover -s tests -p 'test_frontend*.py'
```

[Инструкция](FRONTEND.md) · [Выводы](visualizations/FINDINGS.md)

Данные: 16 сценариев, 5 повторов, MDI, PI, MDI-OOB. Старый results.csv сохранён для воспроизводимости. Графики строятся динамически, HTML-экспорты не хранятся в Git.

[Итоговый отчёт Frontend Developer](FRONTEND_REPORT.md)
