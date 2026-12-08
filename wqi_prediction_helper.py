# Predict WQI with 2 inputs or calculate WQI with all 8 inputs
import joblib
import pandas as pd
import numpy as np
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

wqi_settings = joblib.load(
    BASE_DIR / "wqi_model.joblib"
)

# Use the same standards and weights as training
standards = wqi_settings["standards"]
ideals = wqi_settings["ideals"]
weights = wqi_settings["weights"]


def assess_wqi(sample):
    required = ["ph", "ec", "chloride", "sulphate", "hardness", "calcium", "magnesium", "sodium"]
    missing_basic = [name for name in ["ph", "ec"] if sample.get(name) is None]

    if missing_basic:
        return {"wqi": None, "wqi_category": None, "method": None,
                "message": "Missing required inputs: " + ", ".join(missing_basic)}

    values = {}
    for name in required:
        value = sample.get(name)
        if value is not None:
            try:
                value = float(value)
            except (TypeError, ValueError):
                return {"wqi": None, "wqi_category": None, "method": None,
                        "message": "Invalid input: " + name}
            if not np.isfinite(value) or (name != "ph" and value < 0) or (name == "ph" and not 0 <= value <= 14):
                return {"wqi": None, "wqi_category": None, "method": None,
                        "message": "Invalid input: " + name}
            values[name] = value

    if all(name in values for name in required):
        values["tds"] = values["ec"] * wqi_settings["tds_factor"]
        wqi = 0.0
        for name in standards:
            quality = 100 * abs(values[name] - ideals[name]) / (standards[name] - ideals[name])
            wqi += quality * weights[name]
        method = "calculated"
    else:
        row = pd.DataFrame([{"ec": values["ec"], "ph": values["ph"]}], columns=wqi_settings["features"])
        wqi = float(wqi_settings["model"].predict(row)[0])
        method = "predicted"

    # Match pd.cut(..., right=False) used in the training notebook
    if wqi < 50:
        category = "Excellent"
    elif wqi < 100:
        category = "Good"
    elif wqi < 200:
        category = "Poor"
    elif wqi < 300:
        category = "Very poor"
    else:
        category = "Unfit"

    return {"wqi": round(float(wqi), 2), "wqi_category": category, "method": method}


