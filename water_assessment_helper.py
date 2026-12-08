# Combine WQI, water-use screening and safety predictions
import joblib
import numpy as np
import pandas as pd
from pathlib import Path

from wqi_prediction_helper import assess_wqi

BASE_DIR = Path(__file__).resolve().parent

safety_settings = joblib.load(
    BASE_DIR / "safety_model.joblib"
)
safety_model = safety_settings["model"]
anomaly_model = safety_settings["anomaly_model"]
safety_features = safety_settings["features"]
feature_importance = safety_settings["feature_importance"]


def assess_overall_safety(wqi_category, is_safe):
    # Safety predictions take priority over favorable WQI categories.
    favorable = wqi_category in ("Excellent", "Good")
    unfavorable = wqi_category in ("Poor", "Very poor", "Unfit")

    if is_safe == 0:
        return {
            "overall_status": "Unsafe",
            "conflict": favorable,
            "message": (
                "WQI is favorable, but the safety model predicts unsafe water. "
                "Do not consider this water safe for drinking."
                if favorable else
                "The safety model predicts unsafe water. Do not recommend drinking."
            )
        }

    if is_safe is None:
        return {
            "overall_status": "Unknown",
            "conflict": False,
            "message": "Drinking-water safety was not assessed; further testing is required."
        }

    if unfavorable:
        return {
            "overall_status": "Further testing required",
            "conflict": True,
            "message": "Safety prediction is favorable, but WQI indicates poor water quality."
        }

    return {
        "overall_status": "Provisionally acceptable" if favorable else "Further testing required",
        "conflict": False,
        "message": (
            "No adverse model result detected. Laboratory verification is still required."
            if favorable else
            "WQI is unavailable; laboratory verification is required."
        )
    }


def assess_water(sample, explain=False):
    # WQI works with 2 inputs or all 8 inputs
    wqi = assess_wqi(sample)

    # Check safety measurements
    missing = [name for name in safety_features if sample.get(name) is None]
    safety = None
    anomaly = None
    explanation = []

    if missing:
        # Rank missing tests by model importance, not by medical risk
        recommended = sorted(missing, key=lambda name: feature_importance.get(name, 0), reverse=True)
        next_tests = recommended[:5]
    else:
        next_tests = []
        values = {}
        for name in safety_features:
            try:
                value = float(sample[name])
            except (ValueError, TypeError):
                missing.append(name)
                break
            if not np.isfinite(value) or value < 0:
                missing.append(name)
                break
            values[name] = value

        if not missing:
            row = pd.DataFrame([values], columns=safety_features)
            unsafe_probability = float(safety_model.predict_proba(row)[0, 1])
            unsafe = int(unsafe_probability >= 0.5)
            safety = {
                "is_safe": 1 - unsafe,
                "status": "Unsafe" if unsafe else "Safe",
                "unsafe_probability": round(unsafe_probability, 4)
            }
            anomaly = {
                "is_anomaly": bool(anomaly_model.predict(row)[0] == -1),
                "note": "Anomaly is not the same as unsafe water"
            }

            # Optional sample-level SHAP explanation
            if explain:
                try:
                    import shap
                    background = safety_settings["shap_background"]
                    explainer = shap.Explainer(safety_model.predict_proba, background, algorithm="permutation")
                    shap_values = explainer(row)
                    contributions = shap_values.values[0, :, 1]
                    order = np.argsort(np.abs(contributions))[::-1][:5]
                    explanation = [
                        {"feature": safety_features[i], "effect_on_unsafe_probability": round(float(contributions[i]), 4)}
                        for i in order
                    ]
                except Exception as error:
                    explanation = [{"message": "SHAP explanation unavailable: " + str(error)}]

    # Preliminary irrigation screening when EC, sodium, calcium and magnesium exist
    water_use = None
    try:
        ec = float(sample["ec"])
        sodium = float(sample["sodium"])
        calcium = float(sample["calcium"])
        magnesium = float(sample["magnesium"])
        if all(np.isfinite(x) and x >= 0 for x in (ec, sodium, calcium, magnesium)):
            ca_mg = calcium / 20.04 + magnesium / 12.15
            sar = (sodium / 22.99) / np.sqrt(ca_mg / 2) if ca_mg > 0 else None
            water_use = {
                "status": "Partial irrigation screening",
                "ec": ec,
                "sar": round(float(sar), 2) if sar is not None else None,
                "note": "Not a complete irrigation or drinking-water suitability assessment"
            }
    except (KeyError, TypeError, ValueError):
        pass

    overall = assess_overall_safety(
        wqi.get("wqi_category"), safety["is_safe"] if safety is not None else None
    )

    return {
        "overall_assessment": overall,
        "wqi": wqi.get("wqi"),
        "wqi_category": wqi.get("wqi_category"),
        "wqi_method": wqi.get("method"),
        "wqi_message": wqi.get("message"),
        "water_use": water_use,
        "safety": safety,
        "anomaly": anomaly,
        "missing_safety_inputs": missing,
        "recommended_next_tests": next_tests,
        "recommendation_note": "Ranked by model importance only; not a health-risk or cost-based priority" if missing else None,
        "safety_explanation": explanation
    }
