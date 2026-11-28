import React, { useRef, useState, useEffect } from "react";
import axios from "axios";

function WasteClassifier() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [predicted, setPredicted] = useState("");
  const [confidence, setConfidence] = useState("");
  const [location, setLocation] = useState(null);
  const [address, setAddress] = useState("");
  const [cameraOn, setCameraOn] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // FIX 1: Revoked object URLs leak memory — track and clean them up
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  // AUTO GPS
  useEffect(() => {
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLocation({ lat, lng });

        try {
          const res = await axios.get(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
          );
          setAddress(res.data.display_name);
        } catch {
          setAddress("Location found, address unavailable");
        }
      },
      () => setError("Location access denied.")
    );
  }, []);

  // FILE UPLOAD
  const handleFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    // FIX 2: Revoke previous preview URL before creating a new one
    setPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(f);
    });
    setPredicted("");
    setConfidence("");
  };

  // START CAMERA — stream stored in ref so useEffect can assign it after render
  const streamRef = useRef(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      setCameraOn(true);
      setError("");
    } catch {
      setError("Camera access denied or unavailable.");
    }
  };

  // Assign stream to video element AFTER it becomes visible in the DOM
  useEffect(() => {
    if (cameraOn && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraOn]);

  // CAPTURE FROM CAMERA
  const capture = () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;

    // FIX 4: Guard against null refs and ensure video has dimensions
    if (!canvas || !video || !video.videoWidth) {
      setError("Camera not ready. Try again.");
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0);

    // FIX 5: canvas.toBlob is async — use blob param name to avoid shadowing outer 'file' state
    canvas.toBlob((capturedBlob) => {
      if (!capturedBlob) return;
      setFile(capturedBlob);
      setPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(capturedBlob);
      });
    });

    // FIX 6: Stop all tracks properly
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    video.srcObject = null;
    setCameraOn(false);
    setPredicted("");
    setConfidence("");
  };

  // SPEECH
  const speak = (text) => {
    if (!window.speechSynthesis) return;
    const msg = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(msg);
  };

  // PREDICT
  const predict = async () => {
    if (!file) {
      setError("Please upload or capture an image first.");
      return;
    }

    // FIX 7: Safely read from localStorage — JSON.parse can throw
    let username = "anonymous";
    try {
      const user = JSON.parse(localStorage.getItem("user"));
      username = user?.name || "anonymous";
    } catch {
      username = "anonymous";
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("username", username);
    formData.append("lat", location?.lat ?? "");
    formData.append("lng", location?.lng ?? "");
    formData.append("address", address);

    setLoading(true);
    setError("");

    try {
      const res = await axios.post("http://localhost:8000/predict", formData);

      const waste = res.data.waste_type;
      // FIX 8: Confidence may already be 0–100; guard against undefined
      const conf = res.data.confidence != null
        ? (res.data.confidence * 100).toFixed(2)
        : "N/A";

      setPredicted(waste);
      setConfidence(conf);
      speak(`${waste} detected`);
    } catch (err) {
      // FIX 9: Show meaningful error instead of silent failure
      setError(
        err.response?.data?.detail ||
        "Prediction failed. Is the server running at localhost:8000?"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h2 style={styles.title}>AI Waste Scanner</h2>

        {preview && (
          <img src={preview} style={styles.image} alt="Waste preview" />
        )}

        <label style={styles.fileLabel}>
          Choose File
          <input
            type="file"
            accept="image/*"
            onChange={handleFile}
            style={{ display: "none" }}
          />
        </label>

        {/* Always in DOM so ref is available; hidden when camera is off */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          style={{ ...styles.video, display: cameraOn ? "block" : "none" }}
        />
        <canvas ref={canvasRef} style={{ display: "none" }} />

        <div style={styles.row}>
          <button style={styles.blue} onClick={startCamera} disabled={cameraOn}>
            Camera
          </button>
          <button style={styles.blue} onClick={capture} disabled={!cameraOn}>
            Capture
          </button>
        </div>

        {address && (
          <div style={styles.location}>
            {/* FIX 11: Slice on empty string is safe; removed hardcoded "..." */}
            {address.length > 60 ? `${address.slice(0, 60)}…` : address}
          </div>
        )}

        {error && <p style={styles.error}>{error}</p>}

        <button style={styles.green} onClick={predict} disabled={loading}>
          {loading ? "Predicting…" : "Predict"}
        </button>

        {predicted && (
          <div style={styles.result}>
            <h3>{predicted}</h3>
            <div style={styles.bar}>
              <div
                style={{
                  ...styles.fill,
                  // FIX 12: Clamp width to 0–100% to prevent overflow on bad API data
                  width: `${Math.min(100, Math.max(0, parseFloat(confidence)))}%`,
                }}
              />
            </div>
            <p>{confidence}% confidence</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default WasteClassifier;

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background: "linear-gradient(135deg, #4CAF50, #2E7D32)",
  },
  card: {
    background: "white",
    padding: "25px",
    borderRadius: "20px",
    width: "380px",
    boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
    textAlign: "center",
  },
  title: {
    marginBottom: 15,
  },
  image: {
    width: "100%",
    height: "200px",
    borderRadius: "10px",
    objectFit: "cover",
    marginBottom: "10px",
  },
  video: {
    width: "100%",
    borderRadius: "10px",
    marginTop: "10px",
  },
  fileLabel: {
    display: "block",
    marginTop: 12,
    padding: "10px 0",
    width: "100%",
    background: "#f0f0f0",
    color: "#333",
    border: "2px dashed #4CAF50",
    borderRadius: 10,
    cursor: "pointer",
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: "0.5px",
    transition: "background 0.2s, border-color 0.2s",
  },
  row: {
    display: "flex",
    gap: 10,
    marginTop: 10,
  },
  blue: {
    flex: 1,
    padding: 10,
    background: "#2196F3",
    color: "white",
    border: "none",
    borderRadius: 10,
    cursor: "pointer",
    opacity: 1,
  },
  green: {
    marginTop: 10,
    width: "100%",
    padding: 12,
    background: "#4CAF50",
    color: "white",
    border: "none",
    borderRadius: 10,
    fontWeight: "bold",
    cursor: "pointer",
  },
  location: {
    marginTop: 10,
    fontSize: 12,
    color: "#555",
  },
  error: {
    marginTop: 8,
    fontSize: 13,
    color: "#c0392b",
  },
  result: {
    marginTop: 15,
  },
  bar: {
    height: 10,
    background: "#eee",
    borderRadius: 5,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    background: "linear-gradient(90deg, #4CAF50, #81C784)",
    transition: "width 0.4s ease",
  },
};