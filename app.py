import sqlite3
from flask import Flask, request, jsonify, send_from_directory

app = Flask(__name__, static_folder='static', static_url_path='')

# ==========================================
# ⚙️ DATABASE CONFIGURATION (SIMPLE SETUP)
# ==========================================
# If you want to use SQLite (works out of the box, no setup needed): Set to True
# If you want to use MySQL (requires MySQL server to be running): Set to False
USE_SQLITE = True

# MySQL connection credentials (only used if USE_SQLITE is False)
MYSQL_HOST = "localhost"
MYSQL_USER = "root"
MYSQL_PASSWORD = "your_mysql_password_here"
MYSQL_DATABASE = "student_management"


# ==========================================
# 🔌 DATABASE HELPER FUNCTIONS
# ==========================================
def get_connection():
    """Establishes and returns a database connection based on configuration."""
    if USE_SQLITE:
        # SQLite: Connects to a local file database
        conn = sqlite3.connect("students.db")
        conn.row_factory = sqlite3.Row  # Allows fetching rows as dictionaries
        return conn
    else:
        # MySQL: Connects using standard mysql connector
        import mysql.connector
        conn = mysql.connector.connect(
            host=MYSQL_HOST,
            user=MYSQL_USER,
            password=MYSQL_PASSWORD,
            database=MYSQL_DATABASE
        )
        return conn


# Initialize the database table automatically on startup
def init_db():
    conn = get_connection()
    cursor = conn.cursor()
    if USE_SQLITE:
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS students (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                mobile TEXT NOT NULL,
                course TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
    else:
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS students (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(100) NOT NULL UNIQUE,
                mobile VARCHAR(20) NOT NULL,
                course VARCHAR(100) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
    conn.commit()
    conn.close()

# Start database table check
init_db()


# ==========================================
# 🌐 WEB SERVER ROUTES (CRUD Rest API)
# ==========================================

# 1. SERVE FRONTEND PAGE
@app.route('/')
def home():
    return send_from_directory('static', 'index.html')


# 2. VIEW ALL STUDENTS (or Search Students)
@app.route('/api/students', methods=['GET'])
def view_students():
    search = request.args.get('search', '').strip()
    conn = get_connection()
    cursor = conn.cursor()
    
    if search:
        query_val = f"%{search}%"
        if USE_SQLITE:
            cursor.execute("SELECT * FROM students WHERE name LIKE ? OR email LIKE ? OR course LIKE ? ORDER BY id DESC", (query_val, query_val, query_val))
        else:
            cursor.execute("SELECT * FROM students WHERE name LIKE %s OR email LIKE %s OR course LIKE %s ORDER BY id DESC", (query_val, query_val, query_val))
    else:
        cursor.execute("SELECT * FROM students ORDER BY id DESC")
        
    rows = cursor.fetchall()
    
    # Format database rows into standard JSON lists
    students = []
    for r in rows:
        students.append({
            "id": r[0] if not USE_SQLITE else r["id"],
            "name": r[1] if not USE_SQLITE else r["name"],
            "email": r[2] if not USE_SQLITE else r["email"],
            "mobile": r[3] if not USE_SQLITE else r["mobile"],
            "course": r[4] if not USE_SQLITE else r["course"],
            "created_at": str(r[5]) if not USE_SQLITE else str(r["created_at"])
        })
        
    conn.close()
    
    return jsonify({
        "success": True,
        "db_mode": "sqlite" if USE_SQLITE else "mysql",
        "students": students
    })


# 3. ADD STUDENT
@app.route('/api/students', methods=['POST'])
def add_student():
    data = request.get_json()
    name = data.get('name', '').strip()
    email = data.get('email', '').strip()
    mobile = data.get('mobile', '').strip()
    course = data.get('course', '').strip()
    
    # Simple Backend Validation
    if not name or not email or not mobile or not course:
        return jsonify({"success": False, "message": "All fields are required!"}), 400
        
    conn = get_connection()
    cursor = conn.cursor()
    
    # Check if email is already taken
    if USE_SQLITE:
        cursor.execute("SELECT id FROM students WHERE email = ?", (email,))
    else:
        cursor.execute("SELECT id FROM students WHERE email = %s", (email,))
        
    if cursor.fetchone():
        conn.close()
        return jsonify({"success": False, "errors": {"email": "Email is already registered!"}}), 400
        
    # Insert new record
    try:
        if USE_SQLITE:
            cursor.execute("INSERT INTO students (name, email, mobile, course) VALUES (?, ?, ?, ?)", (name, email, mobile, course))
        else:
            cursor.execute("INSERT INTO students (name, email, mobile, course) VALUES (%s, %s, %s, %s)", (name, email, mobile, course))
        conn.commit()
        conn.close()
        return jsonify({"success": True, "message": "Student registered successfully!"}), 201
    except Exception as e:
        conn.close()
        return jsonify({"success": False, "message": str(e)}), 500


# 4. UPDATE STUDENT
@app.route('/api/students/<int:student_id>', methods=['PUT'])
def update_student(student_id):
    data = request.get_json()
    name = data.get('name', '').strip()
    email = data.get('email', '').strip()
    mobile = data.get('mobile', '').strip()
    course = data.get('course', '').strip()
    
    if not name or not email or not mobile or not course:
        return jsonify({"success": False, "message": "All fields are required!"}), 400
        
    conn = get_connection()
    cursor = conn.cursor()
    
    # Check unique email (excluding current student)
    if USE_SQLITE:
        cursor.execute("SELECT id FROM students WHERE email = ? AND id != ?", (email, student_id))
    else:
        cursor.execute("SELECT id FROM students WHERE email = %s AND id != %s", (email, student_id))
        
    if cursor.fetchone():
        conn.close()
        return jsonify({"success": False, "errors": {"email": "Email is already taken!"}}), 400
        
    # Run update SQL command
    try:
        if USE_SQLITE:
            cursor.execute("UPDATE students SET name = ?, email = ?, mobile = ?, course = ? WHERE id = ?", (name, email, mobile, course, student_id))
        else:
            cursor.execute("UPDATE students SET name = %s, email = %s, mobile = %s, course = %s WHERE id = %s", (name, email, mobile, course, student_id))
        conn.commit()
        conn.close()
        return jsonify({"success": True, "message": "Student profile updated successfully!"})
    except Exception as e:
        conn.close()
        return jsonify({"success": False, "message": str(e)}), 500


# 5. DELETE STUDENT
@app.route('/api/students/<int:student_id>', methods=['DELETE'])
def delete_student(student_id):
    conn = get_connection()
    cursor = conn.cursor()
    
    try:
        if USE_SQLITE:
            cursor.execute("DELETE FROM students WHERE id = ?", (student_id,))
        else:
            cursor.execute("DELETE FROM students WHERE id = %s", (student_id,))
        conn.commit()
        conn.close()
        return jsonify({"success": True, "message": "Student profile deleted successfully!"})
    except Exception as e:
        conn.close()
        return jsonify({"success": False, "message": str(e)}), 500


if __name__ == '__main__':
    # Starts the application on http://localhost:5000
    app.run(host='0.0.0.0', port=5000, debug=True)
