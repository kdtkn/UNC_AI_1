from pathlib import Path
import pandas as pd
import streamlit as st
import plotly.express as px
import plotly.graph_objects as go
import numpy as np
import matplotlib.pyplot as plt
from visualizations.theme import PALETTE, BG, PANEL, TEXT, MUTED, BORDER, DIVERGING, SEQUENTIAL, apply_ui
from visualizations.categorical import categorical_box
from visualizations.feature_tables import feature_tables, raw_nonlinear

ROOT = Path(__file__).resolve().parent
METHODS = {"MDI": ("mdi", "mdi"), "PI": ("pi_mean", "pi"), "MDI-OOB": ("mdi_oob", "mdi_oob")}
METRICS = ["ROC-AUC", "Average Precision", "Accuracy", "Precision", "Recall", "F1-score", "OOB Accuracy"]

@st.cache_data(max_entries=2)
def load():
    a = pd.read_csv(ROOT / "experiments/repeated_results.csv")
    b = pd.read_csv(ROOT / "experiments/scenario_results.csv")
    assert not a.duplicated(["experiment_id", "repeat_id", "feature"]).any()
    assert not b.duplicated(["experiment_id", "repeat_id"]).any()
    return a, b

st.set_page_config(page_title="Feature importance bias lab", layout="wide")
apply_ui()
px.defaults.color_discrete_sequence = PALETTE
st.markdown("**❤️ Feature Importance Bias Lab**")
st.markdown('<div class="lab-kicker">АНАЛИЗ ДАННЫХ · МАШИННОЕ ОБУЧЕНИЕ</div>', unsafe_allow_html=True)
st.title("Исследование смещения важности признаков")
st.caption("УНЦ ИИ 1 · ИРИТ-РФ УрФУ · Cleveland")
st.markdown("[← На главный сайт проекта](https://kdtkn.github.io/UNC_AI_1/feature-importance-bias-lab/%D1%81%D0%B0%D0%B9%D1%82/)")
st.sidebar.header("Фильтры исследования")
a, b = load()
ids = st.sidebar.multiselect("Эксперименты", sorted(b.experiment_id.unique()), default=sorted(b.experiment_id.unique()))
repeats = st.sidebar.multiselect("Повторы", sorted(b.repeat_id.unique()), default=sorted(b.repeat_id.unique()))
methods = st.sidebar.multiselect("Методы", list(METHODS), default=list(METHODS))
metric = st.sidebar.selectbox("Метрика качества", METRICS)
backend = st.sidebar.radio("Визуализация boxplot", ["Plotly", "Seaborn catplot"])
chart_width = st.sidebar.slider("Максимальная ширина графика (px)", 500, 1400, 900, 100)
chart_height = st.sidebar.slider("Высота графика (px)", 400, 900, 600, 50)
a = a[a.experiment_id.isin(ids) & a.repeat_id.isin(repeats)]
b = b[b.experiment_id.isin(ids) & b.repeat_id.isin(repeats)]
if b.empty or not methods:
    st.warning("Выберите хотя бы один эксперимент, повтор и метод.")
    st.stop()
st.caption(f"Выбрано запусков: {len(b)}. Один запуск — один сценарий и один повтор.")
chart_index = 0
def chart(fig, association=False):
    global chart_index
    chart_index += 1
    has_missing = False
    fig.update_layout(template="plotly_dark", paper_bgcolor=BG, plot_bgcolor=PANEL, colorway=PALETTE, margin=dict(l=45, r=30, t=65, b=70), font=dict(size=13, color=TEXT, family="Segoe UI, Inter, sans-serif"), legend=dict(bgcolor=BG), hoverlabel=dict(bgcolor=PANEL, font_color=TEXT))
    fig.update_xaxes(gridcolor=BORDER, zerolinecolor=MUTED)
    fig.update_yaxes(gridcolor=BORDER, zerolinecolor=MUTED)
    if fig.data and fig.data[0].type == "heatmap":
        fig.update_xaxes(showgrid=False, zeroline=False)
        fig.update_yaxes(showgrid=False, zeroline=False)
        fig.update_traces(xgap=1, ygap=1, hoverongaps=False, selector=dict(type="heatmap"))
        for trace in tuple(fig.data):
            if trace.type != "heatmap":
                continue
            missing = pd.isna(np.asarray(trace.z, dtype=float))
            if missing.any():
                has_missing = True
                fig.add_trace(go.Heatmap(
                    x=trace.x, y=trace.y,
                    z=np.where(missing, 1.0, np.nan),
                    colorscale=[[0, "#493B46"], [1, "#493B46"]],
                    zmin=0, zmax=1, showscale=False,
                    xgap=1, ygap=1, hoverongaps=False,
                    hovertemplate="%{x} / %{y}<br>Нет данных: признак отсутствует или оценка недоступна<extra></extra>",
                    name="Нет данных",
                ))
        fig.update_yaxes(ticks="outside", ticklen=12, tickcolor="rgba(0,0,0,0)", automargin=True, title_standoff=18)
        fig.update_layout(margin=dict(l=95))
    fig.update_layout(width=chart_width, height=chart_height)
    if association:
        fig.update_layout(margin=dict(l=110, r=90, t=55, b=85))
    st.plotly_chart(fig, width=chart_width, height=chart_height, theme=None, key=f"chart_{chart_index}")
    if has_missing:
        st.markdown(
            '<div style="display:flex;align-items:center;gap:8px;color:#ead8e2;font-size:0.85rem;margin-bottom:12px;">'
            '<span style="display:inline-block;width:16px;height:16px;background:#493B46;border:1px solid #805e72;border-radius:3px;flex-shrink:0;"></span>'
            'Нет данных — признак отсутствует в сценарии или оценка недоступна (не ноль).'
            '</div>', unsafe_allow_html=True,
        )
LABELS = {"feature": "Признак", "experiment_id": "Сценарий", "requested_cardinality": "Число категорий", "requested_correlation": "Заданная корреляция", "train_correlation_with_age": "Корреляция с возрастом (train)", "test_correlation_with_age": "Корреляция с возрастом (test)", "mdi": "Важность MDI", "pi_mean": "Важность PI", "mdi_oob": "Важность MDI-OOB"}
LABELS.update({"value": "Коэффициент корреляции", "variable": "Дискретизация", "raw": "До дискретизации", "category": "После дискретизации", "test_cardinality": "Число категорий в тестовой выборке", "full_feature": "Полное название признака", "importance": "Важность", "method": "Метод"})
for method_name, (_, prefix) in METHODS.items():
    LABELS.update({
        prefix + "_rank": f"Ранг ({method_name})",
        prefix + "_rank_shift": f"Изменение рангов признаков ({method_name})",
        prefix + "_mean_absolute_rank_shift": f"Среднее абсолютное изменение рангов ({method_name})",
        prefix + "_spearman": f"Корреляция рангов Спирмена ({method_name})",
    })
CORR_NAMES = {"pearson": "Корреляция Пирсона", "spearman": "Корреляция Спирмена"}
def association_chart(matrix, title, signed=True):
    fig = px.imshow(matrix, zmin=-1 if signed else 0, zmax=1,
                    color_continuous_scale=DIVERGING if signed else SEQUENTIAL,
                    title=title, labels={"x": "Признак", "y": "Признак", "color": "Связь"})
    fig.update_traces(hovertemplate="Признак X: %{x}<br>Признак Y: %{y}<br>Коэффициент: %{z:.4f}<extra></extra>")
    fig.update_layout(coloraxis_colorbar=dict(x=1.02, title="Связь"))
    fig.update_xaxes(tickangle=-90)
    chart(fig, association=True)

@st.cache_data(max_entries=32)
def cached_phik(x):
    import phik
    return x.phik_matrix(interval_cols=[c for c in x.select_dtypes("number") if c in {"age", "trestbps", "chol", "thalach", "oldpeak"}], njobs=1)

def static_chart(grid):
    from io import BytesIO
    buffer = BytesIO()
    grid.figure.set_size_inches(chart_width / 100, chart_height / 100)
    grid.figure.set_facecolor(PANEL)
    for ax in grid.axes.flat:
        ax.set_facecolor(PANEL)
        ax.tick_params(colors=TEXT)
        ax.xaxis.label.set_color(TEXT)
        ax.yaxis.label.set_color(TEXT)
        ax.title.set_color(TEXT)
        for spine in ax.spines.values():
            spine.set_color(BORDER)
        for line in ax.lines:
            if line.get_marker() != "^":
                line.set_color(MUTED)
                line.set_markeredgecolor(MUTED)
    for legend in grid.figure.legends:
        for label in [legend.get_title(), *legend.get_texts()]:
            label.set_color(TEXT)
    try:
        grid.figure.tight_layout()
        grid.figure.savefig(buffer, format="png", dpi=150)
        st.image(buffer.getvalue(), width=chart_width)
    finally:
        plt.close(grid.figure)
        buffer.close()

def short_feature(name):
    return str(name).replace("synthetic_age_corr_", "Связь: ").replace("independent_noise_", "Шум: ").replace("synthetic_age_squared_", "Квадрат: ").replace("_r", ", r=").replace("c2", "k=2").replace("c10", "k=10").replace("c50", "k=50")

def box(df, x, y, color=None):
    if df.empty or df[y].dropna().empty:
        st.warning("Нет данных для выбранных фильтров.")
    else:
        df = df.dropna(subset=[y]).copy()
        if x == "feature":
            df["full_feature"] = df[x]
            df[x] = df[x].map(short_feature)
        for col in [x, color]:
            if col and col.startswith("requested_"):
                df[col] = df[col].map(lambda v: f"{v:g}" if pd.notna(v) else "—")
        if color == "variable":
            df[color] = df[color].map(lambda v: LABELS.get(v, v))
        if backend == "Seaborn catplot":
            grid = categorical_box(df, x, y, hue=color)
            if color and grid.legend:
                grid.legend.set_title(LABELS.get(color, color))
            grid.set_axis_labels(LABELS.get(x, x), LABELS.get(y, y))
            if x == "feature" and df[x].nunique() > 8:
                for ax in grid.axes.flat:
                    ax.tick_params(axis="x", labelrotation=90, labelsize=9)
                    for label in ax.get_xticklabels():
                        label.set_horizontalalignment("center")
                grid.figure.tight_layout()
            if y in {"pi_mean", "mdi_oob"}:
                for ax in grid.axes.flat:
                    ax.axhline(0, color=MUTED, linestyle="--", linewidth=1)
            static_chart(grid)
        else:
            fig = px.box(df, x=x, y=y, color=color, points="all", title=LABELS.get(y, y), labels=LABELS, hover_data=["full_feature"] if x == "feature" else None)
            if df[x].nunique() > 8:
                fig.update_xaxes(tickangle=-45)
            if y in {"pi_mean", "mdi_oob"}:
                fig.add_hline(y=0, line_dash="dash", line_color=MUTED)
            chart(fig)
        st.caption(f"Медиана выбранных значений: {df[y].median():.4f}; число наблюдений: {len(df)}.")
        if backend == "Seaborn catplot":
            st.caption("Линия — медиана, коробка — центральные 50%, светлый треугольник — среднее, отдельные кружки — потенциальные выбросы.")
        else:
            st.caption("Линия — медиана, коробка — центральные 50%, точки — отдельные наблюдения.")
section = st.radio("Раздел исследования", ["Качество","Важность","Корреляция","Шум","Ранги","Нелинейность","Тепловые карты","Связи признаков"], horizontal=True, label_visibility="collapsed")
if section == "Качество":
    box(b, "experiment_id", metric)
    st.caption("Метрики берутся из таблицы сценариев, без повторного подсчёта по каждому признаку.")
    st.dataframe(b.groupby("experiment_id")[metric].agg(["mean", "std", "count"]))
    st.markdown("**Итог по полному набору:** средний ROC-AUC E00 = 0,9511; остальных сценариев — от 0,9537 до 0,9610. Статистическая значимость не проверялась.")
    st.caption("Сравнивайте средние с E00 при одинаковом наборе повторов; небольшие различия не доказывают улучшение модели.")
if section == "Важность":
    for m in methods:
        score, prefix = METHODS[m]
        st.subheader(m)
        original = a[a.feature != a.configuration]
        synthetic = a[a.feature == a.configuration]
        st.markdown("**Исходные признаки**")
        box(original, "feature", score)
        st.markdown("**Синтетические признаки**")
        box(synthetic, "feature", score)
        st.dataframe(a.groupby("feature")[score].agg(["median", "mean", "count"]).sort_values("median", ascending=False))
        if not a[score].dropna().empty:
            medians = a.groupby("feature")[score].median().dropna().sort_values(ascending=False)
            st.caption("Лидеры по медиане в выбранных данных: " + ", ".join(f"{name} ({value:.4f})" for name, value in medians.head(3).items()))
    st.caption("Шкалы методов различаются: сравнивайте значения внутри одного метода.")
if section == "Корреляция":
    linear = b[b.dependency_type == "linear"]
    box(linear, "requested_correlation", "train_correlation_with_age", "requested_cardinality")
    box(linear, "requested_correlation", "test_correlation_with_age", "requested_cardinality")
    st.caption("Pearson показывает линейную связь с возрастом. Целевая и фактическая корреляции могут различаться.")
    added = a[(a.feature == a.configuration) & (a.dependency_type == "linear")]
    for m in methods:
        st.subheader(m)
        box(added, "requested_correlation", METHODS[m][0], "requested_cardinality")
    st.markdown("**Итог по E01–E09:** при каждой заданной корреляции (0,1; 0,5; 0,8) средняя MDI растёт с кардинальностью от 2 до 50. PI и MDI-OOB остаются близкими к нулю. Это описательный результат по полному набору повторов.")
if section == "Шум":
    noise = a[(a.feature == a.configuration) & a.experiment_id.str.startswith("N")]
    for m in methods:
        st.subheader(m)
        box(noise, "requested_cardinality", METHODS[m][0])
    st.caption("Независимый шум не должен систематически получать высокую важность; ненулевая оценка сама по себе не доказывает смещение.")
    if not noise.empty:
        st.dataframe(noise.groupby("requested_cardinality")[[METHODS[m][0] for m in methods]].agg(["mean", "std", "median"]))
        st.markdown("**Итог по всем пяти повторам:** MDI шума растёт от 0,0144 до 0,0715 (2 → 50 категорий), тогда как PI и MDI-OOB остаются близкими к нулю. Это свидетельствует о чувствительности MDI к кардинальности в данном эксперименте.")
        st.caption("Сравните средние внутри каждого метода: рост оценки шума при увеличении числа категорий может указывать на смещение. Стандартное отклонение характеризует разброс повторов, а не статистическую значимость.")
if section == "Ранги":
    for m in methods:
        _, prefix = METHODS[m]
        st.subheader(m)
        box(b, "experiment_id", prefix + "_mean_absolute_rank_shift")
        box(b, "experiment_id", prefix + "_spearman")
        box(a, "experiment_id", prefix + "_rank_shift")
    st.caption("Средний абсолютный сдвиг показывает нестабильность рангов относительно парного E00; Spearman около 1 означает сохранение порядка. Положительный сдвиг ранга означает ухудшение позиции.")
if section == "Нелинейность":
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
        st.dataframe(corr.groupby(["experiment_id", "split", "method"])[["raw", "category"]].mean().rename(columns=LABELS))
        for part in ["train", "test"]:
            for method in ["pearson", "spearman"]:
                subset = corr[(corr.split == part) & (corr.method == method)]
                st.markdown(f"**{CORR_NAMES[method]} — {part}**")
                box(subset.melt(id_vars=["experiment_id", "repeat_id"], value_vars=["raw", "category"]), "experiment_id", "value", "variable")
        box(u, "experiment_id", "test_cardinality")
        st.caption("Кардинальность и измеряемая связь меняются одновременно; чистый причинный эффект кардинальности не изолирован.")
        if backend == "Seaborn catplot" and not added.empty:
            long = added.melt(id_vars=["requested_cardinality", "repeat_id"], value_vars=[METHODS[m][0] for m in methods], var_name="method", value_name="importance")
            long["method"] = long["method"].map({METHODS[m][0]: m for m in methods})
            grid = categorical_box(long, "requested_cardinality", "importance", col="method")
            static_chart(grid)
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
                chart(px.imshow(matrix, aspect="auto", color_continuous_scale=DIVERGING, color_continuous_midpoint=0, title=f"{m}: сдвиг рангов исходных признаков"))
        st.caption("Полный анализ пяти повторов: MDI синтетического признака растёт, PI и MDI-OOB близки к нулю. PI имеет наибольший MARS, но монотонного роста MARS для всех методов нет. Шкалы важности различаются.")
    else:
        st.warning("Выберите U01–U03.")
if section == "Тепловые карты":
    for m in methods:
        score, prefix = METHODS[m]
        st.subheader(m)
        for col in [score, prefix + "_rank_shift"]:
            matrix = a.pivot_table(index="feature", columns="experiment_id", values=col, aggfunc="mean")
            if not matrix.empty:
                matrix.index = matrix.index.map(short_feature)
                signed = col.endswith("shift") or col in {"pi_mean", "mdi_oob"}
                fig = px.imshow(matrix, aspect="auto", color_continuous_scale=DIVERGING if signed else SEQUENTIAL, color_continuous_midpoint=0 if signed else None, title=LABELS.get(col, col), labels={"x": "Сценарий", "y": "Признак", "color": "Среднее"})
                fig.update_yaxes(dtick=1)
                chart(fig)
    st.caption("Ячейка — среднее по выбранным повторам; тёмно-серая ячейка означает отсутствие признака или оценки (не ноль). Для знаковых оценок кораллово-малиновый — положительное значение, сиренево-фиолетовый — отрицательное, пыльно-розовый — около нуля. Для сдвига ранга кораллово-малиновый означает ухудшение позиции. Шкалы методов различаются.")
if section == "Связи признаков":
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
            association_chart(x.corr(method=method, numeric_only=True), CORR_NAMES[method])
        matrix = None
        try:
            matrix = cached_phik(x)
            association_chart(matrix, "Phi_K — сила связи признаков", signed=False)
        except (ImportError, ValueError) as exc:
            st.warning(f"Phi_K недоступен: {exc}")
        st.caption("Phi_K измеряет силу связи от 0 до 1, включая нелинейные зависимости; знак направления не показывает.")
        if scenario.startswith("U") and matrix is not None and row["configuration"] in matrix.columns and "age" in matrix.index:
            st.metric("Phi_K: age / синтетический признак", f"{matrix.loc['age', row['configuration']]:.3f}")
    else:
        st.warning("Нет выбранных сценариев.")
st.download_button("Скачать выбранные результаты", a.to_csv(index=False), "filtered_results.csv", "text/csv")
