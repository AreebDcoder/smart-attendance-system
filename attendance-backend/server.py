import os
import json
import threading
from flask import Flask, request, jsonify
from flask_cors import CORS
from face_attendance import run_attendance
from openpyxl import load_workbook

# ------------------------------
# Paths
# ------------------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STUDENTS_FILE = os.path.join(BASE_DIR, "students.json")
PHOTOS_FOLDER = os.path.join(BASE_DIR, "photos")

# ------------------------------
# Flask Setup
# ------------------------------
app = Flask(__name__)
CORS(app)

# ------------------------------
# Class State
# ------------------------------
CLASS_STARTED = False
ATTENDANCE_RUNNING = False


# ------------------------------
# File Helpers
# ------------------------------
def load_students():
    if not os.path.exists(STUDENTS_FILE):
        with open(STUDENTS_FILE, "w") as f:
            json.dump({"students": []}, f)

    with open(STUDENTS_FILE, "r") as f:
        return json.load(f)


def save_students(data):
    with open(STUDENTS_FILE, "w") as f:
        json.dump(data, f, indent=4)


# ------------------------------
# API — Add Student
# ------------------------------
@app.route("/add-student", methods=["POST"])
def add_student():
    students_data = load_students().get("students", [])

    name = request.form.get("name")
    photo = request.files.get("photo")

    if not name or not photo:
        return jsonify({"error": "Name & Photo required"}), 400

    new_id = students_data[-1]["id"] + 1 if students_data else 1

    filename = f"{name.replace(' ', '_')}_{new_id}.jpg"
    save_path = os.path.join(PHOTOS_FOLDER, filename)
    photo.save(save_path)

    students_data.append({
        "id": new_id,
        "name": name.lower(),
        "photo": filename
    })

    save_students({"students": students_data})

    return jsonify({"message": "Student added", "id": new_id})


# ------------------------------
# API — Start Class
# ------------------------------
@app.route("/start-class", methods=["POST"])
def start_class():
    global CLASS_STARTED
    CLASS_STARTED = True
    return jsonify({"message": "Class has started"})


# ------------------------------
# API — End Class
# ------------------------------
@app.route("/end-class", methods=["GET", "POST"])
def end_class():
    global CLASS_STARTED
    CLASS_STARTED = False
    return jsonify({"message": "Class has ended"})


# ------------------------------
# Background Attendance Runner
# ------------------------------
def run_attendance_background(excel_file, subject):
    global ATTENDANCE_RUNNING
    try:
        print(f"\n{'='*50}")
        print(f"Starting attendance for: {subject}")
        print(f"Excel file: {excel_file}")
        print(f"{'='*50}\n")

        success = run_attendance(excel_file)

        if success:
            print(f"\n✅ Attendance completed for {subject}")
        else:
            print(f"\n❌ Attendance failed for {subject}")

    except Exception as e:
        print(f"❌ Error in attendance: {e}")
    finally:
        ATTENDANCE_RUNNING = False


# ------------------------------
# API — Take Attendance
# ------------------------------
@app.route("/take-attendance", methods=["POST"])
def take_attendance():
    global CLASS_STARTED, ATTENDANCE_RUNNING

    if not CLASS_STARTED:
        return jsonify({
            "error": "Class has not started yet",
            "message": "Please start the class first before taking attendance"
        }), 200  # Changed to 200 so frontend doesn't see it as error

    if ATTENDANCE_RUNNING:
        return jsonify({
            "error": "Attendance is already running",
            "message": "Camera is already active. Press Q to stop it first."
        }), 200

    data = request.get_json()
    subject = data.get("subject")

    if not subject:
        return jsonify({
            "error": "Subject required",
            "message": "Please select a subject"
        }), 400

    # Check if students are registered
    students = load_students()
    if not students.get("students"):
        return jsonify({
            "error": "No students registered",
            "message": "Please add students first before taking attendance"
        }), 200

    excel_filename = f"attendance_{subject}.xlsx"
    excel_file = os.path.join(BASE_DIR, excel_filename)

    # Run attendance in background thread
    ATTENDANCE_RUNNING = True
    thread = threading.Thread(
        target=run_attendance_background,
        args=(excel_file, subject),
        daemon=True
    )
    thread.start()

    return jsonify({
        "message": "Camera started! Look for the OpenCV window and press Q to stop.",
        "file": excel_filename,
        "status": "running",
        "students_count": len(students.get("students", []))
    })


# ------------------------------
# API — Check Attendance Status
# ------------------------------
@app.route("/attendance-status", methods=["GET"])
def attendance_status():
    return jsonify({
        "running": ATTENDANCE_RUNNING,
        "class_started": CLASS_STARTED
    })


# ------------------------------
# API — Get Attendance Results
# ------------------------------
@app.route("/attendance-results", methods=["POST"])
def get_results():
    data = request.get_json()
    subject = data.get("subject")

    if not subject:
        return jsonify({"error": "Subject required"}), 400

    excel_file = os.path.join(BASE_DIR, f"attendance_{subject}.xlsx")

    if not os.path.exists(excel_file):
        return jsonify({"error": "No attendance record found"}), 404

    # Load students list
    students = load_students()["students"]
    all_names = set([s["name"] for s in students])

    # Read excel for present list
    present = set()
    wb = load_workbook(excel_file)
    ws = wb.active

    for row in ws.iter_rows(min_row=2, values_only=True):
        if row[1]:  # Check if name exists
            present.add(row[1])

    absent = list(all_names - present)

    return jsonify({
        "present": list(present),
        "absent": absent,
        "total_students": len(all_names),
        "present_count": len(present),
        "absent_count": len(absent)
    })


# ------------------------------
# Start Server
# ------------------------------
if __name__ == "__main__":
    if not os.path.exists(PHOTOS_FOLDER):
        os.makedirs(PHOTOS_FOLDER)

    print("\n" + "="*60)
    print("🎓 Attendance System Server Starting")
    print("="*60)
    print(f"📁 Photos folder: {PHOTOS_FOLDER}")
    print(f"📝 Students file: {STUDENTS_FILE}")
    print("="*60 + "\n")

    app.run(host="0.0.0.0", port=5000, debug=True, use_reloader=False)
