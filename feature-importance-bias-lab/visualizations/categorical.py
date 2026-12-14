import seaborn as sns

def categorical_box(data, x, y, hue=None, col=None, colors=None):
    """Categorical distributions; separate scales for distinct importance methods."""
    style = {}
    if colors:
        style = {"palette": [colors[i % len(colors)] for i in range(data[hue].nunique())]} if hue else {"color": colors[0]}
    grid = sns.catplot(data=data, x=x, y=y, hue=hue, col=col,
                       kind="box", showmeans=True, sharey=col is None,
                       height=4, aspect=1.35, **style)
    grid.set_axis_labels(x, y)
    for ax in grid.axes.flat:
        ax.tick_params(axis="x", labelrotation=45)
    grid.figure.tight_layout()
    return grid
