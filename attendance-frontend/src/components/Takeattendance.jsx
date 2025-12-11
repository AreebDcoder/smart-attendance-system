import { useState } from "react";
import axios from "axios";

const subjects = [
    "Data Design and Algorithm",
    "Artificial Intelligence",
    "Full Stack Web Development",
    "Linear Algebra"
];

export default function Takeattendance() {
    const [subject, setSubject] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async () => {
        if (!subject) {
            alert("Please select a subject");
            return;
        }

        setLoading(true);
        try {
            const res = await axios.post("http://127.0.0.1:5000/take-attendance", {
                subject,
            });

            alert(`Attendance completed. File: ${res.data.file}`);
        } catch (err) {
            alert("Error taking attendance");
            console.error(err);
        }
        setLoading(false);
    };

    return (
        <div className="container">
            <h2>Take Attendance</h2>
            <select value={subject} onChange={(e) => setSubject(e.target.value)}>
                <option value="">Select Subject</option>
                {subjects.map((sub, idx) => (
                    <option key={idx} value={sub}>
                        {sub}
                    </option>
                ))}
            </select>
            <button onClick={handleSubmit} disabled={loading}>
                {loading ? "Processing..." : "Start Attendance"}
            </button>
        </div>
    );
}
