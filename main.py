import os
from dotenv import load_dotenv
from storage import upload_csv_to_storage, delete_storage_file
load_dotenv()
from pathlib import Path
from datetime import date
import shutil
import uuid
import json

from fastapi.middleware.cors import CORSMiddleware

from fastapi import (
    FastAPI,
    UploadFile,
    File,
    Form,
    HTTPException,
    Query
)

from pydantic import BaseModel, Field, ConfigDict

from water_assessment_helper import assess_water
from database import get_db_connection
from csv_handler import validate_csv


app = FastAPI(title="Aqua Insight - Water Quality API")

FRONTEND_ORIGINS = [
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://YOUR-FRONTEND.vercel.app"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MODEL_VERSION = "aqua-insight-v1"


# --------------------------------------------------
# WATER QUALITY INPUT MODEL
# --------------------------------------------------

class WaterInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    # WQI parameters
    ph: float | None = Field(default=None, ge=0, le=14)
    ec: float | None = Field(default=None, ge=0)
    chloride: float | None = Field(default=None, ge=0)
    sulphate: float | None = Field(default=None, ge=0)
    hardness: float | None = Field(default=None, ge=0)
    calcium: float | None = Field(default=None, ge=0)
    magnesium: float | None = Field(default=None, ge=0)
    sodium: float | None = Field(default=None, ge=0)

    # Water Safety parameters
    aluminium: float | None = Field(default=None, ge=0)
    ammonia: float | None = Field(default=None, ge=0)
    arsenic: float | None = Field(default=None, ge=0)
    barium: float | None = Field(default=None, ge=0)
    cadmium: float | None = Field(default=None, ge=0)
    chloramine: float | None = Field(default=None, ge=0)
    chromium: float | None = Field(default=None, ge=0)
    copper: float | None = Field(default=None, ge=0)
    flouride: float | None = Field(default=None, ge=0)
    bacteria: float | None = Field(default=None, ge=0)
    viruses: float | None = Field(default=None, ge=0)
    lead: float | None = Field(default=None, ge=0)
    nitrates: float | None = Field(default=None, ge=0)
    nitrites: float | None = Field(default=None, ge=0)
    mercury: float | None = Field(default=None, ge=0)
    perchlorate: float | None = Field(default=None, ge=0)
    radium: float | None = Field(default=None, ge=0)
    selenium: float | None = Field(default=None, ge=0)
    silver: float | None = Field(default=None, ge=0)
    uranium: float | None = Field(default=None, ge=0)


# --------------------------------------------------
# HOME
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "message": "Aqua Insight Water Quality API is running"
    }


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.get("/health")
def health():
    return {
        "status": "ok",
        "models_loaded": ["wqi", "safety", "anomaly"],
        "metadata_loaded": True
    }


# --------------------------------------------------
# DASHBOARD SUMMARY
# --------------------------------------------------

@app.get("/dashboard/summary")
def dashboard_summary():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT
                (SELECT COUNT(*)
                 FROM water_plants) AS total_plants,

                (SELECT COUNT(*)
                 FROM water_samples) AS total_samples,

                (SELECT COUNT(DISTINCT sample_id)
                 FROM analysis_results) AS assessed_samples,

                (SELECT COUNT(DISTINCT sample_id)
                 FROM analysis_results
                 WHERE safety_status = 'Safe') AS safe_samples,

                (SELECT COUNT(DISTINCT sample_id)
                 FROM analysis_results
                 WHERE safety_status = 'Unsafe') AS unsafe_samples,

                (SELECT COUNT(*)
                 FROM alerts
                 WHERE status = 'Open') AS open_alerts,

                (SELECT COUNT(DISTINCT district_id)
                 FROM water_plants) AS monitored_districts,

                (SELECT COUNT(*)
                 FROM districts) AS total_districts
            """
        )

        summary = cursor.fetchone()

        if summary is None:
            raise HTTPException(
                status_code=500,
                detail="Unable to retrieve dashboard summary."
            )

        # Convert database values to standard JSON integers.
        return {
            key: int(value or 0)
            for key, value in summary.items()
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Dashboard summary failed: {str(error)}"
        )

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()



# --------------------------------------------------
# DASHBOARD WQI TREND
# --------------------------------------------------

@app.get("/dashboard/wqi-trend")
def dashboard_wqi_trend(
    limit: int = Query(default=100, ge=1, le=500)
):
    """Return saved WQI assessments in chronological order for the dashboard chart."""
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT
                ws.sample_id,
                ws.source_sample_code,
                ws.sample_date,
                ar.wqi_score
            FROM analysis_results AS ar
            INNER JOIN water_samples AS ws
                ON ar.sample_id = ws.sample_id
            WHERE ar.wqi_score IS NOT NULL
            ORDER BY ws.sample_date ASC, ws.sample_id ASC
            LIMIT %s
            """,
            (limit,)
        )

        rows = cursor.fetchall()
        records = [
            {
                "sample_id": int(row["sample_id"]),
                "sample_code": row["source_sample_code"],
                "sample_date": row["sample_date"].isoformat()
                    if row["sample_date"] else None,
                "wqi_score": float(row["wqi_score"])
            }
            for row in rows
        ]

        return {
            "total": len(records),
            "records": records
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Unable to retrieve WQI trend: {str(error)}"
        )

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# --------------------------------------------------
# RECENT SAMPLES
# --------------------------------------------------

@app.get("/samples/recent")
def get_recent_samples(
    limit: int = Query(default=10, ge=1, le=100)
):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT
                ws.sample_id,
                ws.source_sample_code,
                ws.sample_date,
                wp.plant_name,
                d.district_name,
                ar.wqi_score,
                ar.safety_status,
                ar.assessed_at
            FROM water_samples AS ws
            JOIN water_plants AS wp
                ON ws.source_plant_code = wp.plant_code
            JOIN districts AS d
                ON wp.district_id = d.district_id
            LEFT JOIN analysis_results AS ar
                ON ws.sample_id = ar.sample_id
            ORDER BY
                ws.sample_date DESC,
                ws.sample_id DESC
            LIMIT %s
            """,
            (limit,)
        )

        samples = cursor.fetchall()

        return {
            "total": len(samples),
            "samples": _json_rows(samples)
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Unable to retrieve recent samples: {str(error)}"
        )

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()


# --------------------------------------------------
# ALERTS
# --------------------------------------------------

@app.get("/alerts")
def get_alerts(
    status: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200)
):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        query = """
            SELECT
                al.alert_id,
                al.alert_title,
                al.description,
                al.severity,
                al.status,
                al.created_at,
                wp.plant_name,
                d.district_name
            FROM alerts AS al
            JOIN water_plants AS wp
                ON al.plant_id = wp.plant_id
            JOIN districts AS d
                ON wp.district_id = d.district_id
        """

        parameters = []

        if status:
            query += " WHERE al.status = %s"
            parameters.append(status)

        query += " ORDER BY al.created_at DESC, al.alert_id DESC LIMIT %s"
        parameters.append(limit)

        cursor.execute(query, tuple(parameters))
        alerts = cursor.fetchall()

        return {
            "total": len(alerts),
            "alerts": _json_rows(alerts)
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Unable to retrieve alerts: {str(error)}"
        )

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()


# --------------------------------------------------
# CREATE ALERT
# --------------------------------------------------

class AlertCreate(BaseModel):
    plant_id: int = Field(gt=0)
    alert_title: str = Field(min_length=3, max_length=200)
    description: str | None = None
    severity: str


@app.post("/alerts", status_code=201)
def create_alert(data: AlertCreate):
    allowed_severities = {"Low", "Medium", "High", "Critical"}
    title = data.alert_title.strip()
    description = data.description.strip() if data.description else None

    if len(title) < 3:
        raise HTTPException(
            status_code=400,
            detail="Alert title must contain at least 3 non-space characters."
        )

    if data.severity not in allowed_severities:
        raise HTTPException(
            status_code=400,
            detail="Invalid severity. Choose Low, Medium, High, or Critical."
        )

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            "SELECT plant_id FROM water_plants WHERE plant_id = %s",
            (data.plant_id,)
        )
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Selected water plant was not found.")

        cursor.execute(
            """
            INSERT INTO alerts (plant_id, alert_title, description, severity, status)
            VALUES (%s, %s, %s, %s, 'Open')
            """,
            (data.plant_id, title, description, data.severity)
        )
        alert_id = cursor.lastrowid

        # user_id is nullable in the current schema; authentication is not
        # wired into this portal action yet, so record the event without inventing a user.
        cursor.execute(
            """
            INSERT INTO audit_logs (user_id, action, target_type, target_id, outcome)
            VALUES (%s, %s, %s, %s, %s)
            """,
            (None, "CREATE_ALERT", "Alert", alert_id, "Success")
        )

        cursor.execute(
            """
            SELECT al.alert_id, al.alert_title, al.description, al.severity,
                   al.status, al.created_at, wp.plant_name, d.district_name
            FROM alerts AS al
            JOIN water_plants AS wp ON al.plant_id = wp.plant_id
            JOIN districts AS d ON wp.district_id = d.district_id
            WHERE al.alert_id = %s
            """,
            (alert_id,)
        )
        created_alert = cursor.fetchone()
        connection.commit()

        return {
            "message": "Alert created successfully.",
            "alert": _json_rows([created_alert])[0]
        }

    except HTTPException:
        if connection:
            connection.rollback()
        raise

    except Exception as error:
        if connection:
            connection.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Unable to create alert: {str(error)}"
        )

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# --------------------------------------------------
# UPDATE ALERT STATUS
# --------------------------------------------------

class AlertStatusUpdate(BaseModel):
    status: str


@app.patch("/alerts/{alert_id}/status")
def update_alert_status(
    alert_id: int,
    data: AlertStatusUpdate
):
    allowed_statuses = {
        "Open",
        "Acknowledged",
        "Resolved"
    }

    if data.status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail=(
                "Invalid status. Choose Open, "
                "Acknowledged, or Resolved."
            )
        )

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT alert_id, status
            FROM alerts
            WHERE alert_id = %s
            FOR UPDATE
            """,
            (alert_id,)
        )

        alert = cursor.fetchone()

        if not alert:
            raise HTTPException(
                status_code=404,
                detail="Alert not found."
            )

        previous_status = alert["status"]

        cursor.execute(
            """
            UPDATE alerts
            SET status = %s
            WHERE alert_id = %s
            """,
            (data.status, alert_id)
        )

        if previous_status != data.status:
            cursor.execute(
                """
                INSERT INTO audit_logs
                    (user_id, action, target_type, target_id, outcome)
                VALUES (%s, %s, %s, %s, %s)
                """,
                (None, f"UPDATE_ALERT_STATUS:{previous_status}->{data.status}",
                 "Alert", alert_id, "Success")
            )

        connection.commit()

        return {
            "message": "Alert status updated successfully.",
            "alert_id": alert_id,
            "status": data.status
        }

    except HTTPException:
        if connection:
            connection.rollback()
        raise

    except Exception as error:
        if connection:
            connection.rollback()

        raise HTTPException(
            status_code=500,
            detail=f"Unable to update alert status: {str(error)}"
        )

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()



# --------------------------------------------------
# DATABASE-BACKED PORTAL ENDPOINTS
# --------------------------------------------------

def _json_value(value):
    from decimal import Decimal
    from datetime import date, datetime
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    return value


def _json_rows(rows):
    return [{key: _json_value(value) for key, value in row.items()} for row in rows]


@app.get("/plants")
def get_plants():
    connection = cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute("""
            SELECT wp.plant_id, wp.plant_code, wp.plant_name, wp.plant_type,
                   wp.capacity_mld, wp.location, wp.latitude, wp.longitude,
                   d.district_id, d.district_name
            FROM water_plants wp
            JOIN districts d ON d.district_id = wp.district_id
            ORDER BY d.district_name, wp.plant_name
        """)
        rows = _json_rows(cursor.fetchall())
        return {"total": len(rows), "plants": rows}
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Unable to retrieve plants: {error}")
    finally:
        if cursor: cursor.close()
        if connection: connection.close()


@app.get("/districts")
def get_districts():
    connection = cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute("""
            SELECT
                d.district_id,
                d.district_name,

                COUNT(DISTINCT wp.plant_id) AS plant_count,
                COUNT(DISTINCT ws.sample_id) AS sample_count,

                COUNT(DISTINCT CASE
                    WHEN ar.safety_status = 'Safe'
                    THEN ws.sample_id
                END) AS safe_samples,

                COUNT(DISTINCT CASE
                    WHEN ar.safety_status = 'Unsafe'
                    THEN ws.sample_id
                END) AS unsafe_samples,

                COUNT(DISTINCT CASE
                    WHEN ar.wqi_score IS NOT NULL
                    OR ar.safety_status IS NOT NULL
                    THEN ws.sample_id
                END) AS assessed_samples,

                ROUND(AVG(ar.wqi_score), 2) AS average_wqi

            FROM districts d

            LEFT JOIN water_plants wp
                ON wp.district_id = d.district_id

            LEFT JOIN water_samples ws
                ON ws.source_plant_code = wp.plant_code

            LEFT JOIN (
                SELECT ar1.*
                FROM analysis_results ar1
                INNER JOIN (
                    SELECT sample_id, MAX(result_id) AS latest_result_id
                    FROM analysis_results
                    GROUP BY sample_id
                ) latest
                ON ar1.result_id = latest.latest_result_id
            ) ar
                ON ar.sample_id = ws.sample_id

            GROUP BY d.district_id, d.district_name
            ORDER BY d.district_name
        """)
        rows = _json_rows(cursor.fetchall())
        return {"total": len(rows), "districts": rows}
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Unable to retrieve districts: {error}")
    finally:
        if cursor: cursor.close()
        if connection: connection.close()


@app.get("/samples")
def get_samples(limit: int = Query(default=500, ge=1, le=2000),
                district: str | None = Query(default=None),
                plant_id: int | None = Query(default=None),
                safety: str | None = Query(default=None),
                assessment_type: str | None = Query(default=None)):
    connection = cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)
        sql = """
            SELECT ws.sample_id, ws.source_sample_code, ws.sample_date,
                   ws.location, ws.latitude, ws.longitude,
                   wp.plant_id, wp.plant_code, wp.plant_name,
                   d.district_id, d.district_name,
                   du.assessment_type,
                   ar.result_id, ar.wqi_score, ar.safety_status,
                   ar.usage_predictions, ar.assessed_at,
                   CASE WHEN EXISTS (SELECT 1 FROM anomalies an WHERE an.result_id=ar.result_id)
                        THEN 1 ELSE 0 END AS has_anomaly
            FROM water_samples ws
            JOIN water_plants wp ON wp.plant_code=ws.source_plant_code
            JOIN districts d ON d.district_id=wp.district_id
            LEFT JOIN dataset_uploads du ON du.upload_id=ws.upload_id
            LEFT JOIN analysis_results ar ON ar.sample_id=ws.sample_id
            WHERE 1=1
        """
        params=[]
        if district:
            sql += " AND d.district_name=%s"; params.append(district)
        if plant_id:
            sql += " AND wp.plant_id=%s"; params.append(plant_id)
        if safety:
            sql += " AND ar.safety_status=%s"; params.append(safety)
        if assessment_type:
            sql += " AND du.assessment_type=%s"; params.append(assessment_type)
        sql += " ORDER BY ws.sample_date DESC, ws.sample_id DESC LIMIT %s"; params.append(limit)
        cursor.execute(sql, tuple(params))
        rows = _json_rows(cursor.fetchall())
        return {"total": len(rows), "samples": rows}
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Unable to retrieve samples: {error}")
    finally:
        if cursor: cursor.close()
        if connection: connection.close()


@app.get("/samples/{sample_id}")
def get_sample_detail(sample_id: int):
    connection = cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute("""
            SELECT ws.sample_id, ws.source_sample_code, ws.sample_date, ws.location,
                   wp.plant_name, d.district_name, du.assessment_type,
                   ar.result_id, ar.wqi_score, ar.safety_status, ar.usage_predictions,
                   ar.model_version, ar.assessed_at
            FROM water_samples ws
            JOIN water_plants wp ON wp.plant_code=ws.source_plant_code
            JOIN districts d ON d.district_id=wp.district_id
            LEFT JOIN dataset_uploads du ON du.upload_id=ws.upload_id
            LEFT JOIN analysis_results ar ON ar.sample_id=ws.sample_id
            WHERE ws.sample_id=%s
        """, (sample_id,))
        sample=cursor.fetchone()
        if not sample: raise HTTPException(status_code=404, detail="Sample not found")
        cursor.execute("""
            SELECT p.parameter_name, p.parameter_code, p.unit, sm.measured_value
            FROM sample_measurements sm JOIN parameters p ON p.parameter_id=sm.parameter_id
            WHERE sm.sample_id=%s ORDER BY p.parameter_id
        """, (sample_id,))
        measurements=_json_rows(cursor.fetchall())
        cursor.execute("SELECT severity, reason, review_status FROM anomalies WHERE result_id=%s", (sample.get("result_id"),))
        anomalies=_json_rows(cursor.fetchall()) if sample.get("result_id") else []
        return {"sample": _json_rows([sample])[0], "measurements": measurements, "anomalies": anomalies}
    except HTTPException: raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Unable to retrieve sample detail: {error}")
    finally:
        if cursor: cursor.close()
        if connection: connection.close()



@app.get("/plants/{plant_id}/history")
def get_plant_history(plant_id: int):
    """Return a plant profile, its chronological sample/assessment history,
    parameter measurements, anomaly reviews and plant-linked alerts."""
    connection = cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                wp.plant_id,
                wp.plant_code,
                wp.plant_name,
                wp.plant_type,
                wp.capacity_mld,
                wp.location,
                wp.latitude,
                wp.longitude,
                d.district_id,
                d.district_name
            FROM water_plants wp
            JOIN districts d ON d.district_id = wp.district_id
            WHERE wp.plant_id = %s
        """, (plant_id,))
        plant = cursor.fetchone()

        if not plant:
            raise HTTPException(status_code=404, detail="Water plant not found.")

        cursor.execute("""
            SELECT
                ws.sample_id,
                ws.source_sample_code,
                ws.sample_date,
                ws.location AS sample_location,
                ws.latitude AS sample_latitude,
                ws.longitude AS sample_longitude,
                du.upload_id,
                du.file_name,
                du.assessment_type,
                du.upload_status,
                ar.result_id,
                ar.model_version,
                ar.wqi_score,
                ar.safety_status,
                ar.confidence_score,
                ar.usage_predictions,
                ar.assessed_at
            FROM water_samples ws
            LEFT JOIN dataset_uploads du
                ON du.upload_id = ws.upload_id
            LEFT JOIN (
                SELECT ar1.*
                FROM analysis_results ar1
                INNER JOIN (
                    SELECT sample_id, MAX(result_id) AS latest_result_id
                    FROM analysis_results
                    GROUP BY sample_id
                ) latest
                    ON latest.latest_result_id = ar1.result_id
            ) ar
                ON ar.sample_id = ws.sample_id
            WHERE ws.source_plant_code = %s
            ORDER BY ws.sample_date DESC, ws.sample_id DESC
        """, (plant["plant_code"],))
        samples = _json_rows(cursor.fetchall())

        if samples:
            sample_ids = [int(row["sample_id"]) for row in samples]
            placeholders = ", ".join(["%s"] * len(sample_ids))
            cursor.execute(f"""
                SELECT
                    sm.sample_id,
                    p.parameter_name,
                    p.parameter_code,
                    p.unit,
                    sm.measured_value,
                    sm.measured_at
                FROM sample_measurements sm
                JOIN parameters p ON p.parameter_id = sm.parameter_id
                WHERE sm.sample_id IN ({placeholders})
                ORDER BY sm.sample_id, p.parameter_id
            """, tuple(sample_ids))
            measurement_rows = _json_rows(cursor.fetchall())

            cursor.execute(f"""
                SELECT
                    an.result_id,
                    an.severity,
                    an.reason,
                    an.review_status
                FROM anomalies an
                WHERE an.result_id IN (
                    SELECT ar.result_id
                    FROM analysis_results ar
                    WHERE ar.sample_id IN ({placeholders})
                )
                ORDER BY an.result_id DESC
            """, tuple(sample_ids))
            anomaly_rows = _json_rows(cursor.fetchall())
        else:
            measurement_rows = []
            anomaly_rows = []

        cursor.execute("""
            SELECT
                alert_id,
                alert_title,
                description,
                severity,
                status,
                created_at
            FROM alerts
            WHERE plant_id = %s
            ORDER BY created_at DESC, alert_id DESC
        """, (plant_id,))
        alerts = _json_rows(cursor.fetchall())

        measurements_by_sample = {}
        for row in measurement_rows:
            measurements_by_sample.setdefault(str(row["sample_id"]), []).append({
                "parameter_name": row["parameter_name"],
                "parameter_code": row["parameter_code"],
                "unit": row["unit"],
                "measured_value": row["measured_value"],
                "measured_at": row["measured_at"],
            })

        anomalies_by_result = {}
        for row in anomaly_rows:
            anomalies_by_result.setdefault(str(row["result_id"]), []).append({
                "severity": row["severity"],
                "reason": row["reason"],
                "review_status": row["review_status"],
            })

        for sample in samples:
            sample["measurements"] = measurements_by_sample.get(str(sample["sample_id"]), [])
            sample["anomalies"] = anomalies_by_result.get(str(sample["result_id"]), []) if sample["result_id"] else []

        wqi_values = [
            float(row["wqi_score"])
            for row in samples
            if row["wqi_score"] is not None
        ]
        safety_assessed = [row for row in samples if row["safety_status"] in ("Safe", "Unsafe")]

        summary = {
            "total_samples": len(samples),
            "assessed_samples": sum(
                1 for row in samples
                if row["wqi_score"] is not None or row["safety_status"] is not None
            ),
            "average_wqi": round(sum(wqi_values) / len(wqi_values), 2) if wqi_values else None,
            "safe_samples": sum(1 for row in safety_assessed if row["safety_status"] == "Safe"),
            "unsafe_samples": sum(1 for row in safety_assessed if row["safety_status"] == "Unsafe"),
            "open_alerts": sum(1 for row in alerts if row["status"] == "Open"),
        }

        return {
            "plant": _json_rows([plant])[0],
            "summary": summary,
            "samples": samples,
            "alerts": alerts,
        }

    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Unable to retrieve plant history: {error}"
        )
    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


@app.get("/map/config")
def get_map_config():
    return {
        "google_maps_api_key": os.getenv("GOOGLE_MAPS_API_KEY", "")
    }


@app.get("/map/plants")
def get_map_plants():
    connection = cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                wp.plant_id,
                wp.plant_code,
                wp.plant_name,
                wp.plant_type,
                wp.capacity_mld,
                wp.location,
                wp.latitude,
                wp.longitude,
                d.district_id,
                d.district_name
            FROM water_plants wp
            JOIN districts d ON d.district_id = wp.district_id
            ORDER BY d.district_name, wp.plant_name
        """)

        rows = _json_rows(cursor.fetchall())

        located = sum(
            1 for plant in rows
            if plant["latitude"] is not None
            and plant["longitude"] is not None
        )

        return {
            "total": len(rows),
            "located": located,
            "plants": rows
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Unable to retrieve plant map data: {error}"
        )

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


@app.get("/trends/summary")
def get_trends_summary():
    connection = cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # Common query: latest WQI result for each sample.
        # Synthetic test samples are excluded.
        base_query = """
            FROM water_samples ws
            JOIN water_plants wp
                ON wp.plant_code = ws.source_plant_code
            JOIN districts d
                ON d.district_id = wp.district_id
            JOIN (
                SELECT sample_id, MAX(result_id) AS latest_result_id
                FROM analysis_results
                GROUP BY sample_id
            ) latest
                ON latest.sample_id = ws.sample_id
            JOIN analysis_results ar
                ON ar.result_id = latest.latest_result_id
            WHERE ar.wqi_score IS NOT NULL
              AND LEFT(ws.source_sample_code, 10) <> 'SYNTHETIC_'
        """

        # 1. Overall WQI summary
        cursor.execute("""
            SELECT
                COUNT(*) AS assessed_samples,
                ROUND(AVG(ar.wqi_score), 2) AS average_wqi
        """ + base_query)

        summary = cursor.fetchone() or {}

        # 2. Monthly WQI trend
        cursor.execute("""
            SELECT
                DATE_FORMAT(ws.sample_date, '%Y-%m') AS period,
                ROUND(AVG(ar.wqi_score), 2) AS average_wqi,
                COUNT(*) AS sample_count
        """ + base_query + """
            GROUP BY DATE_FORMAT(ws.sample_date, '%Y-%m')
            ORDER BY period
        """)

        wqi_by_month = _json_rows(cursor.fetchall())

        # 3. District-wise WQI comparison
        cursor.execute("""
            SELECT
                d.district_id,
                d.district_name,
                ROUND(AVG(ar.wqi_score), 2) AS average_wqi,
                COUNT(*) AS sample_count
        """ + base_query + """
            GROUP BY d.district_id, d.district_name
            ORDER BY average_wqi DESC
        """)

        district_comparison = _json_rows(cursor.fetchall())

        # 4. Plant-wise WQI comparison
        cursor.execute("""
            SELECT
                wp.plant_id,
                wp.plant_name,
                d.district_name,
                ROUND(AVG(ar.wqi_score), 2) AS average_wqi,
                COUNT(*) AS sample_count
        """ + base_query + """
            GROUP BY
                wp.plant_id,
                wp.plant_name,
                d.district_name
            ORDER BY average_wqi DESC
        """)

        plant_comparison = _json_rows(cursor.fetchall())

        return {
            "summary": _json_rows([summary])[0],
            "wqi_by_month": wqi_by_month,
            "district_comparison": district_comparison,
            "plant_comparison": plant_comparison
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Unable to retrieve trends: {error}"
        )

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


@app.get("/trends/district/{district_id}")
def get_district_wqi_trend(district_id: int):
    """Return monthly WQI trend and summary for one selected district."""
    connection = cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            "SELECT district_id, district_name FROM districts WHERE district_id = %s",
            (district_id,)
        )
        district = cursor.fetchone()

        if not district:
            raise HTTPException(status_code=404, detail="District not found.")

        base_query = """
            FROM water_samples ws
            JOIN water_plants wp
                ON wp.plant_code = ws.source_plant_code
            JOIN districts d
                ON d.district_id = wp.district_id
            JOIN (
                SELECT sample_id, MAX(result_id) AS latest_result_id
                FROM analysis_results
                GROUP BY sample_id
            ) latest
                ON latest.sample_id = ws.sample_id
            JOIN analysis_results ar
                ON ar.result_id = latest.latest_result_id
            WHERE ar.wqi_score IS NOT NULL
              AND LEFT(ws.source_sample_code, 10) <> 'SYNTHETIC_'
              AND d.district_id = %s
        """

        cursor.execute(
            """
            SELECT
                COUNT(*) AS assessed_samples,
                ROUND(AVG(ar.wqi_score), 2) AS average_wqi
            """ + base_query,
            (district_id,)
        )
        summary = cursor.fetchone() or {}

        cursor.execute(
            """
            SELECT
                DATE_FORMAT(ws.sample_date, '%Y-%m') AS period,
                ROUND(AVG(ar.wqi_score), 2) AS average_wqi,
                COUNT(*) AS sample_count
            """ + base_query + """
            GROUP BY DATE_FORMAT(ws.sample_date, '%Y-%m')
            ORDER BY period
            """,
            (district_id,)
        )
        monthly = _json_rows(cursor.fetchall())

        return {
            "district": {
                "district_id": int(district["district_id"]),
                "district_name": district["district_name"]
            },
            "summary": _json_rows([summary])[0],
            "wqi_by_month": monthly
        }

    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Unable to retrieve district WQI trend: {error}"
        )
    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()



@app.get("/audits")
def get_audits(limit: int = Query(default=200, ge=1, le=1000)):
    """Read the audit table without assuming a specific optional column layout."""
    connection=cursor=None
    try:
        connection=get_db_connection(); cursor=connection.cursor(dictionary=True)
        cursor.execute("SHOW COLUMNS FROM audit_logs")
        columns=[row["Field"] for row in cursor.fetchall()]
        if not columns: return {"total":0,"audits":[]}
        order_col=next((c for c in ("created_at","logged_at","timestamp","audit_id","log_id") if c in columns), columns[0])
        cursor.execute(f"SELECT * FROM audit_logs ORDER BY `{order_col}` DESC LIMIT %s", (limit,))
        rows=_json_rows(cursor.fetchall())
        # Resolve alert and assignment references so the audit trail is readable,
        # not just a list of numeric target IDs.
        for row in rows:
            row["target_details"] = None
            if row.get("target_type") == "Alert" and row.get("target_id"):
                cursor.execute("SELECT alert_title FROM alerts WHERE alert_id=%s", (row["target_id"],))
                target_row = cursor.fetchone()
                if target_row:
                    row["target_details"] = target_row.get("alert_title")
            elif row.get("target_type") == "Audit Assignment" and row.get("target_id"):
                cursor.execute("SELECT audit_title, target_type, target_id FROM audit_assignments WHERE assignment_id=%s", (row["target_id"],))
                target_row = cursor.fetchone()
                if target_row:
                    row["target_details"] = f"{target_row['audit_title']} ({target_row['target_type']} #{target_row['target_id']})"
        display_columns = columns + (["target_details"] if "target_details" not in columns else [])
        return {"total":len(rows),"audits":rows,"columns":display_columns}
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Unable to retrieve audit history: {error}")
    finally:
        if cursor: cursor.close()
        if connection: connection.close()


# --------------------------------------------------
# AUDIT ASSIGNMENTS (alert-linked or plant-wide)
# --------------------------------------------------

def ensure_audit_assignments_table(cursor):
    """Create the assignment register on first use; existing project tables remain untouched."""
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS audit_assignments (
            assignment_id INT NOT NULL AUTO_INCREMENT,
            audit_title VARCHAR(200) NOT NULL,
            target_type VARCHAR(20) NOT NULL,
            target_id INT NOT NULL,
            assigned_to INT NOT NULL,
            created_by INT DEFAULT NULL,
            notes TEXT DEFAULT NULL,
            due_date DATE DEFAULT NULL,
            status VARCHAR(30) NOT NULL DEFAULT 'Assigned',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (assignment_id),
            KEY idx_audit_target (target_type, target_id),
            KEY idx_audit_assigned_to (assigned_to),
            CONSTRAINT fk_audit_assignment_user FOREIGN KEY (assigned_to) REFERENCES users(user_id),
            CONSTRAINT fk_audit_assignment_creator FOREIGN KEY (created_by) REFERENCES users(user_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """)


@app.get("/audit-options")
def get_audit_options():
    connection = cursor = None
    try:
        connection = get_db_connection(); cursor = connection.cursor(dictionary=True)
        cursor.execute("SELECT plant_id, plant_name FROM water_plants ORDER BY plant_name")
        plants = _json_rows(cursor.fetchall())
        cursor.execute("""SELECT al.alert_id, al.alert_title, wp.plant_name
                          FROM alerts al JOIN water_plants wp ON wp.plant_id=al.plant_id
                          ORDER BY al.created_at DESC, al.alert_id DESC LIMIT 300""")
        alerts = _json_rows(cursor.fetchall())
        cursor.execute("SELECT user_id, full_name, role FROM users WHERE status='Active' ORDER BY full_name")
        users = _json_rows(cursor.fetchall())
        return {"plants": plants, "alerts": alerts, "users": users}
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Unable to load audit assignment options: {error}")
    finally:
        if cursor: cursor.close()
        if connection: connection.close()


class AuditAssignmentCreate(BaseModel):
    audit_title: str = Field(min_length=3, max_length=200)
    target_type: str
    target_id: int = Field(gt=0)
    assigned_to: int = Field(gt=0)
    notes: str | None = None
    due_date: date | None = None


@app.get("/audit-assignments")
def get_audit_assignments(limit: int = Query(default=300, ge=1, le=1000)):
    connection = cursor = None
    try:
        connection = get_db_connection(); cursor = connection.cursor(dictionary=True)
        ensure_audit_assignments_table(cursor)
        connection.commit()
        cursor.execute("""SELECT aa.assignment_id, aa.audit_title, aa.target_type, aa.target_id,
                          aa.assigned_to, u.full_name AS assigned_to_name, u.role AS assigned_to_role,
                          aa.created_by, aa.notes, aa.due_date, aa.status, aa.created_at,
                          CASE WHEN aa.target_type='Alert' THEN al.alert_title ELSE wp.plant_name END AS target_name,
                          CASE WHEN aa.target_type='Alert' THEN awp.plant_name ELSE wp.plant_name END AS plant_name
                          FROM audit_assignments aa
                          JOIN users u ON u.user_id=aa.assigned_to
                          LEFT JOIN alerts al ON aa.target_type='Alert' AND al.alert_id=aa.target_id
                          LEFT JOIN water_plants awp ON awp.plant_id=al.plant_id
                          LEFT JOIN water_plants wp ON aa.target_type='Water Plant' AND wp.plant_id=aa.target_id
                          ORDER BY aa.created_at DESC, aa.assignment_id DESC LIMIT %s""", (limit,))
        rows = _json_rows(cursor.fetchall())
        return {"total": len(rows), "assignments": rows}
    except Exception as error:
        if connection: connection.rollback()
        raise HTTPException(status_code=500, detail=f"Unable to retrieve audit assignments: {error}")
    finally:
        if cursor: cursor.close()
        if connection: connection.close()


@app.post("/audit-assignments", status_code=201)
def create_audit_assignment(data: AuditAssignmentCreate):
    target_type = data.target_type.strip()
    if target_type not in {"Alert", "Water Plant"}:
        raise HTTPException(status_code=400, detail="Audit target must be Alert or Water Plant.")
    title = data.audit_title.strip()
    if len(title) < 3:
        raise HTTPException(status_code=400, detail="Audit title must contain at least 3 characters.")
    connection = cursor = None
    try:
        connection = get_db_connection(); cursor = connection.cursor(dictionary=True)
        ensure_audit_assignments_table(cursor)
        cursor.execute("SELECT user_id FROM users WHERE user_id=%s AND status='Active'", (data.assigned_to,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Selected officer was not found or is inactive.")
        if target_type == "Alert":
            cursor.execute("SELECT alert_id FROM alerts WHERE alert_id=%s", (data.target_id,))
        else:
            cursor.execute("SELECT plant_id FROM water_plants WHERE plant_id=%s", (data.target_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail=f"Selected {target_type.lower()} was not found.")
        cursor.execute("""INSERT INTO audit_assignments
            (audit_title, target_type, target_id, assigned_to, created_by, notes, due_date, status)
            VALUES (%s,%s,%s,%s,%s,%s,%s,'Assigned')""",
            (title, target_type, data.target_id, data.assigned_to, 1,
             data.notes.strip() if data.notes else None, data.due_date))
        assignment_id = cursor.lastrowid
        cursor.execute("""INSERT INTO audit_logs (user_id, action, target_type, target_id, outcome)
            VALUES (%s,'ASSIGN_AUDIT','Audit Assignment',%s,'Success')""", (1, assignment_id))
        connection.commit()
        return {"message": "Audit assigned successfully.", "assignment_id": assignment_id}
    except HTTPException:
        if connection: connection.rollback()
        raise
    except Exception as error:
        if connection: connection.rollback()
        raise HTTPException(status_code=500, detail=f"Unable to assign audit: {error}")
    finally:
        if cursor: cursor.close()
        if connection: connection.close()


@app.get("/reports/summary")
def get_report_summary():
    connection=cursor=None
    try:
        connection=get_db_connection(); cursor=connection.cursor(dictionary=True)
        cursor.execute("""
            SELECT (SELECT COUNT(*) FROM water_samples) AS total_samples,
                   (SELECT COUNT(*) FROM analysis_results) AS total_assessments,
                   (SELECT COUNT(*) FROM water_plants) AS total_plants,
                   (SELECT COUNT(*) FROM districts) AS total_districts,
                   (SELECT COUNT(*) FROM alerts WHERE status='Open') AS open_alerts,
                   (SELECT COUNT(*) FROM dataset_uploads) AS total_uploads,
                   (SELECT COUNT(*) FROM anomalies) AS total_anomalies
        """)
        summary=cursor.fetchone() or {}
        cursor.execute("""
            SELECT du.upload_id, du.file_name, du.assessment_type, du.total_records,
                   du.upload_status, du.uploaded_at, wp.plant_name, d.district_name
            FROM dataset_uploads du JOIN water_plants wp ON wp.plant_id=du.plant_id
            JOIN districts d ON d.district_id=wp.district_id
            ORDER BY du.uploaded_at DESC LIMIT 20
        """)
        uploads=_json_rows(cursor.fetchall())
        return {"summary":{k:int(v or 0) for k,v in summary.items()},"recent_uploads":uploads}
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Unable to retrieve report summary: {error}")
    finally:
        if cursor: cursor.close()
        if connection: connection.close()


@app.get("/reports/data")
def get_filtered_report(
    district_id: int | None = Query(default=None, ge=1),
    from_date: date | None = Query(default=None),
    to_date: date | None = Query(default=None),
    assessment_type: str | None = Query(default=None),
    include_demo: bool = Query(default=False)
):
    """Return only the records matching the requested report filters."""
    if from_date and to_date and from_date > to_date:
        raise HTTPException(status_code=400, detail="From date cannot be later than To date.")
    if assessment_type and assessment_type not in ("WQI", "Water Safety"):
        raise HTTPException(status_code=400, detail="Assessment type must be WQI or Water Safety.")

    connection = cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        district = None
        if district_id is not None:
            cursor.execute(
                "SELECT district_id, district_name FROM districts WHERE district_id = %s",
                (district_id,)
            )
            district = cursor.fetchone()
            if not district:
                raise HTTPException(status_code=404, detail="District not found.")

        where = ["1=1"]
        params = []
        if district_id is not None:
            where.append("wp.district_id = %s")
            params.append(district_id)
        if from_date:
            where.append("ws.sample_date >= %s")
            params.append(from_date)
        if to_date:
            where.append("ws.sample_date <= %s")
            params.append(to_date)
        if assessment_type:
            where.append("du.assessment_type = %s")
            params.append(assessment_type)
        if not include_demo:
            where.append("""
                COALESCE(ar.model_version, '') NOT LIKE '%SYNTHETIC%'
                AND ws.source_sample_code NOT LIKE 'SYNTHETIC_%'
                AND ws.source_sample_code NOT LIKE 'DEMO_SYNTHETIC_%'
                AND COALESCE(du.file_name, '') NOT LIKE 'DEMO_SYNTHETIC_%'
            """)

        filtered_from = """
            FROM water_samples ws
            JOIN water_plants wp ON wp.plant_code = ws.source_plant_code
            JOIN districts d ON d.district_id = wp.district_id
            LEFT JOIN dataset_uploads du ON du.upload_id = ws.upload_id
            LEFT JOIN (
                SELECT ar1.*
                FROM analysis_results ar1
                INNER JOIN (
                    SELECT sample_id, MAX(result_id) AS latest_result_id
                    FROM analysis_results
                    GROUP BY sample_id
                ) latest ON latest.latest_result_id = ar1.result_id
            ) ar ON ar.sample_id = ws.sample_id
            WHERE """ + " AND ".join(where)

        cursor.execute("""
            SELECT
                COUNT(DISTINCT ws.sample_id) AS total_samples,
                COUNT(DISTINCT CASE
                    WHEN ar.wqi_score IS NOT NULL OR ar.safety_status IS NOT NULL
                    THEN ws.sample_id END) AS assessed_samples,
                ROUND(AVG(ar.wqi_score), 2) AS average_wqi,
                COUNT(DISTINCT CASE WHEN ar.safety_status = 'Safe'
                    THEN ws.sample_id END) AS safe_samples,
                COUNT(DISTINCT CASE WHEN ar.safety_status = 'Unsafe'
                    THEN ws.sample_id END) AS unsafe_samples,
                COUNT(DISTINCT wp.plant_id) AS plant_count,
                COUNT(DISTINCT du.upload_id) AS upload_count
        """ + filtered_from, tuple(params))
        summary = cursor.fetchone() or {}

        cursor.execute("""
            SELECT
                ws.sample_id, ws.source_sample_code, ws.sample_date,
                wp.plant_name, d.district_name, du.assessment_type,
                ar.wqi_score, ar.safety_status, ar.model_version,
                du.file_name
        """ + filtered_from + """
            ORDER BY ws.sample_date DESC, ws.sample_id DESC
            LIMIT 5000
        """, tuple(params))
        samples = _json_rows(cursor.fetchall())

        # Alerts are scoped to the plants represented in this filtered report.
        plant_ids = []
        if samples:
            cursor.execute("""
                SELECT DISTINCT wp.plant_id
                FROM water_samples ws
                JOIN water_plants wp ON wp.plant_code = ws.source_plant_code
                LEFT JOIN dataset_uploads du ON du.upload_id = ws.upload_id
                WHERE """ + " AND ".join([
                    clause.replace("ar.model_version", "''")
                    for clause in where if "ar.model_version" not in clause
                ]), tuple(params[:len(params)]))
            plant_ids = [int(row["plant_id"]) for row in cursor.fetchall()]

        alerts = []
        if plant_ids:
            marks = ", ".join(["%s"] * len(plant_ids))
            alert_where = [f"al.plant_id IN ({marks})"]
            alert_params = list(plant_ids)
            if from_date:
                alert_where.append("DATE(al.created_at) >= %s")
                alert_params.append(from_date)
            if to_date:
                alert_where.append("DATE(al.created_at) <= %s")
                alert_params.append(to_date)
            cursor.execute("""
                SELECT al.alert_id, al.alert_title, al.description,
                       al.severity, al.status, al.created_at, wp.plant_name
                FROM alerts al
                JOIN water_plants wp ON wp.plant_id = al.plant_id
                WHERE """ + " AND ".join(alert_where) + """
                ORDER BY al.created_at DESC, al.alert_id DESC
                LIMIT 2000
            """, tuple(alert_params))
            alerts = _json_rows(cursor.fetchall())

        anomalies = []
        sample_ids = [int(row["sample_id"]) for row in samples]
        if sample_ids:
            marks = ", ".join(["%s"] * len(sample_ids))
            cursor.execute(f"""
                SELECT ws.source_sample_code, wp.plant_name, ws.sample_date,
                       an.severity, an.review_status, an.reason
                FROM anomalies an
                JOIN analysis_results ar ON ar.result_id = an.result_id
                JOIN water_samples ws ON ws.sample_id = ar.sample_id
                JOIN water_plants wp ON wp.plant_code = ws.source_plant_code
                WHERE ws.sample_id IN ({marks})
                ORDER BY ws.sample_date DESC, an.anomaly_id DESC
            """, tuple(sample_ids))
            anomalies = _json_rows(cursor.fetchall())

        return {
            "district": _json_rows([district])[0] if district else None,
            "summary": {key: _json_value(value) for key, value in summary.items()},
            "samples": samples,
            "alerts": alerts,
            "anomalies": anomalies,
            "record_limit": 5000
        }
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Unable to generate filtered report: {error}"
        )
    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# --------------------------------------------------
# INDIVIDUAL WATER PREDICTION
# --------------------------------------------------

@app.post("/predict")
def predict(data: WaterInput):

    values = data.model_dump()

    return assess_water(values)


# --------------------------------------------------
# CSV UPLOAD
# --------------------------------------------------

@app.post("/upload-csv")
def upload_csv(
    file: UploadFile = File(...),
    assessment_type: str = Form(...),
    user_id: int = Form(...),
    plant_id: int = Form(...),
    sample_date: date = Form(...)
):

    # 1. Validate assessment type

    if assessment_type not in ["WQI", "Water Safety"]:
        raise HTTPException(
            status_code=400,
            detail="Assessment type must be WQI or Water Safety."
        )

    # 2. Validate file extension

    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid CSV file."
        )

    # 3. Validate CSV contents

    try:
        df, parameter_mapping = validate_csv(
            file.file,
            assessment_type
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    connection = None
    cursor = None
    storage_key = None
    try:    
        # 4. Connect to MySQL

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # 5. Retrieve selected water plant

        cursor.execute(
            """
            SELECT
                plant_code,
                plant_name,
                location,
                latitude,
                longitude
            FROM water_plants
            WHERE plant_id = %s
            """,
            (plant_id,)
        )

        plant = cursor.fetchone()

        if not plant:
            raise HTTPException(
                status_code=404,
                detail="Selected water plant was not found."
            )

       # 6. Save original CSV to Tigris

        original_filename = Path(file.filename).name

        unique_filename = (
        f"{uuid.uuid4().hex}_{original_filename}"
)

        storage_key = f"uploads/{unique_filename}"

        upload_csv_to_storage(
            file.file,
            storage_key
)

        # 7. Create upload record

        cursor.execute(
            """
            INSERT INTO dataset_uploads (
                user_id,
                plant_id,
                file_name,
                file_path,
                assessment_type,
                total_records,
                upload_status
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            """,
            (
                user_id,
                plant_id,
                original_filename,
                storage_key,
                assessment_type,
                len(df),
                "Processing"
            )
        )

        upload_id = cursor.lastrowid

        cursor.execute(
            """
            INSERT INTO audit_logs
                (user_id, action, target_type, target_id, outcome)
            VALUES (%s, %s, %s, %s, %s)
            """,
            (user_id, "UPLOAD_DATASET", "Dataset", upload_id, "Success")
        )

        # 8. Prepare records

        measurement_records = []
        processed_samples = []

        anomaly_count = 0
        alert_count = 0

        # 9. Process every sample

        for _, row in df.iterrows():

            # Insert sample

            cursor.execute(
                """
                INSERT INTO water_samples (
                    upload_id,
                    source_sample_code,
                    sample_date,
                    source_plant_code,
                    location,
                    latitude,
                    longitude
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    upload_id,
                    str(row["sample_id"]),
                    sample_date,
                    plant["plant_code"],
                    plant["location"],
                    plant["latitude"],
                    plant["longitude"]
                )
            )

            sample_id = cursor.lastrowid

            # Prepare measurements

            sample_values = {}

            for parameter_code, parameter_id in parameter_mapping.items():

                measured_value = float(row[parameter_code])

                sample_values[parameter_code] = measured_value

                measurement_records.append(
                    (
                        sample_id,
                        parameter_id,
                        measured_value
                    )
                )

            # Run existing ML assessment

            assessment = assess_water(sample_values)

            processed_samples.append({
                "sample_id": sample_id,
                "source_sample_code": str(row["sample_id"]),
                "assessment": assessment
            })

        # 10. Insert measurements

        if measurement_records:

            cursor.executemany(
                """
                INSERT INTO sample_measurements (
                    sample_id,
                    parameter_id,
                    measured_value
                )
                VALUES (%s, %s, %s)
                """,
                measurement_records
            )

        # 11. Store assessment results

        for item in processed_samples:

            sample_id = item["sample_id"]
            assessment = item["assessment"]

            wqi_score = assessment.get("wqi")

            safety_result = assessment.get("safety")

            safety_status = (
                safety_result.get("status")
                if safety_result is not None
                else None
            )

            # Store water-use screening as JSON

            water_use = assessment.get("water_use")

            usage_predictions = (
                json.dumps(water_use)
                if water_use is not None
                else None
            )

            # No calibrated confidence score is returned
            # by the current assessment helpers.

            confidence_score = None

            cursor.execute(
                """
                INSERT INTO analysis_results (
                    sample_id,
                    model_version,
                    wqi_score,
                    safety_status,
                    confidence_score,
                    usage_predictions
                )
                VALUES (%s, %s, %s, %s, %s, %s)
                """,
                (
                    sample_id,
                    MODEL_VERSION,
                    wqi_score,
                    safety_status,
                    confidence_score,
                    usage_predictions
                )
            )

            result_id = cursor.lastrowid

            # 12. Check anomaly detection result

            anomaly_result = assessment.get("anomaly")

            if (
                anomaly_result is not None
                and anomaly_result.get("is_anomaly") is True
            ):

                # Isolation Forest detects an unusual
                # sample-level pattern across 20 inputs.
                # It does not identify one specific parameter.

                severity = "Medium"

                reason = (
                    "Sample-level anomaly detected by Isolation Forest "
                    "across the Water Safety parameters. "
                    "Further laboratory review is recommended. "
                    "This does not independently indicate unsafe water."
                )

                # 13. Insert anomaly

                cursor.execute(
                    """
                    INSERT INTO anomalies (
                        result_id,
                        measurement_id,
                        severity,
                        reason,
                        review_status
                    )
                    VALUES (%s, %s, %s, %s, %s)
                    """,
                    (
                        result_id,
                        None,
                        severity,
                        reason,
                        "Pending"
                    )
                )

                anomaly_id = cursor.lastrowid

                anomaly_count += 1

                # 14. Create corresponding alert

                alert_title = "Unusual Water Sample Detected"

                description = (
                    f"Sample {item['source_sample_code']} at "
                    f"{plant['plant_name']} was flagged by the "
                    "Isolation Forest anomaly detection model. "
                    "Laboratory review is recommended."
                )

                cursor.execute(
                    """
                    INSERT INTO alerts (
                        plant_id,
                        anomaly_id,
                        alert_title,
                        description,
                        severity,
                        status
                    )
                    VALUES (%s, %s, %s, %s, %s, %s)
                    """,
                    (
                        plant_id,
                        anomaly_id,
                        alert_title,
                        description,
                        severity,
                        "Open"
                    )
                )

                alert_id = cursor.lastrowid
                alert_count += 1

                cursor.execute(
                    """
                    INSERT INTO audit_logs
                        (user_id, action, target_type, target_id, outcome)
                    VALUES (%s, %s, %s, %s, %s)
                    """,
                    (user_id, "GENERATE_ALERT", "Alert", alert_id, "Success")
                )

        # 15. Mark upload completed

        cursor.execute(
            """
            UPDATE dataset_uploads
            SET upload_status = %s
            WHERE upload_id = %s
            """,
            ("Completed", upload_id)
        )

        # 16. Commit all database operations

        connection.commit()

        return {
            "message": "CSV uploaded, assessed and stored successfully.",
            "upload_id": upload_id,
            "file_name": original_filename,
            "assessment_type": assessment_type,
            "plant_code": plant["plant_code"],
            "total_samples": len(df),
            "total_measurements": len(measurement_records),
            "total_assessments": len(processed_samples),
            "anomalies_detected": anomaly_count,
            "alerts_created": alert_count,
            "model_version": MODEL_VERSION,
            "upload_status": "Completed"
        }

    except HTTPException:

        if connection:
            connection.rollback()

        if storage_key:
            try:
                delete_storage_file(storage_key)
            except Exception:
                print("Warning: Could not delete CSV from Tigris.")

        raise

    except Exception as error:

        if connection:
            connection.rollback()

        if storage_key:
            try:
                delete_storage_file(storage_key)
            except Exception:
                print("Warning: Could not delete CSV from Tigris.")

        raise HTTPException(
            status_code=500,
            detail=f"CSV upload failed: {str(error)}"
        )

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()

        file.file.close()
