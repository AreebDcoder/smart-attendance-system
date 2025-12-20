import { useState, useEffect } from "react";
import axios from "axios";
import styles from "../TakeAttendance.module.css";

const subjects = [
    "Data Design and Algorithm",
    "Artificial Intelligence",
    "Full Stack Web Development",
    "Linear Algebra"
];

export default function Takeattendance() {
    const [subject, setSubject] = useState("");
    const [loading, setLoading] = useState(false);
    const [classStarted, setClassStarted] = useState(false);
    const [attendanceRunning, setAttendanceRunning] = useState(false);
    const [results, setResults] = useState(null);

    useEffect(() => {
        checkStatus();
        const interval = setInterval(checkStatus, 2000);
        return () => clearInterval(interval);
    }, []);

    const checkStatus = async () => {
        try {
            const res = await axios.get("http://127.0.0.1:5000/attendance-status");
            setClassStarted(res.data.class_started);
            setAttendanceRunning(res.data.running);
        } catch (err) {
            console.error("Error checking status:", err);
        }
    };

    const handleStartClass = async () => {
        try {
            await axios.post("http://127.0.0.1:5000/start-class");
            setClassStarted(true);
        } catch (err) {
            alert("Error starting class");
        }
    };

    const handleEndClass = async () => {
        try {
            await axios.post("http://127.0.0.1:5000/end-class");
            setClassStarted(false);
            setResults(null);
        } catch (err) {
            alert("Error ending class");
        }
    };

    const handleStartAttendance = async () => {
        if (!subject) {
            alert("Please select a subject");
            return;
        }

        setLoading(true);
        setResults(null);

        try {
            await axios.post("http://127.0.0.1:5000/take-attendance", { subject });
            pollForResults();
        } catch (err) {
            alert(err.response?.data?.message || "Error taking attendance");
        } finally {
            setLoading(false);
        }
    };

    const pollForResults = () => {
        const interval = setInterval(async () => {
            try {
                const statusRes = await axios.get("http://127.0.0.1:5000/attendance-status");
                if (!statusRes.data.running && subject) {
                    clearInterval(interval);
                    fetchResults();
                }
            } catch (err) {
                console.error("Error polling:", err);
            }
        }, 2000);
    };

    const fetchResults = async () => {
        if (!subject) return;
        try {
            const res = await axios.post("http://127.0.0.1:5000/attendance-results", { subject });
            setResults(res.data);
        } catch (err) {
            console.error("Error fetching results:", err);
        }
    };

    return (
        <div className={styles.attendanceContainer}>
            <div className={styles.wrapper}>
                {/* Header */}
                <div className={styles.header}>
                    <div className={styles.iconBox}>📸</div>
                    <h1 className={styles.mainTitle}>Attendance System</h1>
                    <p className={styles.subtitle}>AI-Powered Face Recognition</p>
                </div>

                {/* Status Card */}
                <div className={`${styles.statusCard} ${classStarted ? styles.statusActive : styles.statusInactive}`}>
                    <div className={styles.statusContent}>
                        <div className={styles.statusInfo}>
                            <span className={styles.statusIcon}>{classStarted ? "✅" : "❌"}</span>
                            <div>
                                <p className={styles.statusText}>
                                    {classStarted ? "Class In Session" : "Class Not Started"}
                                </p>
                                {attendanceRunning && (
                                    <p className={styles.cameraStatus}>
                                        <span className={styles.pulseIndicator}></span>
                                        Camera Active - Press Q to Stop
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className={styles.buttonGroup}>
                            <button
                                onClick={handleStartClass}
                                disabled={classStarted}
                                className={`${styles.btn} ${classStarted ? '' : styles.btnPrimary}`}
                            >
                                Start Class
                            </button>
                            <button
                                onClick={handleEndClass}
                                disabled={!classStarted}
                                className={`${styles.btn} ${!classStarted ? '' : styles.btnDanger}`}
                            >
                                End Class
                            </button>
                        </div>
                    </div>
                </div>

                {/* Main Content */}
                <div className={styles.contentGrid}>
                    {/* Attendance Card */}
                    <div className={styles.card}>
                        <div className={styles.cardHeader}>
                            <div className={styles.cardIcon}>📚</div>
                            <h2 className={styles.cardTitle}>Take Attendance</h2>
                        </div>

                        <div className={styles.formGroup}>
                            <label className={styles.label}>Select Subject</label>
                            <select
                                value={subject}
                                onChange={(e) => setSubject(e.target.value)}
                                disabled={!classStarted || attendanceRunning}
                                className={styles.select}
                            >
                                <option value="">Choose a subject...</option>
                                {subjects.map((sub, idx) => (
                                    <option key={idx} value={sub}>{sub}</option>
                                ))}
                            </select>
                        </div>

                        <button
                            onClick={handleStartAttendance}
                            disabled={loading || !classStarted || attendanceRunning || !subject}
                            className={`${styles.btnLarge} ${loading || !classStarted || attendanceRunning || !subject ? '' : styles.btnGradient}`}
                        >
                            {loading ? "Starting Camera..." : attendanceRunning ? "📸 Camera Active" : "🎥 Start Attendance"}
                        </button>

                        <div className={styles.instructionsBox}>
                            <div className={styles.instructionsContent}>
                                <span className={styles.instructionsIcon}>💡</span>
                                <div>
                                    <p className={styles.instructionsTitle}>Quick Guide:</p>
                                    <ol className={styles.instructionsList}>
                                        <li>Start the class first</li>
                                        <li>Select your subject</li>
                                        <li>Click "Start Attendance"</li>
                                        <li>Position students in front of camera</li>
                                        <li>Press 'Q' to finish</li>
                                    </ol>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Stats Card */}
                    <div className={styles.card}>
                        <div className={styles.cardHeader}>
                            <div className={styles.cardIcon}>📊</div>
                            <h2 className={styles.cardTitle}>Statistics</h2>
                        </div>

                        {results ? (
                            <div>
                                <div className={styles.statsGrid}>
                                    <div className={`${styles.statBox} ${styles.statTotal}`}>
                                        <p className={`${styles.statNumber} ${styles.statNumberBlue}`}>
                                            {results.total_students}
                                        </p>
                                        <p className={styles.statLabel}>Total</p>
                                    </div>
                                    <div className={`${styles.statBox} ${styles.statPresent}`}>
                                        <p className={`${styles.statNumber} ${styles.statNumberGreen}`}>
                                            {results.present_count}
                                        </p>
                                        <p className={styles.statLabel}>Present</p>
                                    </div>
                                    <div className={`${styles.statBox} ${styles.statAbsent}`}>
                                        <p className={`${styles.statNumber} ${styles.statNumberRed}`}>
                                            {results.absent_count}
                                        </p>
                                        <p className={styles.statLabel}>Absent</p>
                                    </div>
                                </div>

                                <div className={styles.progressBox}>
                                    <p className={styles.progressSubject}>Subject: {subject}</p>
                                    <div className={styles.progressBar}>
                                        <div
                                            className={styles.progressFill}
                                            style={{ width: `${(results.present_count / results.total_students) * 100}%` }}
                                        ></div>
                                    </div>
                                    <p className={styles.progressText}>
                                        {Math.round((results.present_count / results.total_students) * 100)}% Attendance
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className={styles.emptyState}>
                                <span className={styles.emptyStateIcon}>📋</span>
                                <p className={styles.emptyStateText}>No attendance data yet</p>
                                <p className={styles.emptyStateSubtext}>Start taking attendance to see stats</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Results Section */}
                {results && (
                    <div className={styles.resultsSection}>
                        <h2 className={styles.resultsTitle}>Attendance Details</h2>
                        <div className={styles.resultsGrid}>
                            {results.present.length > 0 && (
                                <div className={`${styles.resultCard} ${styles.resultCardPresent}`}>
                                    <div className={styles.resultHeader}>
                                        <span className={styles.resultIcon}>✅</span>
                                        <h3 className={`${styles.resultTitle} ${styles.resultTitleGreen}`}>
                                            Present Students
                                        </h3>
                                    </div>
                                    <div className={styles.studentList}>
                                        {results.present.map((name, idx) => (
                                            <div key={idx} className={styles.studentItem}>
                                                <div className={`${styles.studentNumber} ${styles.studentNumberGreen}`}>
                                                    {idx + 1}
                                                </div>
                                                <span className={styles.studentName}>{name}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {results.absent.length > 0 && (
                                <div className={`${styles.resultCard} ${styles.resultCardAbsent}`}>
                                    <div className={styles.resultHeader}>
                                        <span className={styles.resultIcon}>❌</span>
                                        <h3 className={`${styles.resultTitle} ${styles.resultTitleRed}`}>
                                            Absent Students
                                        </h3>
                                    </div>
                                    <div className={styles.studentList}>
                                        {results.absent.map((name, idx) => (
                                            <div key={idx} className={styles.studentItem}>
                                                <div className={`${styles.studentNumber} ${styles.studentNumberRed}`}>
                                                    {idx + 1}
                                                </div>
                                                <span className={styles.studentName}>{name}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}