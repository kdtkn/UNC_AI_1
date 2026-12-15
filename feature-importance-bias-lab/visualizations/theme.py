"""Visual identity based on the main project's style.css."""
import streamlit as st
BG = "#190314"
PANEL = "#21091b"
TEXT = "#fff6e9"
MUTED = "#ead8e2"
BORDER = "#805e72"
PALETTE = ["#ff8077", "#d6aff9", "#f5bc8e", "#d96a9b", "#a9b7e8", "#f2d5a5", "#b6d6c9", "#e99cb5"]
DIVERGING = [[0, "#7053B5"], [0.25, "#B49AE8"], [0.5, "#C5A5AD"], [0.75, "#FF9A8D"], [1, "#D94062"]]
SEQUENTIAL = [[0, "#65458C"], [0.25, "#A66AB5"], [0.5, "#E47B9D"], [0.75, "#FFAD8F"], [1, "#E4BC9F"]]

def apply_ui():
    st.markdown("""
    <style>
    .stApp, [data-testid="stAppViewContainer"], [data-testid="stHeader"] {background: #190314; color: #fff6e9;}
    [data-testid="stSidebar"] {background: #120310; border-right: 1px solid #805e72;}
    .stApp h1, .stApp h2, .stApp h3 {color: #fff6e9; font-weight: 750; letter-spacing: -.025em;}
    .stApp a, .lab-kicker {color: #ff8077;}
    .lab-kicker {font-weight: 700; letter-spacing: .12em; font-size: .85rem;}
    [data-testid="stCaptionContainer"] {color: #ead8e2;}
    [data-testid="stMetric"] {background: #21091b; border: 1px solid #805e72; border-radius: 10px; padding: 1rem;}
    [data-testid="stMetricValue"] {color: #ff8077;}
    .stTabs [role="tab"] {color: #ead8e2;}
    .stTabs [aria-selected="true"] {color: #ff8077;}
    .stDownloadButton button {background: #ff8077; color: #190314; border-radius: 12px; font-weight: 700;}
    </style>
    """, unsafe_allow_html=True)
