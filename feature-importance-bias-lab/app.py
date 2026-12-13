from pathlib import Path
import pandas as pd
import streamlit as st
import plotly.express as px
from visualizations.feature_tables import feature_tables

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
    st.plotly_chart(fig, use_container_width=True, key=f"chart_{chart_index}")
def box(df, x, y, color=None):
    if df.empty or df[y].dropna().empty:
        st.info("Нет данных для выбранных фильтров.")
    else:
        df = df.dropna(subset=[y]).copy()
        for col in [x, color]:
            if col and col.startswith("requested_"):
                df[col] = df[col].astype(str)
        chart(px.box(df, x=x, y=y, color=color, points="all", title=y))
        st.caption(f"Медиана выбранных значений: {df[y].median():.4f}; число наблюдений: {len(df)}.")
        st.caption("Линия внутри коробки — медиана, коробка — центральные 50% наблюдений; точки — отдельные наблюдения (запуски или признаки в запусках).")
tabs = st.tabs(["Качество", "Важность", "Корреляция", "Шум", "Ранги", "Нелинейность", "Тепловые карты", "Связи признаков"])
with tabs[0]:
    box(b, "experiment_id", metric)
    st.caption("Метрики берутся из таблицы сценариев, без повторного подсчёта по каждому признаку.")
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
with tabs[3]:
    noise = a[(a.feature == a.configuration) & a.experiment_id.str.startswith("N")]
    for m in methods:
        st.subheader(m)
        box(noise, "requested_cardinality", METHODS[m][0])
    st.caption("Независимый шум не должен систематически получать высокую важность; ненулевая оценка сама по себе не доказывает смещение.")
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
    for col in ["train_correlation_with_age", "train_spearman_with_age", "test_correlation_with_age", "test_spearman_with_age"]:
        box(u, "experiment_id", col)
    for m in methods:
        st.subheader(m)
        box(a[(a.feature == a.configuration) & a.experiment_id.str.startswith("U")], "experiment_id", METHODS[m][0])
    st.caption("U01–U03 моделируют нелинейную U-образную зависимость. Малые Pearson и Spearman не исключают такой связи.")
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
    st.caption("Матрицы рассчитаны по исходным признакам. Для U-сценариев таблицы воспроизводятся по алгоритму ML Engineer с выбранным seed.")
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
            chart(px.scatter(x, x="age", y=row["configuration"], title="U-образная зависимость"))
        for method in ["pearson", "spearman"]:
            chart(px.imshow(x.corr(method=method, numeric_only=True), zmin=-1, zmax=1, color_continuous_scale="RdBu_r", title=method))
        try:
            import phik
            matrix = x.phik_matrix(interval_cols=[c for c in x.select_dtypes("number") if c in {"age", "trestbps", "chol", "thalach", "oldpeak"}])
            chart(px.imshow(matrix, zmin=0, zmax=1, title="Phi_K"))
        except (ImportError, ValueError) as exc:
            st.warning(f"Phi_K недоступен: {exc}")
        st.caption("Phi_K измеряет силу связи от 0 до 1, включая нелинейные зависимости; знак направления не показывает.")
    else:
        st.info("Нет выбранных сценариев.")
st.download_button("Скачать выбранные результаты", a.to_csv(index=False), "filtered_results.csv", "text/csv")
