import joblib

models = [
    "anomaly_model.pkl",
    "safety_model.pkl",
    "wqi_model.pkl"
]

for filename in models:
    print(f"\nChecking {filename}...")

    try:
        data = joblib.load(filename)

        print("Loaded successfully!")
        print("Object type:", type(data))

        if isinstance(data, dict):
            print("Dictionary keys:", list(data.keys()))

            if "model" in data:
                print("Model type:", type(data["model"]))

            if "features" in data:
                print("Features:", data["features"])

        else:
            print("Number of features:",
                  getattr(data, "n_features_in_", "Unknown"))

            print("Feature names:",
                  getattr(data, "feature_names_in_", "Not stored"))

    except Exception as e:
        print("Error:", e)