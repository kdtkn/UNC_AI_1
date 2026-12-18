'use strict';
const LOAD = `import pandas as pd
import numpy as np
df = pd.read_csv("cleveland.csv", na_values="?")
`;
const SPLIT = LOAD + `from sklearn.model_selection import train_test_split
X = df.drop(columns="num")
y = (df["num"] > 0).astype(int)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=42)
X_train = X_train.copy()
X_test = X_test.copy()
`;
const PREP = SPLIT + `continuous = ["age", "trestbps", "chol", "thalach", "oldpeak"]
for col in X_train:
    v = X_train[col].median() if col in continuous else X_train[col].mode()[0]
    X_train[col] = X_train[col].fillna(v)
    X_test[col] = X_test[col].fillna(v)
`;
const MODEL = PREP + `from sklearn.ensemble import RandomForestClassifier
def new_model():
    return RandomForestClassifier(n_estimators=100, criterion="gini",
        max_depth=10, min_samples_leaf=2, max_features="sqrt",
        bootstrap=True, random_state=42, n_jobs=1)
model = new_model().fit(X_train, y_train)
`;
const RESULTS = LOAD + 'results = pd.read_csv("scenario_results.csv")\nfeatures = pd.read_csv("repeated_results.csv")\n';
const lessons = [
{title:"Загрузка данных",theory:[
["Что такое набор данных","Таблица состоит из наблюдений (строк) и переменных (столбцов). В машинном обучении входные переменные называют признаками, а переменную, которую требуется предсказать, — целевой. Анализ начинается с проверки источника, размеров, типов и полноты данных. Нельзя считать, что CSV уже готов к обучению."],
["Наш исследовательский кейс","В Cleveland 303 наблюдения и 14 столбцов, включая num. В исследовании мы оцениваем важность признаков с помощью модели случайного леса (Random Forest). Диагнозы в рамках исследования мы не ставим. Pandas читает CSV как DataFrame; shape возвращает пару (число строк, число столбцов), head показывает первые записи, dtypes — типы."],
["Первый шаг в Python","Импортируй pandas, прочитай файл. Параметр na_values указывает, что знак вопроса — пропуск, а не отдельная категория. Затем проверь размеры и первые строки. В редакторе можно менять код и запускать его повторно."]],
example:'import pandas as pd\ntable = pd.read_csv("cleveland.csv", na_values="?")\nprint(table.head(3))\nprint(table.shape)',
task:"Загрузи Cleveland в переменную df, используя na_values=\"?\". Создай rows и cols с числом строк и столбцов, выведи первые пять наблюдений.",
setup:"import pandas as pd\n",starter:'df = ...\nrows, cols = ...\nprint(df.head())\nprint(rows, cols)',check:'assert df.equals(pd.read_csv("cleveland.csv", na_values="?")), "Проверь загрузку CSV и обработку знаков вопроса"\nassert (rows, cols) == (303,14), "Проверь shape"',hint:"Используй pd.read_csv и df.shape."},
{title:"Признаки и целевая переменная",theory:[
["Задача классификации","Классификация предсказывает дискретную метку. В нашем проекте num=0 означает отсутствие заболевания по исходной разметке, а значения 1–4 объединяются в класс 1. Такое преобразование меняет постановку задачи: вместо нескольких уровней мы различаем два класса."],
["Что входит в X","Признаки — age, sex, cp, trestbps, chol, fbs, restecg, thalach, exang, oldpeak, slope, ca, thal. Некоторые числовые столбцы кодируют категории, например cp — тип боли. Числовой код не означает, что расстояние между категориями имеет физический смысл."],
["Утечка целевой переменной","Если оставить num в X, модель получит ответ в момент обучения и оценки. Результат станет бессмысленно высоким. Проверяй состав столбцов и распределение классов с value_counts."]],
example:'X = df.drop(columns="num")\ny = (df["num"] > 0).astype(int)\nprint(y.value_counts())',
task:"Выдели X из 13 исходных признаков и бинарную y. Выведи распределение классов.",
setup:LOAD,starter:'X = ...\ny = ...\nprint(y.value_counts())',check:'assert X.equals(df.drop(columns="num")), "Исключи num из X"\nassert np.array_equal(y, (df["num"] > 0).astype(int)), "Цель должна быть бинарной"',hint:"Сравнение df['num'] > 0 даёт bool; astype(int) превращает его в 0 и 1."},
{title:"Разбиение и обработка пропусков",theory:[
["Train и test","Train служит для подбора параметров модели, test — для оценки на невидимых данных. В исследовании используется фиксированное стратифицированное разбиение 80/20 с random_state=42. Стратификация приблизительно сохраняет доли классов. Получаем 242 и 61 запись."],
["Импутация","Медиана устойчива к отдельным большим значениям; мода — наиболее частое значение категории. В Cleveland есть пропуски ca и thal. Проект использует медианы для непрерывных и моды для категориальных столбцов. Пропуски не следует автоматически заменять нулями: ноль может быть допустимым значением."],
["Предотвращение утечки","Сначала раздели данные, затем вычисли статистики исключительно на train и примени их к обеим выборкам. Если вычислить моду отдельно на test или на всей таблице, тестовая информация участвует в подготовке. В задании разбиение дано в окружении; реализуй импутацию самостоятельно."]],
example:'value = X_train["thal"].mode()[0]\nX_train["thal"] = X_train["thal"].fillna(value)\nX_test["thal"] = X_test["thal"].fillna(value)',
task:"Заполни пропуски ca и thal модами обучающей выборки. Выведи число оставшихся пропусков в train и test.",
setup:SPLIT,starter:'for col in ["ca", "thal"]:\n    value = ...\n    X_train[col] = ...\n    X_test[col] = ...\nprint(X_train.isna().sum())\nprint(X_test.isna().sum())',check:'assert not X_train.isna().any().any() and not X_test.isna().any().any(), "Остались пропуски"\nfor c in ["ca","thal"]:\n    orig = X.loc[X_train.index,c]\n    v = orig.mode()[0]\n    assert np.array_equal(X_train[c],orig.fillna(v)), "Неверная импутация train"\n    assert np.array_equal(X_test[c],X.loc[X_test.index,c].fillna(v)), "Используй статистику train для test"',hint:"В цикле используй X_train[col].mode()[0] и fillna(value)."},
{title:"Разведочный анализ данных",theory:[
["Зачем нужен EDA","Разведочный анализ помогает понять диапазоны, распределения, пропуски и аномалии до обучения. describe даёт число непустых значений, среднее, стандартное отклонение и квартили. Для категорий полезнее value_counts."],
["Распределения","Гистограмма группирует числовые значения по интервалам; по ней можно заметить асимметрию, несколько пиков и необычные значения. Число интервалов влияет на вид графика. Для категорий удобна столбчатая диаграмма."],
["Практика исследования","Возраст age используется для генерации связанных синтетических признаков, поэтому важно понимать его распределение. На этапе разработки анализируй train, чтобы не подбирать решения по test."]],
example:'print(X_train["age"].describe())\nplt.hist(X_train["age"], bins=10)\nplt.xlabel("Возраст")\nplt.ylabel("Количество")',
task:"Вычисли средний возраст train в age_mean, медиану в age_median и построй гистограмму age из десяти интервалов.",
setup:PREP,starter:'age_mean = ...\nage_median = ...\n# Построй гистограмму здесь\nprint(age_mean, age_median)',check:'assert np.isclose(age_mean,X_train["age"].mean()) and np.isclose(age_median,X_train["age"].median()), "Проверь статистики"\nassert any(len(ax.patches)>=10 for n in plt.get_fignums() for ax in plt.figure(n).axes), "Построй гистограмму с 10 интервалами"',hint:"mean(), median(), plt.hist(..., bins=10)."},
{title:"Кардинальность",theory:[
["Уникальные значения","Кардинальность — число различных значений признака. У двоичной переменной она равна 2. У непрерывного признака она может быть почти равна числу наблюдений. Метод nunique считает уникальные непустые значения."],
["Почему это важно для дерева","Дерево перебирает возможные пороги числовых признаков и выбирает разбиение, уменьшающее нечистоту. Чем больше различных значений, тем больше потенциальных порогов. Это даёт высококардинальным признакам больше возможностей случайно улучшить разбиение на train."],
["Контрольные сценарии","Проект сравнивает k=2, 10, 50. Для шумового признака можно взять сбалансированный набор категорий и перемешать его генератором случайных чисел. В этом учебном упражнении создаётся собственный шум, а не точная копия архивного N03."]],
example:'print(X_train.nunique())\nrng = np.random.default_rng(42)\nnoise = np.resize(np.arange(10), len(X_train))\nrng.shuffle(noise)',
task:"Создай cards — кардинальности всех признаков train. Создай noise с 50 категориями и длиной train; перемешай значения генератором с seed 42.",
setup:PREP,starter:'cards = ...\nrng = np.random.default_rng(42)\nnoise = ...\n# Перемешай noise\nprint(cards)\nprint(np.unique(noise).size)',check:'assert cards.equals(X_train.nunique()), "Используй nunique"\nr = np.resize(np.arange(50),len(X_train)); np.random.default_rng(42).shuffle(r)\nassert np.array_equal(noise,r), "Нужен сбалансированный и перемешанный шум с seed 42"',hint:"np.resize(np.arange(50), len(X_train)); rng.shuffle(noise)."},
{title:"Корреляция",theory:[
["Линейная связь","Коэффициент Пирсона — ковариация двух переменных, делённая на произведение их стандартных отклонений. Он принимает значения от −1 до 1, если обе переменные имеют ненулевую дисперсию. Знак показывает направление линейной связи, модуль — её выраженность."],
["Монотонность и нелинейность","Спирмен — корреляция рангов, чувствительная к монотонной связи. U-образная зависимость может быть сильной, но иметь небольшой коэффициент Пирсона или Спирмена. Корреляция сама по себе не доказывает причинность."],
["Синтетический признак","В проекте возраст стандартизируется по train, смешивается с независимым шумом, затем дискретизируется по границам, вычисленным на train. Параметр смеси подбирается для приближения к заданному r. В упражнении исследуем упрощённый непрерывный пример до дискретизации."]],
example:'age = X_train["age"]\nz = (age-age.mean())/age.std(ddof=0)\nrng = np.random.default_rng(42)\ns = 0.5*z + np.sqrt(1-0.5**2)*rng.normal(size=len(z))\nprint(z.corr(s))\nplt.scatter(z,s,s=12)',
task:"Стандартизируй age в z с ddof=0. Создай u=z**2. Рассчитай pearson и spearman между z и u, построй диаграмму рассеяния.",
setup:PREP,starter:'age = X_train["age"]\nz = ...\nu = ...\npearson = ...\nspearman = ...\nprint(pearson, spearman)\n# Построй scatter',check:'expected = (age-age.mean())/age.std(ddof=0)\nassert np.allclose(z,expected) and np.allclose(u,expected**2), "Проверь стандартизацию и квадрат"\nassert np.isclose(pearson,expected.corr(expected**2)) and np.isclose(spearman,expected.corr(expected**2,method="spearman")), "Проверь коэффициенты"\nassert any(ax.collections for n in plt.get_fignums() for ax in plt.figure(n).axes), "Построй scatter"',hint:"z.corr(u), z.corr(u, method='spearman'), plt.scatter(z,u)."},
{title:"Обучение Random Forest",theory:[
["Дерево решений","В каждом узле дерево выбирает признак и порог. Нечистота Джини G=1−Σp², где p — доля каждого класса. Чем однороднее классы в дочерних узлах, тем сильнее уменьшается нечистота. Глубокое дерево способно переобучиться."],
["Случайный лес","Random Forest обучает множество деревьев на bootstrap-выборках и ограничивает набор рассматриваемых признаков при поиске разбиения. Агрегация прогнозов снижает зависимость от отдельного дерева. max_depth и min_samples_leaf контролируют сложность."],
["Базовая модель E00","В проекте 100 деревьев, criterion=gini, max_depth=10, min_samples_leaf=2, max_features=sqrt, bootstrap=True. random_state=42 фиксирует случайность. fit обучает модель; predict возвращает классы, predict_proba — оценки вероятностей."]],
example:'from sklearn.ensemble import RandomForestClassifier\nmodel = RandomForestClassifier(n_estimators=100, criterion="gini",\n    max_depth=10, min_samples_leaf=2, max_features="sqrt",\n    bootstrap=True, random_state=42, n_jobs=1)\nmodel.fit(X_train, y_train)',
task:"Создай и обучи RandomForestClassifier с параметрами E00. Сохрани прогнозы test в pred и вероятности класса 1 в proba.",
setup:PREP+'from sklearn.ensemble import RandomForestClassifier\n',starter:'model = RandomForestClassifier(...) # замени параметры\n# Обучи модель\npred = ...\nproba = ...\nprint(pred[:5], proba[:5])',check:'assert isinstance(model,RandomForestClassifier), "Нужен Random Forest"\np = model.get_params()\nassert all(p[k]==v for k,v in dict(n_estimators=100,criterion="gini",max_depth=10,min_samples_leaf=2,max_features="sqrt",bootstrap=True,random_state=42).items()), "Проверь настройки E00"\nassert np.array_equal(pred,model.predict(X_test)) and np.allclose(proba,model.predict_proba(X_test)[:,1]), "Проверь прогнозы"',hint:"fit(X_train,y_train), predict(X_test), predict_proba(X_test)[:,1]."},
{title:"Метрики качества",theory:[
["Матрица ошибок","TP — правильно предсказанный положительный класс, TN — правильно предсказанный отрицательный, FP — ложный положительный, FN — ложный отрицательный. Accuracy=(TP+TN)/N, Precision=TP/(TP+FP), Recall=TP/(TP+FN), F1=2·Precision·Recall/(Precision+Recall)."],
["Метрики по вероятностям","ROC-AUC характеризует способность ранжировать положительные примеры выше отрицательных; 0.5 соответствует случайному ранжированию в среднем. Average Precision обобщает precision-recall по порогам. Для этих метрик подавай вероятности, а не жёсткие метки."],
["Как интерпретировать качество","Одна высокая метрика не гарантирует устойчивости важности признаков. Сравнение моделей должно проходить на одинаковой выборке. Не подбирай параметры по тесту: для этого используют валидацию на train."]],
example:'from sklearn.metrics import confusion_matrix, roc_auc_score\npred = model.predict(X_test)\nproba = model.predict_proba(X_test)[:,1]\nprint(confusion_matrix(y_test,pred))\nprint(roc_auc_score(y_test,proba))',
task:"Вычисли accuracy, precision, recall, f1, auc, ap и cm для базовой модели. Выведи результаты.",
setup:MODEL+'from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score, average_precision_score, confusion_matrix\npred=model.predict(X_test)\nproba=model.predict_proba(X_test)[:,1]\n',starter:'accuracy = ...\nprecision = ...\nrecall = ...\nf1 = ...\nauc = ...\nap = ...\ncm = ...\nprint(accuracy, precision, recall, f1, auc, ap)\nprint(cm)',check:'expected=[accuracy_score(y_test,pred),precision_score(y_test,pred),recall_score(y_test,pred),f1_score(y_test,pred),roc_auc_score(y_test,proba),average_precision_score(y_test,proba)]\nassert np.allclose([accuracy,precision,recall,f1,auc,ap],expected), "Проверь метрики и тип прогнозов"\nassert np.array_equal(cm,confusion_matrix(y_test,pred)), "Проверь матрицу ошибок"',hint:"Для ROC-AUC и AP используй proba, для остальных — pred."},
{title:"Важность признаков: MDI и PI",theory:[
["MDI","Mean Decrease in Impurity суммирует взвешенные уменьшения нечистоты по разбиениям, сделанным на признаке, и усредняет их по деревьям. В scikit-learn feature_importances_ возвращает нормированные неотрицательные оценки. MDI может предпочитать признаки с большим числом вариантов разбиения."],
["Permutation Importance","Сначала вычисляется базовая метрика, затем значения одного признака перемешиваются на оценочной выборке и метрика измеряется снова. Разность отражает потерю качества. Проект использует ROC-AUC и 30 перестановок. Если два признака взаимозаменяемы, перемешивание одного может почти не ухудшить прогноз."],
["Сравнение","Важность показывает, как модель использует столбец. Ранг показывает его место среди других. Сравнивай места, поскольку у двух оценок разные единицы."]],
example:'from sklearn.inspection import permutation_importance\nmdi = pd.Series(model.feature_importances_, index=X_train.columns)\nres = permutation_importance(model, X_test, y_test,\n    scoring="roc_auc", n_repeats=5, random_state=42, n_jobs=1)\nprint(mdi.sort_values(ascending=False))',
task:"Создай Series mdi и pi с именами признаков. Для PI используй 5 перестановок (учебный ускоренный вариант). Выведи топ-5 каждого метода.",
setup:MODEL+'from sklearn.inspection import permutation_importance\n',starter:'mdi = ...\nres = ...\npi = ...\nprint(mdi.nlargest(5))\nprint(pi.nlargest(5))',check:'assert isinstance(mdi,pd.Series) and mdi.index.equals(X_train.columns) and np.allclose(mdi,model.feature_importances_), "Проверь MDI"\nexpected=permutation_importance(model,X_test,y_test,scoring="roc_auc",n_repeats=5,random_state=42,n_jobs=1).importances_mean\nassert isinstance(pi,pd.Series) and pi.index.equals(X_train.columns) and np.allclose(pi,expected), "Проверь PI: ROC-AUC, 5 повторов, seed 42"',hint:"pd.Series(..., index=X_train.columns); res.importances_mean."},
{title:"Сдвиги рангов и устойчивость",theory:[
["Ранги","Ранг 1 получает признак с максимальной важностью. Для сравнения с E00 ранжируем только 13 исходных признаков: иначе добавленный столбец механически изменит позиции. При равных оценках проект использует средний ранг."],
["MARS и Спирмен","Rank Shift = rank_scenario − rank_baseline; положительное значение — ухудшение позиции. MARS — среднее абсолютных сдвигов. Ноль означает совпадение рангов, но не обязательно равенство самих оценок важности. Спирмен измеряет сходство ранжирований."],
["Работа с архивом","Файл repeated_results.csv содержит строки по признакам, seed и конфигурациям. Для парного сравнения выбирай одинаковый seed. В следующем упражнении рассчитай MARS самостоятельно по сохранённым MDI-оценкам и сравни с архивной сводкой."]],
example:'base = features.query("experiment_id == \'E00\' and model_seed == 42").set_index("feature")\nprint(base["mdi"].rank(ascending=False,method="average"))',
task:"Для E09 и E00 на seed 42 рассчитай ранги MDI только по исходным признакам, shift, mars и spearman.",
setup:RESULTS+'base=features.query("experiment_id == \'E00\' and model_seed == 42").set_index("feature")\nexp=features.query("experiment_id == \'E09\' and model_seed == 42").set_index("feature").loc[base.index]\n',starter:'rank0 = ...\nrank1 = ...\nshift = ...\nmars = ...\nspearman = ...\nprint(mars, spearman)',check:'r0=base["mdi"].rank(ascending=False,method="average"); r1=exp["mdi"].rank(ascending=False,method="average")\nassert np.allclose(rank0,r0) and np.allclose(rank1,r1), "Проверь ранги"\nassert np.allclose(shift,r1-r0) and np.isclose(mars,(r1-r0).abs().mean()) and np.isclose(spearman,r0.corr(r1)), "Проверь сдвиги и метрики"',hint:"rank(ascending=False, method='average'), abs().mean(), corr()."},
{title:"Шумовой эксперимент",theory:[
["Контрольная гипотеза","Независимый шум не несёт систематической информации о целевой переменной. Однако на конечной выборке случайные совпадения возможны. Если модель использует шум, это может изменить ранги других признаков и качество."],
["Честное сравнение","Сохраняй разбиение, алгоритм и его параметры. Меняй только исследуемый признак. В учебной версии создадим собственный шум с 50 категориями на train и test; она отличается от сохранённой конфигурации N03 способом генерации."],
["Интерпретация","Даже если ROC-AUC немного увеличится, нельзя утверждать, что случайный признак причинно полезен. Смотри на оценки MDI, изменение рангов и вариативность повторных запусков."]],
example:'rng = np.random.default_rng(42)\na = X_train.copy()\nb = X_test.copy()\na["noise"] = rng.integers(0,50,len(a))\nb["noise"] = rng.integers(0,50,len(b))',
task:"Добавь noise в копии train/test, обучи второй лес noise_model с теми же параметрами через new_model(). Вычисли delta_auc и noise_mdi.",
setup:MODEL+'from sklearn.metrics import roc_auc_score\nrng=np.random.default_rng(42)\na=X_train.copy(); b=X_test.copy()\na["noise"]=rng.integers(0,50,len(a)); b["noise"]=rng.integers(0,50,len(b))\n',starter:'noise_model = ...\n# Обучи на a и y_train\nnoise_mdi = ...\ndelta_auc = ...\nprint(noise_mdi, delta_auc)',check:'assert list(noise_model.feature_names_in_)==list(a.columns), "Обучи модель с дополнительным признаком"\nassert np.isclose(noise_mdi,noise_model.feature_importances_[-1]), "Проверь важность шума"\nassert np.isclose(delta_auc,roc_auc_score(y_test,noise_model.predict_proba(b)[:,1])-roc_auc_score(y_test,model.predict_proba(X_test)[:,1])), "Проверь разность AUC"',hint:"noise_model.fit(a,y_train); сравни AUC второй модели на b и базовой на X_test."},
{title:"Итоговый анализ экспериментов",theory:[
["Повторы","В архиве 16 конфигураций и пять seed, всего 80 запусков. Разбиение данных фиксировано, seed меняет случайность леса и некоторых процедур. Повторы не оценивают все возможные разбиения и не являются независимыми выборками пациентов."],
["Агрегация","groupby объединяет строки по конфигурации, mean показывает среднее, std — выборочное стандартное отклонение. MARS удобно сравнить между методами и сценариями; тепловая карта показывает средний сдвиг по сочетаниям заданных k и r."],
["Научный вывод","Вывод должен отвечать на вопрос исследования, указывать условия, численные результаты и ограничения. Не объявляй один метод универсально лучшим только из-за меньшего MARS: устойчивость рангов и достоверность важности — разные свойства."]],
example:'print(results.groupby("experiment_id")["ROC-AUC"].agg(["mean","std"]))',
task:"Для E01–E09 построй heat — pivot-таблицу среднего MARS для MDI по k и r. Создай summary со средним MARS каждого метода по всем конфигурациям. Выведи таблицы и сформулируй собственный вывод в комментарии.",
setup:RESULTS,starter:'subset = results[results["experiment_id"].isin([f"E{i:02d}" for i in range(1,10)])]\nheat = ...\nsummary = ...\nprint(heat)\nprint(summary)\n# Мой вывод:',check:'h=subset.pivot_table(index="requested_cardinality",columns="requested_correlation",values="mdi_mean_absolute_rank_shift",aggfunc="mean")\ncols=[m+"_mean_absolute_rank_shift" for m in ["mdi","pi"]]\ns=results.groupby("experiment_id")[cols].mean()\nassert heat.shape==(3,3) and np.allclose(heat,h), "Проверь pivot-таблицу"\nassert summary.shape==s.shape and np.allclose(summary.loc[s.index,cols],s), "Проверь группировку и методы"',hint:"pivot_table(index=..., columns=..., values=..., aggfunc='mean'); groupby('experiment_id')[cols].mean()."}
];

const beginnerTheory = [
  [
    [
      "С чего начинается анализ данных",
      "Представь таблицу с тремя студентами: имя, возраст и балл. Каждая строка описывает одного студента, каждый столбец — одну характеристику. Анализ данных помогает отвечать на вопросы по такой таблице: например, какой средний балл и есть ли связь между возрастом и баллом. Машинное обучение отличается тем, что алгоритм на примерах учится предсказывать неизвестный ответ."
    ],
    [
      "Минимум Python: переменные и функции",
      "Переменная — имя, связанное со значением. Запись x = 5 сохраняет число 5 под именем x; знак = здесь означает присваивание, а не математическое равенство. Строки пишутся в кавычках, числа — без них. Функция выполняет действие: print(x) выводит значение. Комментарий после # не выполняется.",
      "x = 5\nname = \"Анна\"\nprint(name, x)  # Анна 5"
    ],
    [
      "Библиотеки и импорт",
      "Библиотека — набор готовых инструментов. Pandas помогает читать, изменять и анализировать таблицы. import pandas as pd подключает библиотеку под коротким именем pd. Точка в pd.DataFrame означает обращение к инструменту библиотеки. В практических заданиях часть импортов уже выполняется в окружении; его можно раскрыть над редактором.",
      "import pandas as pd"
    ],
    [
      "Series и DataFrame",
      "DataFrame — двумерная таблица с именованными столбцами и индексом строк. Series — одномерный столбец с индексом. Словарь Python записывается в фигурных скобках: ключ — имя столбца, значение — список его элементов в квадратных скобках. В следующем примере два столбца и три строки.",
      "table = pd.DataFrame({\"name\": [\"Аня\", \"Ира\", \"Оля\"], \"score\": [4, 5, 3]})\nprint(table)\nprint(table[\"score\"])"
    ],
    [
      "CSV и пропуски",
      "CSV — текстовый формат таблицы, где значения разделяются запятыми, а записи — переносами строк. Первая строка нашего cleveland.csv содержит названия столбцов. Например, знак ? в исходных данных означает неизвестное значение. na_values=\"?\" превращает его в NaN — специальное обозначение пропуска в Pandas.",
      "table = pd.read_csv(\"cleveland.csv\", na_values=\"?\")"
    ],
    [
      "Как читать синтаксис read_csv",
      "pd — библиотека, read_csv — функция чтения, круглые скобки содержат аргументы. Первый аргумент — имя файла; na_values — именованный параметр, задающий маркеры пропусков. Полученную таблицу сохраняем в переменную. Имя переменной выбираем сами: table или df (сокращение DataFrame)."
    ],
    [
      "Метод и свойство: в чём разница",
      "Метод — действие объекта, например table.head(2) возвращает первые две строки. Без аргумента head() возвращает пять. Свойство shape уже содержит размер таблицы, поэтому скобки после него не ставятся. Индексация в Python начинается с нуля: shape[0] — строки, shape[1] — столбцы. Можно присвоить два значения сразу двум переменным.",
      "small = pd.DataFrame({\"a\": [1, 2, 3], \"b\": [4, 5, 6]})\nprint(small.head(2))\nprint(small.shape)  # (3, 2)\nn, m = small.shape\nprint(n, m)  # 3 2"
    ],
    [
      "Как выполнять практику",
      "Открой вкладку «Практика Python». Многоточие ... — место, куда нужно вписать выражение; оставлять его нельзя. Нажми «Запустить код», чтобы увидеть вывод, затем «Отправить решение», чтобы проверить значения переменных. Первый запуск загружает Python и Pandas. Ошибки NameError обычно означают неизвестное имя, SyntaxError — нарушение синтаксиса. Исправь строку и запусти снова."
    ]
  ],
  [
    [
      "Типы признаков",
      "Количественные признаки имеют числовой смысл: возраст, давление, холестерин. Категориальные описывают группы: например sex или cp. Даже если категории записаны числами, складывать их или считать их среднее не всегда осмысленно. Целевая переменная — ответ, который модель пытается предсказывать."
    ],
    [
      "Выбор столбца и удаление",
      "df[\"num\"] выбирает столбец как Series. df.drop(columns=\"num\") возвращает новую таблицу без этого столбца; исходная df не меняется. columns — именованный аргумент, который сообщает, что удаляется столбец, а не строка.",
      "t = pd.DataFrame({\"x\": [10, 20, 30], \"target\": [0, 2, 1]})\nprint(t[\"target\"])\nprint(t.drop(columns=\"target\"))"
    ],
    [
      "Сравнения и преобразование типа",
      "Оператор > сравнивает значения. Для Series сравнение выполняется отдельно для каждой строки и возвращает True или False. astype(int) преобразует True в 1, False в 0. Скобки вокруг сравнения нужны, чтобы сначала получить логические значения, затем вызвать метод.",
      "labels = pd.Series([0, 2, 1, 0])\nprint(labels > 0)\nprint((labels > 0).astype(int))  # 0, 1, 1, 0"
    ],
    [
      "Распределение классов",
      "value_counts() считает, сколько раз встречается каждое значение. В примере два нуля и две единицы. В Cleveland столбец num содержит 0–4; нам нужен бинарный ответ. X обычно называют таблицу признаков, y — столбец ответов. Заглавная X и строчная x — разные имена.",
      "print((labels > 0).astype(int).value_counts())"
    ]
  ],
  [
    [
      "Почему нельзя обучать и проверять на одних данных",
      "Если ученик заранее видел ответы экзамена, высокий балл не показывает способность решать новые задачи. Аналогично модель оценивают на записях, которых она не видела. Train — обучение, test — итоговая проверка. Стратификация сохраняет примерно одинаковые доли классов."
    ],
    [
      "Читаем train_test_split",
      "Функция принимает X и y, возвращает четыре объекта в указанном порядке. test_size=0.2 отводит 20% под тест, random_state=42 фиксирует случайный выбор, stratify=y сохраняет пропорции классов. copy() создаёт независимую копию таблицы.",
      "from sklearn.model_selection import train_test_split\nX_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)"
    ],
    [
      "Среднее, медиана и мода",
      "Среднее — сумма, делённая на количество. Медиана — центральное значение упорядоченного ряда (или среднее двух центральных). Мода — самое частое значение. Для [1, 1, 9] среднее 3.67, медиана 1, мода 1. В Pandas mode() возвращает Series всех мод; [0] выбирает первую. В Cleveland ca и thal обрабатываются как категориальные."
    ],
    [
      "Заполняем пропуски",
      "fillna(value) возвращает столбец, где отсутствующие значения заменены на value. Результат нужно присвоить обратно. isna() создаёт таблицу True/False; sum() считает True как единицы, поэтому получаем число пропусков по столбцам.",
      "s = pd.Series([1, 1, 3, None])\nv = s.mode()[0]\nprint(s.fillna(v))\nprint(s.isna().sum())  # 1"
    ],
    [
      "Цикл for и отступы",
      "for col in [\"ca\", \"thal\"] последовательно присваивает col имена двух столбцов. Двоеточие начинает тело цикла; четыре пробела показывают, какие команды повторяются. X_train[col] выбирает столбец по значению переменной col. Сначала вычисляй статистику train, затем применяй её и к train, и к test.",
      "for col in [\"a\", \"b\"]:\n    print(col)  # сначала a, затем b"
    ]
  ],
  [
    [
      "Читаем статистики",
      "Среднее характеризует центр данных, медиана делит упорядоченные значения пополам, стандартное отклонение показывает разброс. Квартили — границы, ниже которых лежит примерно 25%, 50% и 75% значений. describe() выводит эти статистики; count не включает пропуски.",
      "s = pd.Series([10, 20, 30, 40, 50])\nprint(s.mean())  # 30\nprint(s.median())  # 30\nprint(s.describe())"
    ],
    [
      "Гистограмма",
      "Разбиваем диапазон значений на интервалы и считаем наблюдения в каждом. По горизонтали — значение признака, по вертикали — число записей. Это не график отдельных пациентов. bins=10 задаёт десять интервалов. Matplotlib — библиотека построения графиков; pyplot обычно импортируют как plt.",
      "import matplotlib.pyplot as plt\nplt.hist(s, bins=5)\nplt.xlabel(\"Значение\")\nplt.ylabel(\"Количество\")\nplt.title(\"Распределение\")"
    ],
    [
      "Что делать с результатом",
      "Сравни среднее и медиану, посмотри на форму гистограммы и разброс. Отличие среднего от медианы может указывать на асимметрию, но не доказывает её. На сайте график автоматически появляется под выводом после выполнения кода; plt.show() не обязателен."
    ]
  ],
  [
    [
      "Как посчитать кардинальность",
      "Для списка [2, 2, 5, 7] уникальные значения — 2, 5, 7, поэтому кардинальность равна 3. Series.nunique() возвращает число уникальных непустых значений, DataFrame.nunique() — Series с количеством для каждого столбца.",
      "s = pd.Series([2, 2, 5, 7])\nprint(s.nunique())  # 3"
    ],
    [
      "Основы NumPy",
      "NumPy работает с числовыми массивами. np.arange(4) создаёт массив [0, 1, 2, 3], не включая 4. np.resize(array, n) повторяет элементы массива до длины n или обрезает лишние. len(x) возвращает длину объекта, для DataFrame — число строк.",
      "import numpy as np\nprint(np.arange(4))\nprint(np.resize(np.arange(3), 8))  # 0 1 2 0 1 2 0 1"
    ],
    [
      "Случайность и воспроизводимость",
      "Генератор np.random.default_rng(42) создаёт воспроизводимую последовательность. shuffle меняет порядок элементов на месте и возвращает None, поэтому нельзя писать noise = rng.shuffle(noise). np.unique возвращает уникальные элементы массива, size — их количество.",
      "rng = np.random.default_rng(42)\na = np.resize(np.arange(3), 8)\nrng.shuffle(a)\nprint(a)\nprint(np.unique(a).size)  # 3"
    ]
  ],
  [
    [
      "Связь двух величин",
      "Если x=[1,2,3], y=[2,4,6], то при росте x растёт y и Пирсон равен 1. Если y=[6,4,2], Пирсон равен −1. Ноль означает отсутствие линейной связи, а не обязательно любой зависимости. Например, x=[−2,−1,0,1,2] и y=x² образуют U-образную зависимость."
    ],
    [
      "Стандартизация",
      "Стандартизируем значение по формуле z=(x−μ)/σ. μ — среднее, σ — стандартное отклонение. После этого z показывает, на сколько стандартных отклонений значение отличается от среднего. std(ddof=0) делит сумму квадратов отклонений на n, а не n−1. Операции над Series выполняются поэлементно; **2 означает возведение в квадрат.",
      "x = pd.Series([10, 20, 30])\nz = (x - x.mean()) / x.std(ddof=0)\nprint(z)\nprint(z ** 2)"
    ],
    [
      "Пирсон, Спирмен и scatter",
      "x.corr(y) по умолчанию вычисляет Pearson; method=\"spearman\" заменяет исходные значения рангами и измеряет их линейную корреляцию. plt.scatter(x,y) рисует одну точку на пару значений. Не путай корреляцию с причинностью.",
      "x = pd.Series([-2, -1, 0, 1, 2])\ny = x ** 2\nprint(x.corr(y))  # 0\nprint(x.corr(y, method=\"spearman\"))  # 0\nplt.scatter(x, y)"
    ]
  ],
  [
    [
      "От правила к дереву",
      "Представь условие «возраст > 50?». Оно делит записи на две группы. Дерево повторяет такие разбиения, пока не выполнено условие остановки. Лист содержит оценку распределения классов. Джини для двух классов с долями 0.5 и 0.5 равен 0.5, а для чистого узла с долями 1 и 0 — нулю."
    ],
    [
      "Зачем нужен лес",
      "Bootstrap — выборка с возвращением: одна запись может встретиться несколько раз, другая не попасть в дерево. Кроме того, при каждом разбиении рассматривается случайное подмножество признаков. Лес усредняет вероятности деревьев и выбирает класс с наибольшей вероятностью."
    ],
    [
      "Параметры конструктора",
      "n_estimators=100 — количество деревьев; criterion=\"gini\" — критерий разбиения; max_depth=10 — максимальная глубина; min_samples_leaf=2 — минимум записей в листе; max_features=\"sqrt\" — число рассматриваемых признаков около квадратного корня; bootstrap=True — выборки с возвращением; random_state=42 — воспроизводимость; n_jobs=1 — один поток."
    ],
    [
      "Объект модели и методы",
      "RandomForestClassifier(...) создаёт ещё необученную модель. fit(X_train,y_train) обучает её. predict(X_test) возвращает массив меток, predict_proba(X_test) — таблицу вероятностей классов. [:,1] означает все строки и второй столбец (для классов 0,1 это вероятность класса 1). [:5] берёт первые пять элементов.",
      "from sklearn.ensemble import RandomForestClassifier\nsmall_model = RandomForestClassifier(n_estimators=10, random_state=42)\nsmall_model.fit(X_train, y_train)\nprint(small_model.predict(X_test)[:5])\nprint(small_model.predict_proba(X_test)[:, 1][:5])"
    ]
  ],
  [
    [
      "Пример матрицы ошибок",
      "Пусть TP=8, TN=7, FP=2, FN=3. Тогда всего 20 записей, Accuracy=15/20=0.75, Precision=8/10=0.8, Recall=8/11≈0.727, F1≈0.762. Матрица sklearn для классов 0,1 имеет вид [[TN, FP], [FN, TP]]. Строки — истинные классы, столбцы — предсказанные."
    ],
    [
      "Порог и ROC",
      "Вероятность можно превратить в класс при помощи порога (например 0.5). Если понижать порог, Recall обычно растёт, но увеличивается и число ложных срабатываний. ROC-кривая сопоставляет TPR=Recall и FPR=FP/(FP+TN) при разных порогах. ROC-AUC — площадь под этой кривой; AP взвешивает precision приростами recall."
    ],
    [
      "Синтаксис функций sklearn",
      "В каждую функцию сначала передаём истинные ответы y_test, затем прогноз. accuracy_score, precision_score, recall_score, f1_score и confusion_matrix принимают метки pred. roc_auc_score и average_precision_score используют вероятности proba. Все функции уже импортированы в окружении.",
      "from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix, roc_auc_score, average_precision_score\ny_true = [0, 0, 1, 1]\ny_pred = [0, 1, 1, 1]\nscores = [0.1, 0.7, 0.8, 0.9]\nprint(accuracy_score(y_true, y_pred))  # 0.75\nprint(precision_score(y_true, y_pred))  # 2/3\nprint(recall_score(y_true, y_pred))  # 1.0\nprint(f1_score(y_true, y_pred))  # 0.8\nprint(confusion_matrix(y_true, y_pred))\nprint(roc_auc_score(y_true, scores))\nprint(average_precision_score(y_true, scores))"
    ]
  ],
  [
    [
      "Числовой пример MDI",
      "Если дерево выбирает разбиение по возрасту, нечистота родителя 0.5, оба дочерних узла одинакового размера с нечистотами 0.2 и 0.4, уменьшение равно 0.5−(0.5·0.2+0.5·0.4)=0.2. Такие вклады взвешиваются по числу записей, суммируются по признакам и нормируются. Это важность для конкретной модели, а не медицинский эффект."
    ],
    [
      "Числовой пример PI",
      "Пусть базовый ROC-AUC=0.90. После перемешивания возраста AUC=0.82. Важность этого перемешивания равна 0.08. При повторениях берём среднее; отрицательное значение возможно, если после перемешивания качество случайно выросло."
    ],
    [
      "Работа с Series и результатом PI",
      "model.feature_importances_ — массив MDI, X_train.columns — имена столбцов. pd.Series(массив,index=имена) связывает значения с названиями. permutation_importance возвращает объект, где importances_mean — среднее по перестановкам. nlargest(5) выбирает пять крупнейших оценок.",
      "from sklearn.inspection import permutation_importance\nexample_mdi = pd.Series(model.feature_importances_, index=X_train.columns)\nexample_pi = permutation_importance(model, X_test, y_test, scoring=\"roc_auc\", n_repeats=5, random_state=42, n_jobs=1)\nprint(example_mdi.nlargest(3))\nprint(pd.Series(example_pi.importances_mean, index=X_train.columns).nlargest(3))"
    ]
  ],
  [
    [
      "Ранжирование вручную",
      "Для оценок A=0.8, B=0.5, C=0.2 ранги равны 1,2,3. Если B и C имеют одинаковую оценку, оба получают средний ранг 2.5. rank(ascending=False,method=\"average\") реализует это правило. При сравнении необходимо сопоставить одинаковые имена признаков."
    ],
    [
      "Пример MARS",
      "Базовые ранги A,B,C — 1,2,3; новые — 2,1,3. Сдвиги 1,−1,0, абсолютные сдвиги 1,1,0, MARS=2/3. abs() берёт модуль каждого элемента, mean() — среднее. corr() между уже рассчитанными рангами даёт коэффициент Спирмена исходных оценок.",
      "r0 = pd.Series([1,2,3], index=[\"A\",\"B\",\"C\"])\nr1 = pd.Series([2,1,3], index=[\"A\",\"B\",\"C\"])\nd = r1-r0\nprint(d.abs().mean())\nprint(r0.corr(r1))"
    ],
    [
      "Фильтрация архива",
      "query выбирает строки, удовлетворяющие выражению; == означает проверку равенства, and объединяет условия. set_index(\"feature\") делает имя признака индексом. loc[base.index] выбирает исходные признаки в том же порядке. В практике эти операции уже выполнены: base и exp содержат согласованные строки.",
      "base = features.query(\"experiment_id == 'E00' and model_seed == 42\").set_index(\"feature\")\nexp = features.query(\"experiment_id == 'E09' and model_seed == 42\").set_index(\"feature\").loc[base.index]"
    ]
  ],
  [
    [
      "Что такое контрольный эксперимент",
      "Чтобы проверить влияние одного фактора, оставляем неизменными прочие условия. E00 — модель на исходных признаках. Шумовой сценарий добавляет случайный столбец. Если оценки меняются, это повод исследовать устойчивость, а не доказательство причинности."
    ],
    [
      "Как добавляется столбец",
      "copy() создаёт копию DataFrame. Запись a[\"noise\"] = массив добавляет новый столбец. rng.integers(0,50,len(a)) генерирует целые числа от 0 до 49. При такой генерации фактическое число уникальных категорий может быть меньше 50. В учебной задаче массивы уже подготовлены."
    ],
    [
      "Сравнение моделей",
      "new_model() — функция окружения, создающая новый лес с теми же параметрами. fit(a,y_train) обучает на расширенной таблице. feature_importances_[-1] берёт последнее значение — важность добавленного столбца. delta_auc вычисляется как AUC новой модели минус AUC базовой; положительный результат означает рост AUC на данном тесте.",
      "other = new_model()\nother.fit(a, y_train)\nprint(other.feature_importances_[-1])\nprint(roc_auc_score(y_test, other.predict_proba(b)[:,1]))"
    ]
  ],
  [
    [
      "Группировка на маленькой таблице",
      "groupby(\"group\") собирает строки по одинаковым значениям. Выбор столбца [\"score\"] и mean() вычисляет среднее внутри группы. Список имён в двойных квадратных скобках выбирает несколько столбцов. agg([\"mean\",\"std\"]) вычисляет сразу несколько статистик.",
      "t = pd.DataFrame({\"group\":[\"A\",\"A\",\"B\",\"B\"], \"score\":[2,4,6,8]})\nprint(t.groupby(\"group\")[\"score\"].mean())  # A=3, B=7"
    ],
    [
      "Сводная таблица pivot_table",
      "index задаёт строки, columns — столбцы, values — числа для агрегации, aggfunc — функцию. Если для сочетания есть несколько повторов, mean усредняет их. В исследовании строки — кардинальность k, столбцы — заданная корреляция r, значения — MARS.",
      "t = pd.DataFrame({\"k\":[2,2,10,10], \"r\":[0.1,0.5,0.1,0.5], \"score\":[1,2,3,4]})\nprint(t.pivot_table(index=\"k\", columns=\"r\", values=\"score\", aggfunc=\"mean\"))"
    ],
    [
      "Фильтрация и список метрик",
      "isin([...]) проверяет принадлежность значения списку. f\"E{i:02d}\" форматирует число двумя цифрами, например E01. Выражение [m+\"_mean_absolute_rank_shift\" for m in [\"mdi\",\"pi\"]] создаёт список двух названий столбцов. Можно записать их вручную. В выводе укажи сценарий, метод, величину MARS и ограничение фиксированного разбиения."
    ],
    [
      "Пример оформления вывода",
      "Если средний MARS метода A меньше метода B при конкретном k и r, можно сказать, что ранжирование A в этих запусках устойчивее относительно E00. Нельзя из этого одного факта заключить, что A универсально точнее. Текстовый вывод проверяется самостоятельно: автоматическая проверка оценивает вычисления."
    ]
  ]
];
lessons.forEach((lesson,i)=>{lesson.theory = [...beginnerTheory[i], ...lesson.theory];});

lessons[11].theory.push(["Как повторить сравнение исследователя","E00 — исходный лес. В N01–N03 добавлен шум с 2, 10 и 50 значениями. В E01–E09 меняется связь с возрастом, в U01–U03 она нелинейная. Сопоставь E09 с N03 при одинаковой кардинальности и одинаковом seed. Так мы отделяем эффект связи от числа значений.","m = results.pivot(index=\"repeat_id\", columns=\"experiment_id\", values=\"mdi_mean_absolute_rank_shift\")\nd = m[\"E09\"] - m[\"N03\"]\nprint(d.mean(), d.std())"],["Как читать код","pivot ставит номера повторов в строки, сценарии в столбцы, а средний абсолютный сдвиг мест исходных признаков (MARS) в ячейки. Вычитание сопоставляет строки по номеру повтора. mean даёт среднюю разницу, std показывает разброс. Попробуй заменить E09 на U03 и mdi на pi. В результатах можно проверить все 14 пар."]);