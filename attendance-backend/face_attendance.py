import os
import json
import cv2
import numpy as np
import face_recognition
from datetime import datetime
from openpyxl import Workbook

# ------------------------------
# Paths
# ------------------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PHOTOS_FOLDER = os.path.join(BASE_DIR, "photos")
STUDENTS_FILE = os.path.join(BASE_DIR, "students.json")


# ------------------------------
# Load Known Faces
# ------------------------------
def load_known_faces():
    if not os.path.exists(STUDENTS_FILE):
        with open(STUDENTS_FILE, "w") as f:
            json.dump({"students": []}, f, indent=4)

    with open(STUDENTS_FILE, "r") as f:
        try:
            students = json.load(f).get("students", [])
        except:
            students = []
            with open(STUDENTS_FILE, "w") as f2:
                json.dump({"students": []}, f2, indent=4)

    encodings, names, ids = [], [], []

    for student in students:
        path = os.path.join(PHOTOS_FOLDER, student["photo"])

        if not os.path.exists(path):
            print(f"❌ Missing photo: {path}")
            continue

        try:
            img = face_recognition.load_image_file(path)
            encoding = face_recognition.face_encodings(img)[0]

            encodings.append(encoding)
            names.append(student["name"])
            ids.append(student["id"])
        except:
            print(f"❌ No face detected in {path}")

    return encodings, names, ids


# ------------------------------
# Run Attendance (Webcam System)
# ------------------------------
def run_attendance(excel_filename):
    known_encodings, known_names, known_ids = load_known_faces()

    if not known_encodings:
        print("❌ No known faces loaded. Aborting.")
        return

    wb = Workbook()
    ws = wb.active
    ws.title = "Attendance"
    ws.append(["ID", "Name", "Time"])

    students_left = set(known_names)

    video = cv2.VideoCapture(0)

    while True:
        ret, frame = video.read()
        if not ret:
            break

        small = cv2.resize(frame, (0, 0), fx=0.5, fy=0.5)
        rgb = small[:, :, ::-1]

        locations = face_recognition.face_locations(rgb)
        encs = face_recognition.face_encodings(rgb, locations)

        for enc in encs:
            matches = face_recognition.compare_faces(
                known_encodings, enc, 0.55)
            dist = face_recognition.face_distance(known_encodings, enc)
            best = np.argmin(dist)

            name = "Unknown"

            if matches[best]:
                name = known_names[best]

                if name in students_left:
                    students_left.remove(name)

                    time_now = datetime.now().strftime("%H:%M:%S")
                    ws.append([known_ids[best], name, time_now])
                    wb.save(excel_filename)
                    print(f"✔ Marked {name} at {time_now}")

        for (top, right, bottom, left), name in zip(locations, [n for n in known_names]):
            top *= 2
            right *= 2
            bottom *= 2
            left *= 2
            cv2.rectangle(frame, (left, top), (right, bottom), (0, 255, 0), 2)

        cv2.imshow("Attendance System", frame)

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

    video.release()
    cv2.destroyAllWindows()
