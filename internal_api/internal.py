from flask import Flask, jsonify
import pymysql

# pip install flask pymysql
app = Flask(__name__)


def get_db_connection():
    return pymysql.connect(
        host="localhost",
        user="dbuser",
        password="dbpassword",
        database="VooriMedDB",
        cursorclass=pymysql.cursors.DictCursor,
    )


@app.route("/api/user/<int:user_id>", methods=["GET"])
def get_user(user_id):
    try:
        connection = get_db_connection()
    except pymysql.MySQLError as exc:
        return jsonify({"error": "database_connection_failed", "details": str(exc)}), 500

    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT * FROM users WHERE id = %s", (user_id,))
            user = cursor.fetchone()

        if not user:
            return jsonify({"error": "user_not_found", "user_id": user_id}), 404

        # Ensure datetime objects are JSON serializable
        if "created_at" in user and user["created_at"] is not None:
            user["created_at"] = user["created_at"].isoformat()
        if "updated_at" in user and user["updated_at"] is not None:
            user["updated_at"] = user["updated_at"].isoformat()

        return jsonify(user)

    except pymysql.MySQLError as exc:
        return jsonify({"error": "query_failed", "details": str(exc)}), 500
    finally:
        connection.close()


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)

