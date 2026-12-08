
import os

import mysql.connector
from dotenv import load_dotenv

# Load database configuration from .env
load_dotenv()


def get_db_connection():
    """Create a secure connection to the TiDB Cloud database."""

    connection_config = {
        "host": os.getenv("DB_HOST"),
        "port": int(os.getenv("DB_PORT", 4000)),
        "user": os.getenv("DB_USER"),
        "password": os.getenv("DB_PASSWORD"),
        "database": os.getenv("DB_NAME"),
        "ssl_disabled": False,
        "connection_timeout": 15
    }

    # Verify the TiDB server certificate when a CA certificate is configured.
    ca_path = os.getenv("DB_SSL_CA")

    if ca_path:
        connection_config["ssl_ca"] = ca_path
        connection_config["ssl_verify_cert"] = True
        connection_config["ssl_verify_identity"] = True

    return mysql.connector.connect(**connection_config)


def get_parameter_mapping(assessment_type):
    """
    Retrieve parameter codes and their IDs
    for the requested assessment type.
    """

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        query = """
            SELECT parameter_id, parameter_code
            FROM parameters
            WHERE assessment_type = %s
        """

        cursor.execute(query, (assessment_type,))
        rows = cursor.fetchall()

        mapping = {
            row["parameter_code"]: row["parameter_id"]
            for row in rows
        }

        return mapping

    finally:
        cursor.close()
        connection.close()
