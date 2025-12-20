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
        data = json.load(f)

    encodings = []
    names = []
    ids = []

    for student in data["students"]:
        img_path = os.path.join(PHOTOS_FOLDER, student["photo"])

        if not os.path.exists(img_path):
            print(f"❌ Missing image: {img_path}")
            continue

        image = face_recognition.load_image_file(img_path)
        enc = face_recognition.face_encodings(image)

        if len(enc) == 0:
            print(f"❌ No face found in {img_path}")
            continue

        encodings.append(enc[0])
        names.append(student["name"])
        ids.append(student["id"])

    return encodings, names, ids


# ------------------------------
# Webcam Attendance
# ------------------------------
def run_attendance(excel_filename):
    known_encodings, known_names, known_ids = load_known_faces()

    if not known_encodings:
        print("❌ No students registered.")
        return False

    wb = Workbook()
    ws = wb.active
    ws.title = "Attendance"
    ws.append(["ID", "Name", "Time"])

    remaining = set(known_names)

    # Try to open camera with error handling
    video = cv2.VideoCapture(0)

    if not video.isOpened():
        print("❌ ERROR: Could not open camera")
        return False

    # Set camera properties for better performance
    video.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
    video.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)

    print("✅ Camera opened successfully")
    print("Press 'q' to quit")
    print(f"Waiting for {len(remaining)} students: {', '.join(remaining)}")

    # Create window with specific properties
    window_name = "Attendance System - Press Q to Quit"
    cv2.namedWindow(window_name, cv2.WINDOW_NORMAL)
    cv2.setWindowProperty(window_name, cv2.WND_PROP_TOPMOST, 1)

    frame_count = 0
    process_every_n_frames = 5  # Process every 5th frame for better performance

    try:
        while True:
            ret, frame = video.read()
            if not ret:
                print("❌ Failed to grab frame")
                break

            frame_count += 1

            # Only process face recognition every N frames
            if frame_count % process_every_n_frames == 0:
                small = cv2.resize(frame, (0, 0), fx=0.5, fy=0.5)
                rgb = small[:, :, ::-1]

                locations = face_recognition.face_locations(rgb)
                encodings = face_recognition.face_encodings(rgb, locations)

                face_names = []

                for enc in encodings:
                    matches = face_recognition.compare_faces(
                        known_encodings, enc, 0.55)
                    distances = face_recognition.face_distance(
                        known_encodings, enc)

                    name = "Unknown"

                    if len(distances) > 0:
                        best = np.argmin(distances)
                        if matches[best]:
                            name = known_names[best]

                            if name in remaining:
                                remaining.remove(name)
                                time_now = datetime.now().strftime("%H:%M:%S")
                                ws.append([known_ids[best], name, time_now])
                                wb.save(excel_filename)
                                print(f"✔ Marked {name} at {time_now}")
                                print(f"Remaining: {len(remaining)} students")

                    face_names.append(name)

                # Draw boxes
                for (top, right, bottom, left), name in zip(locations, face_names):
                    top *= 2
                    right *= 2
                    bottom *= 2
                    left *= 2

                    color = (0, 255, 0) if name != "Unknown" else (0, 0, 255)

                    cv2.rectangle(frame, (left, top),
                                  (right, bottom), color, 2)
                    cv2.putText(
                        frame,
                        name,
                        (left, top - 10),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.8,
                        color,
                        2
                    )

            # Add status text
            status_text = f"Remaining: {len(remaining)}/{len(known_names)}"
            cv2.putText(frame, status_text, (10, 30),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)

            cv2.imshow(window_name, frame)

            # Check for 'q' key press
            key = cv2.waitKey(1) & 0xFF
            if key == ord("q") or key == ord("Q"):
                print("Exiting...")
                break

    except Exception as e:
        print(f"❌ Error during attendance: {e}")
        return False
    finally:
        video.release()
        cv2.destroyAllWindows()
        print("Camera released")

    return True
