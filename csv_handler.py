
import pandas as pd

from database import get_parameter_mapping


# Expected CSV columns for each assessment
CSV_COLUMNS = {
    "WQI": [
        "sample_id",
        "ph",
        "ec",
        "chloride",
        "sulphate",
        "hardness",
        "calcium",
        "magnesium",
        "sodium"
    ],

    "Water Safety": [
        "sample_id",
        "aluminium",
        "ammonia",
        "arsenic",
        "barium",
        "cadmium",
        "chloramine",
        "chromium",
        "copper",
        "flouride",
        "bacteria",
        "viruses",
        "lead",
        "nitrates",
        "nitrites",
        "mercury",
        "perchlorate",
        "radium",
        "selenium",
        "silver",
        "uranium"
    ]
}


def validate_csv(file, assessment_type):

    if assessment_type not in CSV_COLUMNS:
        raise ValueError("Invalid assessment type.")

    # Read uploaded CSV
    try:
        df = pd.read_csv(file)
    except Exception as error:
        raise ValueError(f"Unable to read CSV: {error}")

    # Normalize column names
    df.columns = df.columns.str.strip().str.lower()

    expected_columns = CSV_COLUMNS[assessment_type]

    # Check missing and unexpected columns
    missing = set(expected_columns) - set(df.columns)
    unexpected = set(df.columns) - set(expected_columns)

    if missing:
        raise ValueError(f"Missing columns: {sorted(missing)}")

    if unexpected:
        raise ValueError(f"Unexpected columns: {sorted(unexpected)}")

    # Check empty CSV
    if df.empty:
        raise ValueError("CSV contains no records.")

    # Check sample IDs
    if df["sample_id"].isnull().any():
        raise ValueError("Sample IDs cannot be empty.")

    df["sample_id"] = df["sample_id"].astype(str).str.strip()

    if (df["sample_id"] == "").any():
        raise ValueError("Sample IDs cannot be empty.")

    if df["sample_id"].duplicated().any():
        raise ValueError("Duplicate sample IDs found.")

    # Convert measurement columns to numeric
    measurement_columns = [
        column for column in expected_columns
        if column != "sample_id"
    ]

    for column in measurement_columns:
        df[column] = pd.to_numeric(
            df[column],
            errors="coerce"
        )

    # Reject missing or non-numeric measurements
    if df[measurement_columns].isnull().any().any():
        raise ValueError(
            "Measurements cannot be empty or non-numeric."
        )

    # Reject negative measurements
    if (df[measurement_columns] < 0).any().any():
        raise ValueError("Measurements cannot be negative.")

    # pH must be between 0 and 14
    if assessment_type == "WQI":
        if not df["ph"].between(0, 14).all():
            raise ValueError("pH must be between 0 and 14.")

    # Retrieve parameter IDs from database
    parameter_mapping = get_parameter_mapping(assessment_type)

    if set(measurement_columns) != set(parameter_mapping):
        raise ValueError(
            "CSV columns do not match configured database parameters."
        )

    return df, parameter_mapping
