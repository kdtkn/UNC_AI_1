'use strict';
const workedSolutions = [
  [
    "df = pd.read_csv(\"cleveland.csv\", na_values=\"?\")\nrows, cols = df.shape\nprint(df.head())\nprint(rows, cols)",
    [
      [
        "Загрузка таблицы",
        "pd.read_csv читает файл, а na_values превращает знак вопроса в NaN. Импорт pandas as pd уже выполнен в окружении. df — имя переменной, в которой хранится DataFrame."
      ],
      [
        "Размеры",
        "shape — свойство, а не метод, поэтому скобки не нужны. Оно возвращает пару чисел. Python распределяет их между rows и cols."
      ],
      [
        "Вывод",
        "head() возвращает первые пять строк, print выводит результат. Последняя строка вывода — 303 14: 13 признаков и один столбец цели."
      ]
    ]
  ],
  [
    "X = df.drop(columns=\"num\")\ny = (df[\"num\"] > 0).astype(int)\nprint(y.value_counts())",
    [
      [
        "Признаки",
        "drop(columns=\"num\") создаёт таблицу без столбца ответа. Это предотвращает утечку целевой переменной. Исходная df остаётся прежней."
      ],
      [
        "Цель",
        "df[\"num\"] выбирает один столбец. Сравнение > 0 выполняется для каждой строки, а astype(int) превращает True и False в 1 и 0."
      ],
      [
        "Проверка",
        "value_counts() считает записи каждого класса. X содержит 13 столбцов, y — 303 бинарные метки."
      ]
    ]
  ],
  [
    "for col in [\"ca\", \"thal\"]:\n    value = X_train[col].mode()[0]\n    X_train[col] = X_train[col].fillna(value)\n    X_test[col] = X_test[col].fillna(value)\nprint(X_train.isna().sum())\nprint(X_test.isna().sum())",
    [
      [
        "Цикл",
        "col по очереди принимает значения ca и thal. Строки с четырьмя пробелами выполняются для каждого столбца."
      ],
      [
        "Мода",
        "mode() возвращает наиболее частые значения обучающего столбца; [0] выбирает первое. Статистика вычисляется до заполнения train."
      ],
      [
        "Импутация",
        "fillna(value) заменяет пропуски. Присваиваем результат обратно в соответствующий столбец. Для test используем ту же моду train, чтобы избежать утечки."
      ],
      [
        "Контроль",
        "isna() отмечает пропуски логическими значениями, sum() считает их по столбцам. После обработки во всех столбцах обеих выборок должны быть нули."
      ]
    ]
  ],
  [
    "age_mean = X_train[\"age\"].mean()\nage_median = X_train[\"age\"].median()\nplt.hist(X_train[\"age\"], bins=10)\nplt.xlabel(\"Возраст\")\nplt.ylabel(\"Количество наблюдений\")\nprint(age_mean, age_median)",
    [
      [
        "Выбор данных",
        "X_train[\"age\"] извлекает столбец возраста обучающей выборки. mean() вычисляет среднее, median() — центральное значение упорядоченного ряда."
      ],
      [
        "График",
        "plt.hist получает значения возраста; bins=10 делит их диапазон на десять интервалов. xlabel и ylabel подписывают оси. plt уже доступен в среде задания."
      ],
      [
        "Интерпретация",
        "Высота столбца показывает число наблюдений в интервале. Сравни среднее с медианой и оцени форму распределения."
      ]
    ]
  ],
  [
    "cards = X_train.nunique()\nrng = np.random.default_rng(42)\nnoise = np.resize(np.arange(50), len(X_train))\nrng.shuffle(noise)\nprint(cards)\nprint(np.unique(noise).size)",
    [
      [
        "Кардинальность",
        "nunique() считает уникальные непустые значения отдельно для каждого столбца. cards — Series с именами признаков."
      ],
      [
        "Создание категорий",
        "arange(50) создаёт числа от 0 до 49. resize повторяет их до длины train (242 строки), получая приблизительно сбалансированные категории."
      ],
      [
        "Перемешивание",
        "default_rng(42) фиксирует генератор. shuffle изменяет массив на месте, поэтому не присваиваем его результат переменной."
      ],
      [
        "Контроль",
        "unique возвращает уникальные значения, size — их количество. Последнее число равно 50. Это учебный шум, не точная копия архивного N03."
      ]
    ]
  ],
  [
    "age = X_train[\"age\"]\nz = (age - age.mean()) / age.std(ddof=0)\nu = z ** 2\npearson = z.corr(u)\nspearman = z.corr(u, method=\"spearman\")\nprint(pearson, spearman)\nplt.scatter(z, u)\nplt.xlabel(\"z\")\nplt.ylabel(\"z²\")",
    [
      [
        "Стандартизация",
        "Вычитаем среднее и делим на стандартное отклонение с ddof=0. Операции выполняются для каждого элемента Series."
      ],
      [
        "Нелинейность",
        "** 2 возводит каждое значение в квадрат. Получается U-образная зависимость."
      ],
      [
        "Коэффициенты",
        "corr по умолчанию вычисляет Pearson; method=\"spearman\" — корреляцию рангов. Малый коэффициент не исключает сильную нелинейную связь."
      ],
      [
        "Визуализация",
        "scatter рисует точки с координатами z и u. График покажет параболическую форму даже при небольших коэффициентах."
      ]
    ]
  ],
  [
    "model = RandomForestClassifier(\n    n_estimators=100, criterion=\"gini\",\n    max_depth=10, min_samples_leaf=2,\n    max_features=\"sqrt\", bootstrap=True,\n    random_state=42, n_jobs=1\n)\nmodel.fit(X_train, y_train)\npred = model.predict(X_test)\nproba = model.predict_proba(X_test)[:, 1]\nprint(pred[:5], proba[:5])",
    [
      [
        "Конструктор",
        "Создаём лес из 100 деревьев с параметрами E00. Глубина и минимальный размер листа ограничивают сложность; sqrt задаёт подмножество признаков, bootstrap включает выборки с возвращением. Seed фиксирует случайность, n_jobs=1 использует один поток."
      ],
      [
        "Обучение",
        "fit получает таблицу признаков train и соответствующие ответы y_train. Тестовые ответы не используются."
      ],
      [
        "Прогноз",
        "predict возвращает метки классов; predict_proba — вероятности. [:, 1] выбирает второй столбец для класса 1."
      ],
      [
        "Вывод",
        "[:5] показывает первые пять прогнозов. Всего должно быть 61 значение в каждом массиве; точные вероятности могут зависеть от версии библиотеки."
      ]
    ]
  ],
  [
    "accuracy = accuracy_score(y_test, pred)\nprecision = precision_score(y_test, pred)\nrecall = recall_score(y_test, pred)\nf1 = f1_score(y_test, pred)\nauc = roc_auc_score(y_test, proba)\nap = average_precision_score(y_test, proba)\ncm = confusion_matrix(y_test, pred)\nprint(accuracy, precision, recall, f1, auc, ap)\nprint(cm)",
    [
      [
        "Метрики по меткам",
        "Первый аргумент — правильные ответы y_test, второй — предсказанные классы pred. Accuracy считает долю верных, Precision — долю верных среди положительных прогнозов, Recall — долю найденных положительных, F1 объединяет Precision и Recall."
      ],
      [
        "Метрики по вероятностям",
        "ROC-AUC и Average Precision принимают proba, чтобы оценивать ранжирование по вероятностям, а не только один порог классификации."
      ],
      [
        "Матрица ошибок",
        "confusion_matrix для классов 0 и 1 возвращает [[TN, FP], [FN, TP]]. Сумма четырёх ячеек равна 61."
      ],
      [
        "Интерпретация",
        "Сравни метрики между собой, но не ожидай обязательного точного совпадения с архивом при другой версии sklearn."
      ]
    ]
  ],
  [
    "mdi = pd.Series(model.feature_importances_, index=X_train.columns)\nres = permutation_importance(\n    model, X_test, y_test, scoring=\"roc_auc\",\n    n_repeats=5, random_state=42, n_jobs=1\n)\npi = pd.Series(res.importances_mean, index=X_train.columns)\nprint(mdi.nlargest(5))\nprint(pi.nlargest(5))",
    [
      [
        "MDI",
        "feature_importances_ возвращает массив оценок обученного леса. Series с index=X_train.columns присваивает каждой оценке имя признака."
      ],
      [
        "PI",
        "permutation_importance перемешивает признаки по одному и измеряет изменение ROC-AUC на test. Пять повторов — ускоренный учебный вариант, в архиве их 30."
      ],
      [
        "Среднее",
        "importances_mean содержит среднюю потерю метрики по повторам. Превращаем массив в Series с теми же именами."
      ],
      [
        "Рейтинг",
        "nlargest(5) выбирает пять крупнейших оценок. Сравни порядок признаков, а не абсолютные числа разных методов."
      ]
    ]
  ],
  [
    "rank0 = base[\"mdi\"].rank(ascending=False, method=\"average\")\nrank1 = exp[\"mdi\"].rank(ascending=False, method=\"average\")\nshift = rank1 - rank0\nmars = shift.abs().mean()\nspearman = rank0.corr(rank1)\nprint(mars, spearman)",
    [
      [
        "Сопоставление",
        "Окружение уже выбирает E00 и E09 на seed 42 и оставляет одинаковые 13 исходных признаков в одинаковом порядке."
      ],
      [
        "Ранги",
        "ascending=False присваивает наибольшей важности ранг 1. method=\"average\" усредняет позиции при равных оценках."
      ],
      [
        "Сдвиг",
        "Вычитаем базовый ранг из экспериментального. Положительное число означает ухудшение позиции. abs устраняет знак, mean усредняет сдвиги — это MARS."
      ],
      [
        "Спирмен",
        "Pearson между уже рассчитанными средними рангами равен корреляции Спирмена исходных оценок. Чем ближе к 1, тем сильнее согласованность."
      ]
    ]
  ],
  [
    "noise_model = new_model()\nnoise_model.fit(a, y_train)\nnoise_mdi = noise_model.feature_importances_[-1]\nbase_auc = roc_auc_score(y_test, model.predict_proba(X_test)[:, 1])\nnoise_auc = roc_auc_score(y_test, noise_model.predict_proba(b)[:, 1])\ndelta_auc = noise_auc - base_auc\nprint(noise_mdi, delta_auc)",
    [
      [
        "Окружение",
        "a и b — копии train и test, в которые уже добавлен случайный столбец noise. model — обученный базовый лес. new_model создаёт новый лес с теми же настройками."
      ],
      [
        "Обучение",
        "fit(a,y_train) обучает второй лес на расширенной таблице. Число строк не меняется, добавляется один столбец."
      ],
      [
        "Важность",
        "[-1] выбирает последнюю оценку MDI, соответствующую добавленному признаку."
      ],
      [
        "Сравнение",
        "Вычисляем ROC-AUC каждой модели на её тестовой таблице, затем вычитаем базовое значение. Положительная разность не доказывает полезность независимого шума."
      ]
    ]
  ],
  [
    "subset = results[results[\"experiment_id\"].isin([f\"E{i:02d}\" for i in range(1,10)])]\nheat = subset.pivot_table(\n    index=\"requested_cardinality\",\n    columns=\"requested_correlation\",\n    values=\"mdi_mean_absolute_rank_shift\",\n    aggfunc=\"mean\"\n)\ncols = [m + \"_mean_absolute_rank_shift\" for m in [\"mdi\", \"pi\", \"mdi_oob\"]]\nsummary = results.groupby(\"experiment_id\")[cols].mean()\nprint(heat)\nprint(summary)\n# Вывод: сравни средние MARS при одинаковых k и r.\n# Меньший MARS означает меньший сдвиг рангов, а не доказательство точности метода.",
    [
      [
        "Фильтрация",
        "range(1,10) даёт числа 1–9, формат E{i:02d} превращает их в E01–E09. isin возвращает логическую маску; по ней выбираем только линейные сценарии."
      ],
      [
        "Сводная таблица",
        "pivot_table группирует строки по заданным k и r, берёт MDI MARS и усредняет пять повторов. Получаем таблицу 3×3."
      ],
      [
        "Группировка",
        "cols содержит названия трёх столбцов MARS. groupby объединяет записи по конфигурации, [cols] выбирает метрики, mean вычисляет средние."
      ],
      [
        "Вывод",
        "Укажи конкретные числа из вывода и сравни методы при одинаковых условиях. Фиксированное разбиение ограничивает обобщение. Автоматическая проверка оценивает таблицы, а не качество текстового вывода."
      ]
    ]
  ]
];
