import os
import json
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
    students = load_students().get("students", [])

    name = request.form.get("name")
    photo = request.files.get("photo")

    if not name or not photo:
        return jsonify({"error": "Name & Photo required"}), 400

    new_id = students[-1]["id"] + 1 if students else 1

    filename = f"{name.replace(' ', '_')}_{new_id}.jpg"
    save_path = os.path.join(PHOTOS_FOLDER, filename)
    photo.save(save_path)

    students.append({
        "id": new_id,
        "name": name.lower(),
        "photo": filename
    })

    save_students({"students": students})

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
@app.route("/end-class", methods=["POST"])
def end_class():
    global CLASS_STARTED
    CLASS_STARTED = False
    return jsonify({"message": "Class has ended"})


# ------------------------------
# API — Take Attendance
# ------------------------------
@app.route("/take-attendance", methods=["POST"])
def take_attendance():
    global CLASS_STARTED

    if not CLASS_STARTED:
        return jsonify({"message": "Class has not started yet"}), 200

    data = request.get_json()
    subject = data.get("subject")

    if not subject:
        return jsonify({"error": "Subject required"}), 400

    excel_file = os.path.join(BASE_DIR, f"attendance_{subject}.xlsx")

    # Run webcam
    run_attendance(excel_file)

    # Load students list
    students = load_students()["students"]
    all_names = set([s["name"] for s in students])

    # Read excel for present list
    present = set()
    wb = load_workbook(excel_file)
    ws = wb.active

    for row in ws.iter_rows(min_row=2, values_only=True):
        present.add(row[1])

    absent = list(all_names - present)

    return jsonify({
        "message": "Attendance completed",
        "present": list(present),
        "absent": absent,
        "file": excel_file
    })


# ------------------------------
# Start Server
# ------------------------------
if __name__ == "__main__":
    if not os.path.exists(PHOTOS_FOLDER):
        os.makedirs(PHOTOS_FOLDER)

    app.run(host="0.0.0.0", port=5000, debug=True)
