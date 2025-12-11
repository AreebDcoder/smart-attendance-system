import { useState } from "react";
import axios from "axios";

export default function AddStudent() {
    const [name, setName] = useState("");
    const [photo, setPhoto] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async () => {
        if (!name || !photo) {
            alert("Please enter name and upload photo");
            return;
        }

        const formData = new FormData();
        formData.append("name", name);
        formData.append("photo", photo);

        setLoading(true);
        try {
            const res = await axios.post("http://127.0.0.1:5000/add-student", formData, {
                headers: { "Content-Type": "multipart/form-data" },
            });

            alert(`Student added with ID: ${res.data.id}`);
            setName("");
            setPhoto(null);
        } catch (err) {
            alert("Error adding student");
            console.error(err);
        }
        setLoading(false);
    };

    return (
        <div className="container">
            <h2>Add New Student</h2>
            <input
                type="text"
                placeholder="Student Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
            />
            <input
                type="file"
                accept="image/*"
                onChange={(e) => setPhoto(e.target.files[0])}
            />
            <button onClick={handleSubmit} disabled={loading}>
                {loading ? "Uploading..." : "Add Student"}
            </button>
        </div>
    );
}
