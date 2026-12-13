from pathlib import Path
import pandas as pd
import streamlit as st
import plotly.express as px
import matplotlib.pyplot as plt
from visualizations.categorical import categorical_box
from visualizations.feature_tables import feature_tables, raw_nonlinear

ROOT = Path(__file__).resolve().parent
METHODS = {"MDI": ("mdi", "mdi"), "PI": ("pi_mean", "pi"), "MDI-OOB": ("mdi_oob", "mdi_oob")}
METRICS = ["ROC-AUC", "Average Precision", "Accuracy", "Precision", "Recall", "F1-score", "OOB Accuracy"]

@st.cache_data
def load():
    a = pd.read_csv(ROOT / "experiments/repeated_results.csv")
    b = pd.read_csv(ROOT / "experiments/scenario_results.csv")
    assert not a.duplicated(["experiment_id", "repeat_id", "feature"]).any()
    assert not b.duplicated(["experiment_id", "repeat_id"]).any()
    return a, b

st.set_page_config(page_title="Feature importance bias lab", layout="wide")
st.title("Исследование смещения важности признаков")
a, b = load()
ids = st.sidebar.multiselect("Эксперименты", sorted(b.experiment_id.unique()), default=sorted(b.experiment_id.unique()))
repeats = st.sidebar.multiselect("Повторы", sorted(b.repeat_id.unique()), default=sorted(b.repeat_id.unique()))
methods = st.sidebar.multiselect("Методы", list(METHODS), default=list(METHODS))
metric = st.sidebar.selectbox("Метрика качества", METRICS)
backend = st.sidebar.radio("Визуализация boxplot", ["Plotly", "Seaborn catplot"])
a = a[a.experiment_id.isin(ids) & a.repeat_id.isin(repeats)]
b = b[b.experiment_id.isin(ids) & b.repeat_id.isin(repeats)]
if b.empty or not methods:
    st.warning("Выберите хотя бы один эксперимент, повтор и метод.")
    st.stop()
st.caption(f"Выбрано запусков: {len(b)}. Один запуск — один сценарий и один повтор.")
chart_index = 0
def chart(fig):
    global chart_index
    chart_index += 1
    fig.update_layout(template="plotly_white", margin=dict(l=45, r=30, t=65, b=70), font=dict(size=13))
    st.plotly_chart(fig, use_container_width=True, key=f"chart_{chart_index}")
def box(df, x, y, color=None):
    if df.empty or df[y].dropna().empty:
        st.info("Нет данных для выбранных фильтров.")
    else:
        df = df.dropna(subset=[y]).copy()
        for col in [x, color]:
            if col and col.startswith("requested_"):
                df[col] = df[col].astype(str)
        if backend == "Seaborn catplot":
            grid = categorical_box(df, x, y, hue=color)
            st.pyplot(grid.figure)
            plt.close(grid.figure)
        else:
            fig = px.box(df, x=x, y=y, color=color, points="all", title=y)
            if df[x].nunique() > 8:
                fig.update_xaxes(tickangle=-45)
                fig.update_layout(height=520)
            chart(fig)
        st.caption(f"Медиана выбранных значений: {df[y].median():.4f}; число наблюдений: {len(df)}.")
        st.caption("Линия внутри коробки — медиана, коробка — центральные 50% наблюдений; точки — отдельные наблюдения (запуски или признаки в запусках).")
tabs = st.tabs(["Качество", "Важность", "Корреляция", "Шум", "Ранги", "Нелинейность", "Тепловые карты", "Связи признаков"])
with tabs[0]:
    box(b, "experiment_id", metric)
    st.caption("Метрики берутся из таблицы сценариев, без повторного подсчёта по каждому признаку.")
    st.dataframe(b.groupby("experiment_id")[metric].agg(["mean", "std", "count"]))
    st.markdown("**Итог по полному набору:** средний ROC-AUC E00 = 0,9511; остальных сценариев — от 0,9537 до 0,9610. Статистическая значимость не проверялась.")
    st.caption("Сравнивайте средние с E00 при одинаковом наборе повторов; небольшие различия не доказывают улучшение модели.")
with tabs[1]:
    for m in methods:
        score, prefix = METHODS[m]
        st.subheader(m)
        box(a, "feature", score)
    st.caption("Шкалы методов различаются: сравнивайте значения внутри одного метода.")
with tabs[2]:
    linear = b[b.dependency_type == "linear"]
    box(linear, "requested_correlation", "train_correlation_with_age", "requested_cardinality")
    box(linear, "requested_correlation", "test_correlation_with_age", "requested_cardinality")
    st.caption("Pearson показывает линейную связь с возрастом. Целевая и фактическая корреляции могут различаться.")
    added = a[(a.feature == a.configuration) & (a.dependency_type == "linear")]
    for m in methods:
        st.subheader(m)
        box(added, "requested_correlation", METHODS[m][0], "requested_cardinality")
    st.markdown("**Итог по E01–E09:** при каждой заданной корреляции (0,1; 0,5; 0,8) средняя MDI растёт с кардинальностью от 2 до 50. PI и MDI-OOB остаются близкими к нулю. Это описательный результат по полному набору повторов.")
with tabs[3]:
    noise = a[(a.feature == a.configuration) & a.experiment_id.str.startswith("N")]
    for m in methods:
        st.subheader(m)
        box(noise, "requested_cardinality", METHODS[m][0])
    st.caption("Независимый шум не должен систематически получать высокую важность; ненулевая оценка сама по себе не доказывает смещение.")
    if not noise.empty:
        st.dataframe(noise.groupby("requested_cardinality")[[METHODS[m][0] for m in methods]].agg(["mean", "std", "median"]))
        st.markdown("**Итог по всем пяти повторам:** MDI шума растёт от 0,0144 до 0,0715 (2 → 50 категорий), тогда как PI и MDI-OOB остаются близкими к нулю. Это свидетельствует о чувствительности MDI к кардинальности в данном эксперименте.")
        st.caption("Сравните средние внутри каждого метода: рост оценки шума при увеличении числа категорий может указывать на смещение. Стандартное отклонение характеризует разброс повторов, а не статистическую значимость.")
with tabs[4]:
    for m in methods:
        _, prefix = METHODS[m]
        st.subheader(m)
        box(b, "experiment_id", prefix + "_mean_absolute_rank_shift")
        box(b, "experiment_id", prefix + "_spearman")
        box(a, "experiment_id", prefix + "_rank_shift")
    st.caption("Средний абсолютный сдвиг показывает нестабильность рангов относительно парного E00; Spearman около 1 означает сохранение порядка. Положительный сдвиг ранга означает ухудшение позиции.")
with tabs[5]:
    u = b[b.experiment_id.str.startswith("U")]
    ua = a[a.experiment_id.str.startswith("U")]
    added = ua[ua.feature == ua.configuration]
    st.markdown("Квадратичный признак возраста с шумом, затем квантильная дискретизация до 2, 10 и 50 категорий. Границы обучаются только на train.")
    if not u.empty:
        base = ROOT / "data/processed/experiments/E00"
        train, test = (pd.read_csv(base / f"X_{part}.csv") for part in ("train", "test"))
        records = []
        for _, row in u.iterrows():
            raw_train, raw_test = raw_nonlinear(train, test, int(row.requested_cardinality), int(row.model_seed))
            for part, x, z in [("train", train, raw_train), ("test", test, raw_test)]:
                for method, suffix in [("pearson", "correlation_with_age"), ("spearman", "spearman_with_age")]:
                    records.append(dict(experiment_id=row.experiment_id, repeat_id=row.repeat_id, split=part, method=method, raw=x.age.corr(z, method=method), category=row[f"{part}_{suffix}"]))
        corr = pd.DataFrame(records)
        st.subheader("Корреляции до и после дискретизации")
        st.dataframe(corr.groupby(["experiment_id", "split", "method"])[["raw", "category"]].mean())
        for part in ["train", "test"]:
            for method in ["pearson", "spearman"]:
                subset = corr[(corr.split == part) & (corr.method == method)]
                st.markdown(f"**{part}: {method}**")
                box(subset.melt(id_vars=["experiment_id", "repeat_id"], value_vars=["raw", "category"]), "experiment_id", "value", "variable")
        box(u, "experiment_id", "test_cardinality")
        st.caption("Кардинальность и измеряемая связь меняются одновременно; чистый причинный эффект кардинальности не изолирован.")
        if backend == "Seaborn catplot" and not added.empty:
            long = added.melt(id_vars=["requested_cardinality", "repeat_id"], value_vars=[METHODS[m][0] for m in methods], var_name="method", value_name="importance")
            long["method"] = long["method"].map({METHODS[m][0]: m for m in methods})
            grid = categorical_box(long, "requested_cardinality", "importance", col="method")
            st.pyplot(grid.figure)
            plt.close(grid.figure)
        for m in methods:
            score, prefix = METHODS[m]
            st.subheader(m)
            box(added, "requested_cardinality", score)
            box(added, "experiment_id", prefix + "_rank")
            st.dataframe(added.groupby("experiment_id")[[score, prefix + "_rank"]].agg(["mean", "std"]))
            box(u, "experiment_id", prefix + "_mean_absolute_rank_shift")
            box(u, "experiment_id", prefix + "_spearman")
            original = ua[(ua.feature != ua.configuration) & ua[prefix + "_rank_shift"].notna()].copy()
            original["absolute_importance_change"] = original[prefix + "_importance_shift"].abs()
            st.dataframe(original.groupby("experiment_id")["absolute_importance_change"].mean())
            matrix = original.pivot_table(index="experiment_id", columns="feature", values=prefix + "_rank_shift", aggfunc="mean")
            if not matrix.empty:
                chart(px.imshow(matrix, aspect="auto", color_continuous_scale="RdBu_r", color_continuous_midpoint=0, title=f"{m}: сдвиг рангов исходных признаков"))
        st.caption("Полный анализ пяти повторов: MDI синтетического признака растёт, PI и MDI-OOB близки к нулю. PI имеет наибольший MARS, но монотонного роста MARS для всех методов нет. Шкалы важности различаются.")
    else:
        st.info("Выберите U01–U03.")
with tabs[6]:
    for m in methods:
        score, prefix = METHODS[m]
        st.subheader(m)
        for col in [score, prefix + "_rank_shift"]:
            matrix = a.pivot_table(index="feature", columns="experiment_id", values=col, aggfunc="mean")
            if not matrix.empty:
                chart(px.imshow(matrix, aspect="auto", color_continuous_scale="RdBu_r" if col.endswith("shift") else "Viridis", color_continuous_midpoint=0 if col.endswith("shift") else None, title=col))
    st.caption("Ячейка — среднее по выбранным повторам; отсутствующие значения не заменяются нулями.")
with tabs[7]:
    st.caption("Для U-сценариев таблицы воспроизводятся с выбранным seed. Для E/N используются фиксированные сохранённые таблицы; выбор повтора не меняет эти таблицы.")
    available = sorted(b.experiment_id.unique())
    if available:
        scenario = st.selectbox("Сценарий с сохранённой таблицей", available)
        split = st.radio("Выборка", ["train", "test"], horizontal=True)
        rows = b[b.experiment_id == scenario]
        repeat = st.selectbox("Повтор для матрицы", sorted(rows.repeat_id.unique()))
        row = rows[rows.repeat_id == repeat].iloc[0]
        try:
            train, test = feature_tables(ROOT, row)
        except (ValueError, FileNotFoundError) as exc:
            st.error(str(exc))
            st.stop()
        x = train if split == "train" else test
        if scenario.startswith("U"):
            chart(px.scatter(x, x="age", y=row["configuration"], title="После дискретизации"))
            base_train, base_test = (pd.read_csv(ROOT / "data/processed/experiments/E00" / f"X_{part}.csv") for part in ("train", "test"))
            raw_train, raw_test = raw_nonlinear(base_train, base_test, int(row.requested_cardinality), int(row.model_seed))
            chart(px.scatter(x.assign(raw=raw_train if split == "train" else raw_test), x="age", y="raw", title="До дискретизации"))
        for method in ["pearson", "spearman"]:
            chart(px.imshow(x.corr(method=method, numeric_only=True), zmin=-1, zmax=1, color_continuous_scale="RdBu_r", title=method))
        matrix = None
        try:
            import phik
            matrix = x.phik_matrix(interval_cols=[c for c in x.select_dtypes("number") if c in {"age", "trestbps", "chol", "thalach", "oldpeak"}])
            chart(px.imshow(matrix, zmin=0, zmax=1, title="Phi_K"))
        except (ImportError, ValueError) as exc:
            st.warning(f"Phi_K недоступен: {exc}")
        st.caption("Phi_K измеряет силу связи от 0 до 1, включая нелинейные зависимости; знак направления не показывает.")
        if scenario.startswith("U") and matrix is not None and row["configuration"] in matrix.columns and "age" in matrix.index:
            st.metric("Phi_K: age / синтетический признак", f"{matrix.loc['age', row['configuration']]:.3f}")
    else:
        st.info("Нет выбранных сценариев.")
st.download_button("Скачать выбранные результаты", a.to_csv(index=False), "filtered_results.csv", "text/csv")
