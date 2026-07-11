"""
app.py — Flask application entry point for ProdPulse.
"""

from flask import Flask, request, jsonify, render_template, session
import json
import os

from parser import parse_workbook
from aggregations import compute_all

app = Flask(__name__)
app.secret_key = os.urandom(24)

# In-memory store for parsed workbook (per-process, single user)
_workbook_cache = {}


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/upload", methods=["POST"])
def upload():
    if "file" not in request.files:
        return jsonify({"error": "No file provided"}), 400

    f = request.files["file"]
    if not f.filename:
        return jsonify({"error": "Empty filename"}), 400

    allowed = (".xlsx", ".xls", ".xlsm", ".xlsb")
    if not any(f.filename.lower().endswith(ext) for ext in allowed):
        return jsonify({"error": "Please upload a valid Excel file (.xlsx, .xls, .xlsm)"}), 400

    try:
        file_bytes = f.read()
        workbook = parse_workbook(file_bytes, filename=f.filename)
        # Store in memory (replace any previous)
        _workbook_cache["current"] = workbook
        analytics = compute_all(workbook)
        return jsonify({"ok": True, "data": analytics})
    except Exception as e:
        return jsonify({"error": f"Failed to parse: {str(e)}"}), 500


@app.route("/filter", methods=["POST"])
def apply_filter():
    """Re-compute analytics with new filters applied server-side."""
    if "current" not in _workbook_cache:
        return jsonify({"error": "No workbook loaded"}), 400

    filters = request.get_json(force=True) or {}
    workbook = _workbook_cache["current"]
    try:
        analytics = compute_all(workbook, filters=filters)
        return jsonify({"ok": True, "data": analytics})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/clear", methods=["POST"])
def clear():
    _workbook_cache.pop("current", None)
    return jsonify({"ok": True})


if __name__ == "__main__":
    app.run(debug=True, port=5005)
