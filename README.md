# EduSphere | Student Management Dashboard

EduSphere is a high-performance, ultra-responsive **Student Management System** developed using Python (Flask), HTML, CSS, JavaScript, and MySQL. It features a modern, responsive Glassmorphism design system supporting light/dark modes, real-time client-side inputs validations, and a clean backend REST CRUD API.

---

## 🌟 Key Features

1. **Elegant Glassmorphism UI**: High-end user interface with backdrop blurring, responsive layouts, theme-specific shadows, soft-glowing borders, and vibrant HSL colors.
2. **Instant Light / Dark Mode**: Seamless theme transitioning stored locally in browser history.
3. **Advanced Client-Side Input Validations**: 
   - **Name**: Restricts to alphabetical characters and spaces, minimum 2 characters.
   - **Email**: Validates exact RFC-standard structures.
   - **Mobile**: Strictly digits, 10 to 15 numbers (with optional leading `+`).
   - **Course**: Must select an available option from the dropdown.
4. **Interactive Modal Confirmations & Floating Toasts**: Beautiful toast banners slide in to verify operations; standard browser `alert()` and `confirm()` modals are completely replaced with clean custom overlays.
5. **Intelligent Dual-Database System**: Primary integration points with MySQL. To simplify initial installations and instant local testing, the server automatically boots a local `students.db` SQLite database if a MySQL database is offline or unconfigured.

---

## 📂 Project Architecture

```text
student_management_system/
├── app.py                # Python Flask Application (CRUD APIs & Database Controller)
├── requirements.txt      # Python Package Dependencies
├── schema.sql            # MySQL Database Table Initializer
├── .env.example          # Local Configuration Templates
├── README.md             # Project Guide
└── static/               # Client-Side Assets
    ├── index.html        # Main Semantic Web Dashboard
    ├── style.css         # Custom Responsive Variable CSS Theme
    └── app.js            # Front-End Controller, Fetch REST Requests, UI Validations
```

---

## 🚀 Getting Started

### 1. Prerequisites
Ensure you have **Python 3.8+** installed. If you wish to use MySQL, ensure your local or remote MySQL server is running.

### 2. Installation
Clone or navigate to the directory and run:

```bash
# Create a virtual environment (optional but recommended)
python -m venv venv
venv\Scripts\activate      # On Windows
source venv/bin/activate   # On macOS/Linux

# Install required packages
pip install -r requirements.txt
```

### 3. Setting Up the Database

#### Option A: Quick Testing (SQLite Fallback) - *Recommended*
No configuration needed! The backend automatically senses if MySQL environment settings are empty or offline, creating and initializing a standalone database file named `students.db` instantly.

#### Option B: Production Database (MySQL)
1. Launch your MySQL server client.
2. Import the `schema.sql` database file to initialize the structure:
   ```sql
   SOURCE C:/path/to/student_management_system/schema.sql;
   ```
3. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
4. Edit the `.env` file to match your local MySQL credentials:
   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=student_management
   ```

### 4. Running the Application

Execute the Flask server:
```bash
python app.py
```
Open your web browser and go to: **[http://localhost:5000](http://localhost:5000)**

---

## 💻 API Documentation

The backend exposes a highly robust, restful JSON interface:

| Endpoint | Method | Description | Payload Sample |
| :--- | :--- | :--- | :--- |
| `/api/students` | `GET` | Fetches all student records. Supports filtering using `?search=query`. | *None* |
| `/api/students` | `POST` | Registers a new student. Performs server validations. | `{"name":"John Doe", "email":"john@doe.com", "mobile":"9876543210", "course":"IT"}` |
| `/api/students/<id>` | `PUT` | Updates details of an existing student. | `{"name":"John A. Doe", "email":"john@doe.com", "mobile":"9876543210", "course":"IT"}` |
| `/api/students/<id>` | `DELETE`| Permanently deletes student profile. | *None* |

---

## 🛡️ Validation Rules (Client & Server side)

Both frontend and backend are equipped with validations to guarantee input safety:
* **Student Name**: Length must be `[2 - 100]`. Must only contain english alphabetic letters and blank spaces.
* **Email Address**: Unique format. Validated against email pattern tests.
* **Mobile Number**: Length must be `[10 - 15]`. Must contain only digits, allowing an optional `+` at the start.
* **Course**: Must select one of the courses listed in the form options.
