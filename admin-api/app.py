from flask import Flask, request, jsonify
from flask_socketio import SocketIO, emit, disconnect
import mysql.connector
import bcrypt
import jwt
import os
import uuid
from datetime import datetime, timedelta
from functools import wraps
import psutil
import subprocess
import time

# Install: pip install flask flask-socketio mysql-connector-python bcrypt pyjwt

app = Flask(__name__)
socketio = SocketIO(app, cors_allowed_origins="*")

# MySQL connection parameters
DB_CONFIG = {
    'host': 'localhost',
    'user': 'dbuser',
    'password': 'dbpassword',
    'database': 'VooriMedDB'
}

# JWT secret key (in production, use environment variable)
JWT_SECRET = os.environ.get('JWT_SECRET', 'secretkey')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24

def get_db_connection():
    """Create and return a MySQL database connection"""
    try:
        connection = mysql.connector.connect(**DB_CONFIG)
        return connection
    except mysql.connector.Error as err:
        print(f"Database connection error: {err}")
        return None

def require_auth(f):
    """Decorator to require JWT authentication for routes"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        auth_header = request.headers.get('Authorization')
        
        if not auth_header:
            return jsonify({
                "msg": "Authorization header is required",
                "status": 401,
                "user": None
            }), 401
        
        # Extract token from "Bearer <token>" format
        try:
            token = auth_header.split(' ')[1] if ' ' in auth_header else auth_header
        except (IndexError, AttributeError):
            return jsonify({
                "msg": "Invalid Authorization header format",
                "status": 401,
                "user": None
            }), 401
        
        if not token:
            return jsonify({
                "msg": "Authorization header is required",
                "status": 401,
                "user": None
            }), 401
        
        try:
            decoded_token = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
            # Pass decoded token data to the route function
            kwargs['user_id'] = decoded_token['user_id']
            kwargs['username'] = decoded_token.get('username')
            kwargs['decoded_token'] = decoded_token
        except jwt.InvalidTokenError:
            return jsonify({
                "msg": "Invalid token",
                "status": 401,
                "user": None
            }), 401
        
        return f(*args, **kwargs)
    return decorated_function

def require_admin(f):
    """Decorator to require admin role - must be used after @require_auth"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        # Get decoded_token from kwargs (set by require_auth middleware)
        decoded_token = kwargs.get('decoded_token')
        
        if not decoded_token:
            return jsonify({
                "msg": "Authentication required",
                "status": 401,
                "user": None
            }), 401
        
        # Check if user is admin
        is_admin = decoded_token.get('is_admin', 0)
        
        if is_admin != 1:
            return jsonify({
                "msg": "Admin access required",
                "status": 403,
                "user": None
            }), 403
        
        return f(*args, **kwargs)
    return decorated_function

def require_ws_auth(f):
    """Decorator to require JWT authentication for WebSocket connections"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        from flask import request as flask_request
        
        # Get token from query string or auth header
        token = None
        
        # Try to get from query string first (common for WebSocket)
        if flask_request.args and 'token' in flask_request.args:
            token = flask_request.args.get('token')
        # Try Authorization header
        elif flask_request.headers and 'Authorization' in flask_request.headers:
            auth_header = flask_request.headers.get('Authorization')
            if auth_header:
                try:
                    token = auth_header.split(' ')[1] if ' ' in auth_header else auth_header
                except (IndexError, AttributeError):
                    pass
        
        if not token:
            emit('error', {'msg': 'Authentication token required'})
            disconnect()
            return False
        
        try:
            decoded_token = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
            # Store decoded token in kwargs for use in the handler
            kwargs['user_id'] = decoded_token['user_id']
            kwargs['username'] = decoded_token.get('username')
            kwargs['is_admin'] = decoded_token.get('is_admin', 0)
            kwargs['decoded_token'] = decoded_token
        except jwt.InvalidTokenError:
            emit('error', {'msg': 'Invalid or expired token'})
            disconnect()
            return False
        
        return f(*args, **kwargs)
    return decorated_function


@app.route('/')
def index():
    print("API works")
    return "API works"

@app.route('/users', methods=['GET'])
@require_auth
def get_users(user_id=None, username=None, decoded_token=None):
    connection = get_db_connection()
    
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("SELECT id, username, email, name, created_at, updated_at, is_admin FROM users")
        users = cursor.fetchall()
        cursor.close()
        connection.close()
        return jsonify(users)
    except mysql.connector.Error as err:
        return jsonify({
            "msg": "Database error",
            "status": 500,
            "user": None
        }), 500

@app.route('/user/<int:userid>', methods=['GET'])
@require_auth
@require_admin
def get_user(user_id=None, username=None, decoded_token=None, userid=None):
    
    connection = get_db_connection()
    if not connection:
        return jsonify({
            "msg": "Database connection error",
            "status": 500,
            "user": None
        }), 500
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("SELECT id, username, email, name, created_at, updated_at, is_admin FROM users WHERE id = %s", (userid,))
        user = cursor.fetchone()
        cursor.close()
        connection.close()
        return jsonify(user)
    except mysql.connector.Error as err:
        return jsonify({
            "msg": "Database error",
            "status": 500,
            "user": None
        }), 500
    except Exception as e:
        return jsonify({
            "msg": "Internal server error",
            "status": 500,
            "user": None
        }), 500
    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()

@app.route('/user/<int:userid>', methods=['PATCH'])
@require_auth
@require_admin
def update_user(userid=None, username=None, decoded_token=None, user_id=None):
    data = request.get_json()
    username = data.get('username')
    email = data.get('email')
    name = data.get('name')
    is_admin = data.get('is_admin')
    
    if not username:
        return jsonify({
            "msg": "Username is required",
            "status": 400,
            "user": None
        }), 400    
    if not email:
        return jsonify({
            "msg": "Email is required",
            "status": 400,
            "user": None
        }), 400
    if not name:
        return jsonify({
            "msg": "Name is required",
            "status": 400,
            "user": None
        }), 400
    if is_admin is None:
        return jsonify({
            "msg": "Is admin is required",
            "status": 400,
            "user": None
        }), 400
    
    connection = get_db_connection()
    if not connection:
        return jsonify({
            "msg": "Database connection error",
            "status": 500,
            "user": None
        }), 500
    
    cursor = None
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "UPDATE users SET username = %s, email = %s, name = %s, is_admin = %s WHERE id = %s",
            (username, email, name, is_admin, userid)
        )
        connection.commit()
        
        # Get the updated user
        cursor.execute("SELECT id, username, email, name, created_at, updated_at, is_admin FROM users WHERE id = %s", (userid,))
        updated_user = cursor.fetchone()
        
        cursor.close()
        connection.close()
        
        return jsonify({
            "msg": "User updated successfully",
            "status": 200,
            "user": updated_user
        }), 200
    except mysql.connector.Error as err:
        if cursor:
            cursor.close()
        connection.close()
        print(f"Database error: {err}")
        return jsonify({
            "msg": "Database error",
            "status": 500,
            "user": None
        }), 500
    except Exception as e:
        if cursor:
            cursor.close()
        connection.close()
        print(f"Error: {e}")
        return jsonify({
            "msg": "Internal server error",
            "status": 500,
            "user": None
        }), 500

@app.route('/user/<int:userid>', methods=['DELETE'])
@require_auth
@require_admin
def delete_user(userid=None, username=None, decoded_token=None, user_id=None):
    
    if user_id != 8:
        return jsonify({
            "msg": "You are not authorized to delete this user",
            "status": 403,
            "user": None
        }), 403

    if userid == 8:
        return jsonify({
            "msg": "You are not authorized to delete this user",
            "status": 403,
            "user": None
        }), 403
    
    connection = get_db_connection()
    if not connection:
        return jsonify({
            "msg": "Database connection error",
            "status": 500,
            "user": None
        }), 500
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("DELETE FROM users WHERE id = %s", (userid,))
        connection.commit()
        cursor.close()
        connection.close()
        return jsonify({
            "msg": "User deleted successfully",
            "status": 200,
            "user": None
        }), 200
    except mysql.connector.Error as err:
        return jsonify({
            "msg": "Database error",
            "status": 500,
            "user": None
        }), 500
    except Exception as e:
        return jsonify({
            "msg": "Internal server error",
            "status": 500,
            "user": None
        }), 500
    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()

@app.route('/invitation_codes', methods=['GET'])
@require_auth
@require_admin
def get_invitation_codes(user_id=None, username=None, decoded_token=None):
    connection = get_db_connection()
    if not connection:
        return jsonify({
            "msg": "Database connection error",
            "status": 500,
            "user": None
        }), 500
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("SELECT id, invitation_code, used FROM invitation_codes")
        invitation_codes = cursor.fetchall()
        cursor.close()
        connection.close()
        return jsonify(invitation_codes)
    except mysql.connector.Error as err:
        return jsonify({
            "msg": "Database error",
            "status": 500,
            "user": None
        }), 500
    except Exception as e:
        return jsonify({
            "msg": "Internal server error",
            "status": 500,
            "user": None
        }), 500
    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()

@app.route('/invitation_codes', methods=['PUT'])
@require_auth
@require_admin
def create_invitation_code(user_id=None, username=None, decoded_token=None):
    connection = get_db_connection()
    if not connection:
        return jsonify({
            "msg": "Database connection error",
            "status": 500,
            "invitation_code": None
        }), 500
    
    cursor = None
    try:
        # Generate UUID format invitation code
        invitation_code = str(uuid.uuid4())
        
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "INSERT INTO invitation_codes (invitation_code, used) VALUES (%s, %s)",
            (invitation_code, 0)
        )
        connection.commit()
        
        # Get the inserted record
        cursor.execute(
            "SELECT id, invitation_code, used FROM invitation_codes WHERE invitation_code = %s",
            (invitation_code,)
        )
        new_code = cursor.fetchone()
        
        cursor.close()
        connection.close()
        
        return jsonify({
            "msg": "Invitation code created successfully",
            "status": 200,
            "invitation_code": new_code
        }), 200
        
    except mysql.connector.Error as err:
        if cursor:
            cursor.close()
        connection.close()
        print(f"Database error: {err}")
        return jsonify({
            "msg": "Database error",
            "status": 500,
            "invitation_code": None
        }), 500
    except Exception as e:
        if cursor:
            cursor.close()
        connection.close()
        print(f"Error: {e}")
        return jsonify({
            "msg": "Internal server error",
            "status": 500,
            "invitation_code": None
        }), 500


@app.route('/user/me', methods=['GET'])
@require_auth
@require_admin
def get_user_me(user_id=None, username=None, decoded_token=None):
    connection = get_db_connection()
    if not connection:
        return jsonify({
            "msg": "Database connection error",
            "status": 500,
            "user": None
        }), 500

    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("SELECT id, username, email, created_at, updated_at FROM users WHERE id = %s", (user_id,))
        user = cursor.fetchone()
        cursor.close()
        connection.close()
        return jsonify(user)
    except mysql.connector.Error as err:
        return jsonify({
            "msg": "Database error",
            "status": 500,
            "user": None
        }), 500

@app.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({
            "msg": "incorrect credentials",
            "status": 401,
            "token": None
        }), 401
    
    connection = get_db_connection()
    if not connection:
        return jsonify({
            "msg": "Database connection error",
            "status": 500,
            "token": None
        }), 500
    
    cursor = None
    try:
        cursor = connection.cursor(dictionary=True)
        
        # Query user by username
        query = "SELECT id, username, password, is_admin FROM users WHERE username = %s AND is_admin = %s"
        cursor.execute(query, (username, True))
        user = cursor.fetchone()
        
        if not user:
            if cursor:
                cursor.close()
            connection.close()
            return jsonify({
                "msg": "incorrect credentials",
                "status": 401,
                "token": None
            }), 401
        
        # Verify password using bcrypt
        # MySQL stores password as string, so encode it to bytes
        stored_password_hash = user['password'].encode('utf-8') if isinstance(user['password'], str) else user['password']
        provided_password = password.encode('utf-8')
        
        if not bcrypt.checkpw(provided_password, stored_password_hash):
            if cursor:
                cursor.close()
            connection.close()
            return jsonify({
                "msg": "incorrect credentials",
                "status": 401,
                "token": None
            }), 401
        
        # Generate JWT token with user id, username, and is_admin
        payload = {
            'user_id': user['id'],
            'username': user['username'],
            'is_admin': user['is_admin'],
            'exp': datetime.utcnow() + timedelta(hours=JWT_EXPIRATION_HOURS),
            'iat': datetime.utcnow()
        }
        
        # Encode JWT token (pyjwt returns string in newer versions)
        token = jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
        if isinstance(token, bytes):
            token = token.decode('utf-8')
        
        if cursor:
            cursor.close()
        connection.close()
        
        return jsonify({
            "msg": "ok",
            "status": 200,
            "token": token
        }), 200
        
    except mysql.connector.Error as err:
        if cursor:
            cursor.close()
        connection.close()
        print(f"Database error: {err}")
        return jsonify({
            "msg": "Database error",
            "status": 500,
            "token": None
        }), 500
    except Exception as e:
        if cursor:
            cursor.close()
        connection.close()
        print(f"Error: {e}")
        return jsonify({
            "msg": "Internal server error",
            "status": 500,
            "token": None
        }), 500

@socketio.on('connect', namespace='/ws')
@require_ws_auth
def handle_connect(user_id=None, username=None, is_admin=None, decoded_token=None):
    print(f'hello - User {username} (ID: {user_id}) connected')
    emit('response', {'msg': f'Connected successfully as {username}'})

@socketio.on('command', namespace='/ws')
def handle_command(command):
    if command == 'help':
        emit('response', {'msg': 'Available commands: ping, memory, server-status, whoami'})
    elif command == 'ping':
        emit('response', {'msg': subprocess.run(['ping', '-c', '4', 'google.com'], capture_output=True, text=True).stdout})
    elif command == 'whoami':
        emit('response', {'msg': subprocess.run(['id'], capture_output=True, text=True).stdout})
    elif command == 'memory':
        emit('response', {'msg': 'Memory usage: ' + str(psutil.virtual_memory().percent) + '%' + 'CPU usage: ' + str(psutil.cpu_percent()) + '%'})
    elif command == 'server-status':
        emit('response', {'msg': 'Server status: ' + str(psutil.cpu_percent()) + '%' + 'Memory usage: ' + str(psutil.virtual_memory().percent) + '%'})
        
        while True:
            # Send server status to all connected clients every 5 seconds
            cpu = psutil.cpu_percent()
            mem = psutil.virtual_memory().percent
            emit('server-status', {'msg': f'Server status: CPU {cpu}% | Memory {mem}%'})
            time.sleep(5)
    else:
        emit('response', {'msg': 'Command not found, please use help'})



@socketio.on('disconnect', namespace='/ws')
def handle_disconnect():
    print('Client disconnected')

if __name__ == '__main__':
    socketio.run(app, debug=True, host='127.0.0.1', port=5001)
