import seaborn as sns
from .theme import PALETTE, TEXT

def categorical_box(data, x, y, hue=None, col=None):
    """Categorical distributions; separate scales for distinct importance methods."""
    grid = sns.catplot(data=data, x=x, y=y, hue=hue, col=col,
                       kind="box", showmeans=True, sharey=col is None,
                       height=4, aspect=1.35,
                       **({"palette": PALETTE[:data[hue].nunique()]} if hue else {"color": PALETTE[0]}),
                       meanprops={"marker": "^", "markerfacecolor": TEXT, "markeredgecolor": TEXT})
    grid.set_axis_labels(x, y)
    for ax in grid.axes.flat:
        ax.tick_params(axis="x", labelrotation=45)
    grid.figure.tight_layout()
    return grid
