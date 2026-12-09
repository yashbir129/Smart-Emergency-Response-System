import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
import joblib

# Simple training example for crowd-level classification.
data = pd.DataFrame([
    {"building": "Block A", "hour": 9, "students": 80, "emergency_type": "FIRE", "risk": "LOW"},
    {"building": "Block B", "hour": 13, "students": 180, "emergency_type": "FIRE", "risk": "MEDIUM"},
    {"building": "Library", "hour": 15, "students": 230, "emergency_type": "MEDICAL", "risk": "HIGH"},
    {"building": "Main Gate", "hour": 18, "students": 120, "emergency_type": "SECURITY", "risk": "MEDIUM"},
    {"building": "Block A", "hour": 11, "students": 60, "emergency_type": "GAS_LEAK", "risk": "LOW"},
])

# Encode categorical values
for column in ["building", "emergency_type", "risk"]:
    data[column] = data[column].astype("category").cat.codes

X = data[["building", "hour", "students", "emergency_type"]]
y = data["risk"]

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
model = RandomForestClassifier(n_estimators=50, random_state=42)
model.fit(X_train, y_train)

joblib.dump(model, "model/crowd_model.pkl")
print("Model trained and saved to model/crowd_model.pkl")
