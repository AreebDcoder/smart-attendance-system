import { useState } from "react";
import axios from "axios";
import styles from "../AddStudent.module.css";

export default function AddStudent() {
    const [name, setName] = useState("");
    const [photo, setPhoto] = useState(null);
    const [photoPreview, setPhotoPreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(null);
    const [error, setError] = useState(null);

    const handlePhotoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setPhoto(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setPhotoPreview(reader.result);
            };
            reader.readAsDataURL(file);
            setError(null);
        }
    };

    const removePhoto = () => {
        setPhoto(null);
        setPhotoPreview(null);
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!name || !photo) {
            setError("Please enter name and upload photo");
            return;
        }

        const formData = new FormData();
        formData.append("name", name);
        formData.append("photo", photo);

        setLoading(true);
        setError(null);
        setSuccess(null);

        try {
            const res = await axios.post("http://127.0.0.1:5000/add-student", formData, {
                headers: { "Content-Type": "multipart/form-data" },
            });

            setSuccess(`Student "${name}" added successfully with ID: ${res.data.id}`);
            setName("");
            setPhoto(null);
            setPhotoPreview(null);

            setTimeout(() => setSuccess(null), 5000);
        } catch (err) {
            setError(err.response?.data?.error || "Error adding student");
            console.error(err);
        }
        setLoading(false);
    };

    return (
        <div className={styles.addStudentContainer}>
            <div className={styles.wrapper}>
                <div className={styles.card}>
                    {/* Header */}
                    <div className={styles.header}>
                        <div className={styles.iconBox}>👤</div>
                        <h1 className={styles.title}>Add New Student</h1>
                        <p className={styles.subtitle}>Register a student for attendance tracking</p>
                    </div>

                    {/* Success Message */}
                    {success && (
                        <div className={styles.successMessage}>
                            <span className={styles.successIcon}>✅</span>
                            <div className={styles.successText}>
                                <p className={styles.successTextMain}>Success!</p>
                                <p className={styles.successTextSub}>{success}</p>
                            </div>
                        </div>
                    )}

                    {/* Error Message */}
                    {error && (
                        <div className={styles.errorMessage}>
                            <span className={styles.errorIcon}>❌</span>
                            <p className={styles.errorText}>{error}</p>
                        </div>
                    )}

                    {/* Form */}
                    <form onSubmit={handleSubmit} className={styles.form}>
                        {/* Name Input */}
                        <div className={styles.formGroup}>
                            <label className={styles.label}>
                                <span className={styles.labelIcon}>✏️</span>
                                Student Name
                            </label>
                            <input
                                type="text"
                                placeholder="Enter student's full name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className={styles.input}
                                disabled={loading}
                            />
                        </div>

                        {/* Photo Upload */}
                        <div className={styles.formGroup}>
                            <label className={styles.label}>
                                <span className={styles.labelIcon}>📷</span>
                                Student Photo
                            </label>

                            {!photoPreview ? (
                                <div className={styles.fileInputWrapper}>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handlePhotoChange}
                                        className={styles.fileInput}
                                        disabled={loading}
                                    />
                                    <div className={styles.fileInputLabel}>
                                        <span className={styles.uploadIcon}>📤</span>
                                        <div className={styles.uploadText}>
                                            <span className={styles.uploadTextMain}>
                                                Click to upload photo
                                            </span>
                                            <span className={styles.uploadTextSub}>
                                                PNG, JPG or JPEG (MAX. 10MB)
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className={styles.previewContainer}>
                                    <img
                                        src={photoPreview}
                                        alt="Preview"
                                        className={styles.previewImage}
                                    />
                                    <div className={styles.previewInfo}>
                                        <p className={styles.previewName}>{photo.name}</p>
                                        <p className={styles.previewSize}>{formatFileSize(photo.size)}</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={removePhoto}
                                        className={styles.removeBtn}
                                        disabled={loading}
                                    >
                                        Remove
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading || !name || !photo}
                            className={styles.submitBtn}
                        >
                            {loading ? (
                                <>
                                    <div className={styles.spinner}></div>
                                    Uploading...
                                </>
                            ) : (
                                <>
                                    <span className={styles.submitBtnIcon}>➕</span>
                                    Add Student
                                </>
                            )}
                        </button>
                    </form>

                    {/* Info Box */}
                    <div className={styles.infoBox}>
                        <div className={styles.infoContent}>
                            <span className={styles.infoIcon}>💡</span>
                            <div className={styles.infoText}>
                                <p className={styles.infoTitle}>Tips for best results:</p>
                                <ul className={styles.infoList}>
                                    <li>Use a clear, front-facing photo</li>
                                    <li>Ensure good lighting</li>
                                    <li>Face should be clearly visible</li>
                                    <li>Avoid sunglasses or face coverings</li>
                                    <li>Use high-quality images for better recognition</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}