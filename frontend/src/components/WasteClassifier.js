
import React, { useRef, useState, useEffect } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { motion } from "framer-motion";

import {
  ScanLine,
  UploadCloud,
  Camera,
  Image as ImageIcon,
  X,
  MapPin,
  LocateFixed,
  Leaf,
  Sparkles,
  CheckCircle,
  AlertCircle,
  LoaderCircle,
  RefreshCw,
  Volume2,
  VolumeX,
  Recycle,
  Trophy,
  ArrowRight,
  Lock,
} from "lucide-react";

import DashboardLayout from "./DashboardLayout";

const API_URL = "http://localhost:8000";
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const LOCATION_MAX_AGE = 120000;

// =========================
// WASTE CATEGORY INFORMATION
// =========================

const wasteInfo = {
  organic: {
    label: "Organic Waste",
    color: "#16a34a",
    background: "#f0fdf4",
    tip: "Place organic waste in a compost or biodegradable waste bin.",
  },

  plastic: {
    label: "Plastic",
    color: "#2563eb",
    background: "#eff6ff",
    tip: "Clean and separate recyclable plastic before disposal.",
  },

  paper: {
    label: "Paper",
    color: "#ca8a04",
    background: "#fefce8",
    tip: "Keep recyclable paper clean and dry.",
  },

  metal: {
    label: "Metal",
    color: "#475569",
    background: "#f1f5f9",
    tip: "Send metal waste to an appropriate recycling facility.",
  },

  glass: {
    label: "Glass",
    color: "#0891b2",
    background: "#ecfeff",
    tip: "Separate glass carefully and avoid handling broken pieces directly.",
  },

  cardboard: {
    label: "Cardboard",
    color: "#a16207",
    background: "#fefce8",
    tip: "Flatten cardboard boxes and keep them dry for recycling.",
  },

  e_waste: {
    label: "Electronic Waste",
    color: "#7c3aed",
    background: "#f5f3ff",
    tip: "Dispose of electronics through an authorized e-waste collection center.",
  },

  trash: {
    label: "General Waste",
    color: "#dc2626",
    background: "#fef2f2",
    tip: "Follow local guidelines for non-recyclable waste disposal.",
  },
};

// =========================
// LOCATION VALIDATION
// =========================

const isValidLocation = (location) =>
  Boolean(
    location &&
      Number.isFinite(location.lat) &&
      Number.isFinite(location.lng) &&
      Number.isFinite(location.accuracy) &&
      Number.isFinite(location.capturedAt) &&
      location.lat >= -90 &&
      location.lat <= 90 &&
      location.lng >= -180 &&
      location.lng <= 180 &&
      location.accuracy >= 0
  );

// =========================
// MAIN COMPONENT
// =========================

function WasteClassifier() {
  // Image and prediction states
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [predicted, setPredicted] = useState("");
  const [confidence, setConfidence] = useState(null);
  const [reward, setReward] = useState(null);

  // Location states
  const [location, setLocation] = useState(null);
  const [address, setAddress] = useState("");
  const [locating, setLocating] = useState(false);
  const [addressLoading, setAddressLoading] = useState(false);
  const [locationError, setLocationError] = useState("");

  // Scanner states
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  // References
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const mountedRef = useRef(true);

  const requestRef = useRef(null);
  const addressRequestRef = useRef(null);
  const locationRequestRef = useRef(0);
  const predictionInFlightRef = useRef(false);

  // =========================
  // COMPONENT CLEANUP
  // =========================

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      locationRequestRef.current += 1;

      streamRef.current?.getTracks().forEach(
        (track) => track.stop()
      );

      requestRef.current?.abort();
      addressRequestRef.current?.abort();

      window.speechSynthesis?.cancel();
    };
  }, []);

  // =========================
  // IMAGE PREVIEW
  // =========================

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }

    const url = URL.createObjectURL(file);

    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  // =========================
  // ATTACH CAMERA STREAM
  // =========================

  useEffect(() => {
    if (
      cameraOn &&
      videoRef.current &&
      streamRef.current
    ) {
      videoRef.current.srcObject = streamRef.current;

      videoRef.current.play().catch(() => {});
    }
  }, [cameraOn]);

  // =========================
  // STOP CAMERA
  // =========================

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(
      (track) => track.stop()
    );

    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraOn(false);
  };

  // =========================
  // CLEAR PREVIOUS LOCATION
  // =========================

  const clearLocation = () => {
    locationRequestRef.current += 1;

    addressRequestRef.current?.abort();

    setLocation(null);
    setAddress("");
    setLocationError("");
    setLocating(false);
    setAddressLoading(false);
  };

  // =========================
  // MANDATORY GPS LOCATION
  // =========================

  const getLocation = () => {
    if (predictionInFlightRef.current) return;

    const requestId = ++locationRequestRef.current;

    addressRequestRef.current?.abort();

    const isActive = () =>
      mountedRef.current &&
      requestId === locationRequestRef.current;

    setLocation(null);
    setAddress("");
    setLocationError("");
    setAddressLoading(false);

    if (!window.isSecureContext) {
      setLocating(false);

      setLocationError(
        "Location requires HTTPS or localhost."
      );

      return;
    }

    if (!navigator.geolocation) {
      setLocating(false);

      setLocationError(
        "Location services are unavailable in this browser."
      );

      return;
    }

    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        if (!isActive()) return;

        const detectedLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          capturedAt: position.timestamp,
        };

        if (!isValidLocation(detectedLocation)) {
          setLocating(false);

          setLocationError(
            "Invalid location received. Please try again."
          );

          return;
        }

        setLocation(detectedLocation);
        setLocating(false);
        setLocationError("");
        setAddressLoading(true);

        const controller = new AbortController();

        addressRequestRef.current = controller;

        // =========================
        // REVERSE GEOCODING
        // Coordinates to full address
        // =========================

        try {
          const response = await axios.get(
            "https://nominatim.openstreetmap.org/reverse",
            {
              params: {
                format: "jsonv2",
                lat: detectedLocation.lat,
                lon: detectedLocation.lng,
                addressdetails: 1,
                "accept-language": "en",
              },

              timeout: 10000,
              signal: controller.signal,
            }
          );

          if (!isActive()) return;

          const fullAddress =
            response.data?.display_name;

          setAddress(
            typeof fullAddress === "string"
              ? fullAddress.trim().slice(0, 1000)
              : ""
          );

        } catch (err) {
          if (!isActive() || axios.isCancel(err)) {
            return;
          }

          console.warn(
            "Address lookup unavailable:",
            err.message
          );

          // Valid GPS remains available
          // even if address lookup fails.
          setAddress("");

        } finally {
          if (isActive()) {
            setAddressLoading(false);

            toast.success(
              "Location detected successfully."
            );
          }
        }
      },

      (err) => {
        if (!isActive()) return;

        setLocation(null);
        setAddress("");
        setLocating(false);
        setAddressLoading(false);

        let message;

        switch (err.code) {
          case 1:
            message =
              "Location permission denied. Allow location access in your browser settings.";
            break;

          case 2:
            message =
              "Current location unavailable. Enable device location and retry.";
            break;

          case 3:
            message =
              "Location request timed out. Please try again.";
            break;

          default:
            message =
              "Unable to detect your current location.";
        }

        setLocationError(message);
        toast.error(message);
      },

      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0,
      }
    );
  };

  // =========================
  // SELECT IMAGE
  // =========================

  const selectFile = (selectedFile) => {
    if (
      !selectedFile ||
      loading ||
      cameraStarting ||
      predictionInFlightRef.current
    ) {
      return;
    }

    if (!selectedFile.type?.startsWith("image/")) {
      toast.error("Please select an image file.");
      return;
    }

    if (selectedFile.size > MAX_IMAGE_SIZE) {
      toast.error("Image size must be 10 MB or less.");
      return;
    }

    stopCamera();

    setFile(selectedFile);
    setPredicted("");
    setConfidence(null);
    setReward(null);
    setError("");

    window.speechSynthesis?.cancel();

    // Automatically detect fresh location
    // for every new image.
    getLocation();
  };

  // =========================
  // FILE INPUT
  // =========================

  const handleFile = (event) => {
    selectFile(event.target.files?.[0]);

    event.target.value = "";
  };

  // =========================
  // DRAG AND DROP
  // =========================

  const handleDrop = (event) => {
    event.preventDefault();

    setDragging(false);

    if (!loading && !cameraStarting) {
      selectFile(event.dataTransfer.files?.[0]);
    }
  };

  // =========================
  // START CAMERA
  // =========================

  const startCamera = async () => {
    if (
      loading ||
      cameraStarting ||
      cameraOn ||
      predictionInFlightRef.current
    ) {
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error(
        "Camera is unavailable in this browser."
      );

      return;
    }

    setCameraStarting(true);

    try {
      const stream =
        await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: {
              ideal: "environment",
            },
          },
          audio: false,
        });

      if (!mountedRef.current) {
        stream.getTracks().forEach(
          (track) => track.stop()
        );

        return;
      }

      streamRef.current = stream;

      clearLocation();

      setFile(null);
      setPredicted("");
      setConfidence(null);
      setReward(null);
      setError("");

      setCameraOn(true);

    } catch {
      if (mountedRef.current) {
        toast.error(
          "Camera access denied or unavailable."
        );
      }

    } finally {
      if (mountedRef.current) {
        setCameraStarting(false);
      }
    }
  };

  // =========================
  // CAPTURE CAMERA IMAGE
  // =========================

  const capture = () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;

    if (
      !canvas ||
      !video ||
      !video.videoWidth
    ) {
      toast.error(
        "Camera not ready. Please try again."
      );

      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");

    if (!context) return;

    context.drawImage(video, 0, 0);

    canvas.toBlob(
      (blob) => {
        if (!blob || !mountedRef.current) return;

        const capturedFile = new File(
          [blob],
          "captured-waste.jpg",
          {
            type: "image/jpeg",
          }
        );

        selectFile(capturedFile);
      },

      "image/jpeg",
      0.9
    );
  };

  // =========================
  // VOICE ANNOUNCEMENT
  // =========================

  const speak = (text) => {
    if (
      !voiceEnabled ||
      !window.speechSynthesis ||
      !window.SpeechSynthesisUtterance
    ) {
      return;
    }

    try {
      window.speechSynthesis.cancel();

      const message =
        new SpeechSynthesisUtterance(text);

      message.rate = 0.95;
      message.lang = "en-IN";

      window.speechSynthesis.speak(message);

    } catch {
      // Voice errors should not affect scanning.
    }
  };

  // =========================
  // RESET SCANNER
  // =========================

  const resetScanner = () => {
    if (
      loading ||
      cameraStarting ||
      predictionInFlightRef.current
    ) {
      return;
    }

    stopCamera();

    setFile(null);
    setPredicted("");
    setConfidence(null);
    setReward(null);
    setError("");

    clearLocation();

    window.speechSynthesis?.cancel();

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // =========================
  // AI PREDICTION
  // =========================

  const predict = async () => {
    if (
      loading ||
      predicted ||
      cameraOn ||
      cameraStarting ||
      predictionInFlightRef.current
    ) {
      return;
    }

    if (!file) {
      toast.error(
        "Upload or capture an image first."
      );

      return;
    }

    if (locating || addressLoading) {
      toast.error(
        "Please wait for location detection."
      );

      return;
    }

    // Mandatory location validation
    if (!isValidLocation(location)) {
      const message =
        "Current location is mandatory for waste scanning.";

      setLocationError(message);
      toast.error(message);

      return;
    }

    // Prevent outdated location submission
    if (
      Date.now() - location.capturedAt >
      LOCATION_MAX_AGE
    ) {
      toast.error(
        "Location expired. Detecting current location again."
      );

      getLocation();

      return;
    }

    // Check logged-in user
    let user;

    try {
      user = JSON.parse(
        localStorage.getItem("user")
      );

    } catch {
      user = null;
    }

    if (!user?.name) {
      toast.error("Please log in again.");
      return;
    }

    // Prepare multipart request
    const formData = new FormData();

    formData.append("file", file);
    formData.append("username", user.name);

    formData.append(
      "lat",
      String(location.lat)
    );

    formData.append(
      "lng",
      String(location.lng)
    );

    formData.append(
      "accuracy",
      String(location.accuracy)
    );

    formData.append(
      "address",
      address.trim()
    );

    const controller = new AbortController();

    requestRef.current = controller;
    predictionInFlightRef.current = true;

    setLoading(true);
    setError("");
    setPredicted("");
    setConfidence(null);
    setReward(null);

    try {
      const response = await axios.post(
        `${API_URL}/predict`,
        formData,
        {
          signal: controller.signal,
        }
      );

      if (!mountedRef.current) return;

      const data = response.data;
      const waste = data?.waste_type;

      if (
        typeof waste !== "string" ||
        !waste.trim()
      ) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "The AI server returned no prediction."
        );
      }

      // Normalize confidence percentage
      const rawConfidence = data.confidence;

      const numericConfidence =
        Number(rawConfidence);

      const percentage =
        rawConfidence != null &&
        Number.isFinite(numericConfidence)
          ? Math.min(
              100,
              Math.max(
                0,
                numericConfidence <= 1
                  ? numericConfidence * 100
                  : numericConfidence
              )
            )
          : null;

      // Store actual backend reward values
      setReward({
        earnedPoints:
          typeof data.earnedPoints === "number" &&
          Number.isFinite(data.earnedPoints)
            ? data.earnedPoints
            : null,

        totalPoints:
          typeof data.totalPoints === "number" &&
          Number.isFinite(data.totalPoints)
            ? data.totalPoints
            : null,

        badges: Array.isArray(data.badges)
          ? data.badges
          : [],
      });

      setPredicted(waste);
      setConfidence(percentage);

      toast.success(
        "Waste classified successfully!"
      );

      speak(
        `${wasteInfo[waste]?.label || waste} detected`
      );

    } catch (err) {
      if (
        !mountedRef.current ||
        axios.isCancel(err)
      ) {
        return;
      }

      const detail =
        err.response?.data?.detail;

      let message;

      if (typeof detail === "string") {
        message = detail;

      } else if (Array.isArray(detail)) {
        message = detail
          .map((item) => {
            const field = Array.isArray(item.loc)
              ? item.loc[item.loc.length - 1]
              : "Request";

            return `${field}: ${item.msg || "Invalid value"}`;
          })
          .join(". ");

      } else if (
        typeof err.response?.data?.message === "string"
      ) {
        message = err.response.data.message;

      } else if (
        typeof err.response?.data?.error === "string"
      ) {
        message = err.response.data.error;

      } else if (err.message === "Network Error") {
        message =
          "Unable to connect to the AI server.";

      } else {
        message =
          err.message ||
          "Prediction failed. Please try again.";
      }

      setError(message);
      toast.error(message);

    } finally {
      predictionInFlightRef.current = false;

      if (mountedRef.current) {
        setLoading(false);
      }
    }
  };

  // =========================
  // DERIVED VALUES
  // =========================

  const result = wasteInfo[predicted] || {
    label: predicted
      ? predicted.replace(/_/g, " ")
      : "Unknown",

    color: "#16a34a",
    background: "#f0fdf4",

    tip: "Follow your local waste disposal guidelines.",
  };

  const busy = loading || cameraStarting;

  const locationReady =
    isValidLocation(location);

  const locationBusy =
    locating || addressLoading;

  const canAnalyze =
    Boolean(file) &&
    locationReady &&
    !locationBusy &&
    !busy &&
    !cameraOn &&
    !predicted;

  const actionClass =
    "flex items-center justify-center gap-2 rounded-xl " +
    "border border-slate-200 bg-white px-4 py-3 " +
    "text-sm font-semibold text-slate-700 " +
    "transition-colors hover:border-primary-400 " +
    "hover:bg-primary-50 hover:text-primary-700 " +
    "disabled:cursor-not-allowed disabled:opacity-50";

  // =========================
  // PAGE UI
  // =========================

  return (
    <DashboardLayout title="AI Waste Scanner">

      <div className="space-y-6">

        {/* Hero Banner */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative isolate overflow-hidden rounded-3xl bg-primary-950 px-7 py-9 text-white sm:px-10"
        >

          <div className="pointer-events-none absolute -right-8 -top-28 -z-10 h-[420px] w-[420px]">

            <img
              src="/images/ecosmart-earth.png"
              alt=""
              className="h-full w-full object-cover opacity-70"
              style={{
                maskImage:
                  "radial-gradient(ellipse at center, black 25%, transparent 72%)",

                WebkitMaskImage:
                  "radial-gradient(ellipse at center, black 25%, transparent 72%)",
              }}
            />

          </div>

          <div className="relative">

            <div className="mb-3 flex items-center gap-2 text-sm font-medium text-primary-300">

              <Sparkles size={17} />

              Powered by AI

            </div>

            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Smart Waste Scanner
            </h2>

            <p className="mt-3 text-sm text-primary-100/70">
              Scan. Identify. Recycle.
            </p>

          </div>

        </motion.section>

        {/* Main Scanner Grid */}
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">

          {/* =========================
              IMAGE UPLOAD SECTION
          ========================= */}

          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">

            <div className="mb-6 flex items-center justify-between">

              <div className="flex items-center gap-3">

                <div className="rounded-xl bg-primary-50 p-3 text-primary-700">
                  <ImageIcon size={23} />
                </div>

                <div>

                  <h3 className="font-bold text-slate-900">
                    Scan Image
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Upload or capture waste
                  </p>

                </div>

              </div>

              {(file || cameraOn) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={resetScanner}
                  aria-label="Reset scanner"
                  title="Reset scanner"
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                >
                  <RefreshCw size={19} />
                </button>
              )}

            </div>

            {/* Hidden File Input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFile}
              disabled={busy}
              className="hidden"
            />

            {/* Upload Drop Zone */}
            {!preview && !cameraOn && (

              <div
                onDragOver={(event) => {
                  event.preventDefault();

                  if (!busy) {
                    setDragging(true);
                  }
                }}

                onDragLeave={() =>
                  setDragging(false)
                }

                onDrop={handleDrop}

                className={`flex min-h-[280px] flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
                  dragging
                    ? "border-primary-500 bg-primary-100"
                    : "border-primary-200 bg-primary-50/50"
                }`}
              >

                <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-primary-100 text-primary-600">

                  <UploadCloud
                    size={38}
                    strokeWidth={1.6}
                  />

                </div>

                <h4 className="font-semibold text-slate-800">
                  Drag & drop your image
                </h4>

                <p className="mt-2 text-xs text-slate-500">
                  Image files up to 10 MB
                </p>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    fileInputRef.current?.click()
                  }
                  className="mt-5 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-primary-700 shadow-sm hover:bg-primary-100 disabled:opacity-50"
                >
                  Browse files
                </button>

              </div>

            )}

            {/* Image Preview */}
            {preview && !cameraOn && (

              <div className="relative isolate flex h-[280px] items-center justify-center overflow-hidden rounded-2xl bg-slate-100">

                <img
                  src={preview}
                  alt="Waste selected for classification"
                  className="h-full w-full object-contain"
                />

                {!loading && (

                  <button
                    type="button"
                    onClick={resetScanner}
                    disabled={busy}
                    aria-label="Remove image"
                    className="absolute right-3 top-3 rounded-full bg-slate-950/60 p-2 text-white hover:bg-slate-950/80 disabled:opacity-50"
                  >
                    <X size={18} />
                  </button>

                )}

                {/* AI Scanning Animation */}
                {loading && (

                  <div className="absolute inset-0 bg-primary-950/20">

                    <motion.div
                      initial={{ top: "5%" }}
                      animate={{ top: "95%" }}
                      transition={{
                        duration: 1.8,
                        repeat: Infinity,
                        repeatType: "reverse",
                        ease: "linear",
                      }}
                      className="absolute left-0 right-0 h-1 bg-primary-400 shadow-[0_0_24px_6px_rgba(74,222,128,0.5)]"
                    />

                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-primary-950/90 px-4 py-2 text-xs font-medium text-white">
                      Analyzing image...
                    </div>

                  </div>

                )}

              </div>

            )}

            {/* Live Camera */}
            <div
              className={
                cameraOn
                  ? "relative overflow-hidden rounded-2xl bg-slate-950"
                  : "hidden"
              }
            >

              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-[280px] w-full object-cover"
              />

              {cameraOn && (

                <div className="absolute inset-0 flex items-center justify-center">

                  <div className="h-44 w-44 rounded-2xl border-2 border-primary-400/80" />

                  <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-black/60 px-3 py-1.5 text-xs text-white">

                    <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />

                    Live Camera

                  </div>

                  <button
                    type="button"
                    onClick={stopCamera}
                    aria-label="Close camera"
                    className="absolute right-3 top-3 rounded-full bg-black/60 p-2 text-white"
                  >
                    <X size={18} />
                  </button>

                </div>

              )}

            </div>

            <canvas
              ref={canvasRef}
              className="hidden"
            />

            {/* Image Information */}
            {file && !cameraOn && (

              <div className="mt-3 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">

                <ImageIcon size={15} />

                <span className="min-w-0 flex-1 truncate">
                  {file.name}
                </span>

                <span>
                  {(file.size / 1024).toFixed(0)} KB
                </span>

              </div>

            )}

            {/* Upload and Camera Buttons */}
            <div className="mt-5 grid grid-cols-2 gap-3">

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  fileInputRef.current?.click()
                }
                className={actionClass}
              >
                <UploadCloud size={19} />
                Upload Image
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={
                  cameraOn ? capture : startCamera
                }
                className={actionClass}
              >

                {cameraStarting ? (

                  <LoaderCircle
                    size={19}
                    className="animate-spin"
                  />

                ) : (

                  <Camera size={19} />

                )}

                {cameraOn ? "Capture" : "Camera"}

              </button>

            </div>

            {/* =========================
                MANDATORY LOCATION SECTION
            ========================= */}

            <section
              className={`mt-5 rounded-2xl border p-4 ${
                locationReady
                  ? "border-primary-200 bg-primary-50"
                  : locationError
                  ? "border-red-200 bg-red-50"
                  : "border-amber-200 bg-amber-50"
              }`}
            >

              <div className="flex items-start gap-3">

                <div
                  className={`shrink-0 rounded-xl p-3 ${
                    locationReady
                      ? "bg-primary-100 text-primary-700"
                      : locationError
                      ? "bg-red-100 text-red-600"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >

                  {locationBusy ? (

                    <LoaderCircle
                      size={23}
                      className="animate-spin"
                    />

                  ) : locationReady ? (

                    <CheckCircle size={23} />

                  ) : (

                    <MapPin size={23} />

                  )}

                </div>

                <div className="min-w-0 flex-1">

                  <div className="flex flex-wrap items-center gap-2">

                    <h3 className="text-sm font-bold text-slate-900">
                      Scan Location
                    </h3>

                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                        locationReady
                          ? "bg-primary-100 text-primary-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >

                      {locationBusy
                        ? "Detecting"
                        : locationReady
                        ? "Detected"
                        : "Required"}

                    </span>

                  </div>

                  <p
                    aria-live="polite"
                    className="mt-2 text-xs leading-relaxed text-slate-600"
                  >

                    {locating
                      ? "Detecting your current GPS location..."
                      : addressLoading
                      ? "Finding your complete address..."
                      : locationReady
                      ? "Your current location has been captured."
                      : "Location permission is required for waste scanning and hotspot tracking."}

                  </p>

                </div>

              </div>

              {/* Location Error */}
              {locationError && (

                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2 rounded-xl bg-white/80 p-3 text-xs leading-relaxed text-red-700"
                >

                  <AlertCircle
                    size={17}
                    className="shrink-0"
                  />

                  {locationError}

                </div>

              )}

              {/* Detected Address */}
              {locationReady && (

                <div className="mt-4 space-y-3">

                  <div className="rounded-xl border border-primary-100 bg-white p-4">

                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-primary-700">

                      <MapPin size={15} />

                      Current Address

                    </div>

                    {addressLoading ? (

                      <div className="flex items-center gap-2 text-xs text-slate-500">

                        <LoaderCircle
                          size={15}
                          className="animate-spin"
                        />

                        Detecting full address...

                      </div>

                    ) : (

                      <p className="break-words text-sm font-medium leading-relaxed text-slate-700">

                        {address ||
                          "GPS captured successfully. Readable address is currently unavailable."}

                      </p>

                    )}

                  </div>

                  {/* Coordinates */}
                  <div className="grid grid-cols-2 gap-2">

                    <div className="rounded-xl border border-primary-100 bg-white p-3">

                      <p className="text-xs text-slate-500">
                        Latitude
                      </p>

                      <p className="mt-1 text-sm font-semibold text-primary-800">
                        {location.lat.toFixed(5)}
                      </p>

                    </div>

                    <div className="rounded-xl border border-primary-100 bg-white p-3">

                      <p className="text-xs text-slate-500">
                        Longitude
                      </p>

                      <p className="mt-1 text-sm font-semibold text-primary-800">
                        {location.lng.toFixed(5)}
                      </p>

                    </div>

                  </div>

                  {/* Location Accuracy */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary-100 bg-white p-3">

                    <span className="text-xs text-slate-500">
                      Estimated Accuracy
                    </span>

                    <span className="text-sm font-semibold text-primary-700">
                      ± {Math.round(location.accuracy)} meters
                    </span>

                  </div>

                  {/* Map Link */}
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${location.lat}&mlon=${location.lng}#map=17/${location.lat}/${location.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 rounded-xl border border-primary-200 bg-white px-3 py-2.5 text-xs font-semibold text-primary-700 hover:bg-primary-100"
                  >

                    <MapPin size={16} />

                    View on Map

                    <ArrowRight size={14} />

                  </a>

                </div>

              )}

              {/* Refresh or Enable Location */}
              <button
                type="button"
                disabled={
                  locationBusy ||
                  busy ||
                  !file ||
                  cameraOn ||
                  Boolean(predicted)
                }
                onClick={getLocation}

                className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  locationReady
                    ? "border border-primary-200 bg-white text-primary-700 hover:bg-primary-100"
                    : "bg-primary-700 text-white hover:bg-primary-800"
                }`}
              >

                {locationBusy ? (

                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />

                ) : (

                  <LocateFixed size={17} />

                )}

                {locating
                  ? "Detecting Location..."
                  : addressLoading
                  ? "Finding Address..."
                  : locationReady
                  ? "Refresh Location"
                  : locationError
                  ? "Retry Location"
                  : "Enable Location"}

              </button>

              {!locationReady && (

                <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] font-medium text-amber-800">

                  <Lock size={12} />

                  Location is mandatory for every waste scan.

                </p>

              )}

              <p className="mt-3 text-center text-[10px] leading-relaxed text-slate-500">

                Coordinates are stored with your scan and
                shared with OpenStreetMap Nominatim to
                identify your address.

              </p>

            </section>

            {/* =========================
                ANALYZE WASTE BUTTON
            ========================= */}

            <motion.button
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={predict}
              disabled={!canAnalyze}

              className="mt-5 flex w-full items-center justify-center gap-3 rounded-xl bg-primary-700 px-5 py-4 text-sm font-semibold text-white shadow-lg shadow-primary-600/10 hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-50"
            >

              {loading ? (

                <>

                  <LoaderCircle
                    size={21}
                    className="animate-spin"
                  />

                  Analyzing Waste...

                </>

              ) : predicted ? (

                <>

                  <CheckCircle size={21} />

                  Analysis Complete

                </>

              ) : locationBusy ? (

                <>

                  <LoaderCircle
                    size={20}
                    className="animate-spin"
                  />

                  Detecting Location...

                </>

              ) : !locationReady ? (

                <>

                  <Lock size={19} />

                  Location Required

                </>

              ) : (

                <>

                  <ScanLine size={21} />

                  Analyze Waste

                  <ArrowRight size={18} />

                </>

              )}

            </motion.button>

            {/* Prediction Error */}
            {error && (

              <div
                role="alert"
                className="mt-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >

                <AlertCircle
                  size={19}
                  className="shrink-0"
                />

                {error}

              </div>

            )}

          </section>

          {/* =========================
              AI ANALYSIS RESULT
          ========================= */}

          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">

            <div className="mb-6 flex items-center justify-between">

              <div className="flex items-center gap-3">

                <div className="rounded-xl bg-primary-50 p-3 text-primary-700">
                  <Sparkles size={23} />
                </div>

                <div>

                  <h3 className="font-bold text-slate-900">
                    AI Analysis
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Classification results
                  </p>

                </div>

              </div>

              {/* Voice Toggle */}
              <button
                type="button"
                title="Toggle voice announcement"
                aria-label="Toggle voice announcement"
                aria-pressed={voiceEnabled}

                onClick={() => {
                  if (voiceEnabled) {
                    window.speechSynthesis?.cancel();
                  }

                  setVoiceEnabled(!voiceEnabled);
                }}

                className={`rounded-xl p-3 ${
                  voiceEnabled
                    ? "bg-primary-50 text-primary-700"
                    : "bg-slate-100 text-slate-400"
                }`}
              >

                {voiceEnabled ? (

                  <Volume2 size={21} />

                ) : (

                  <VolumeX size={21} />

                )}

              </button>

            </div>

            {/* Loading State */}
            {loading ? (

              <div className="flex min-h-[350px] flex-col items-center justify-center rounded-2xl bg-primary-50/50 p-6 text-center">

                <div className="relative mb-6 flex h-24 w-24 items-center justify-center">

                  <div className="absolute inset-0 animate-ping rounded-full bg-primary-200/60" />

                  <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-primary-100 text-primary-700">

                    <ScanLine size={36} />

                  </div>

                </div>

                <h4 className="font-semibold text-slate-800">
                  AI is analyzing your image
                </h4>

                <p className="mt-2 text-sm text-slate-500">
                  Processing waste classification...
                </p>

              </div>

            ) : predicted ? (

              /* Successful Prediction */
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-5"
              >

                {/* Detected Category */}
                <div
                  className="rounded-2xl p-6 text-center"

                  style={{
                    backgroundColor:
                      result.background,

                    color: result.color,
                  }}
                >

                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-sm">

                    <Recycle size={34} />

                  </div>

                  <div className="mb-2 flex items-center justify-center gap-2 text-xs font-semibold">

                    <CheckCircle size={15} />

                    Waste Detected

                  </div>

                  <h2 className="text-3xl font-bold capitalize">

                    {result.label}

                  </h2>

                </div>

                {/* AI Confidence */}
                <div className="rounded-2xl border border-slate-200 p-5">

                  <div className="mb-4 flex items-center justify-between">

                    <span className="text-sm font-medium text-slate-600">

                      AI Confidence

                    </span>

                    <span className="text-2xl font-bold text-primary-700">

                      {confidence !== null
                        ? `${confidence.toFixed(2)}%`
                        : "N/A"}

                    </span>

                  </div>

                  {confidence !== null && (

                    <div
                      role="progressbar"
                      aria-label="AI confidence"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={confidence}

                      className="h-3 overflow-hidden rounded-full bg-slate-100"
                    >

                      <motion.div
                        initial={{ width: 0 }}

                        animate={{
                          width: `${confidence}%`,
                        }}

                        transition={{
                          duration: 0.8,
                        }}

                        className="h-full rounded-full bg-gradient-to-r from-primary-500 to-emerald-400"
                      />

                    </div>

                  )}

                </div>

                {/* Reward Points */}
                <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4">

                  <div className="flex items-center gap-4">

                    <div className="rounded-xl bg-amber-100 p-3 text-amber-600">

                      <Trophy size={25} />

                    </div>

                    <div className="flex-1">

                      <h4 className="font-bold text-amber-800">

                        {reward?.earnedPoints != null
                          ? `+${reward.earnedPoints} Points Earned`
                          : "Scan completed"}

                      </h4>

                      <p className="mt-1 text-xs text-amber-700">

                        {reward?.totalPoints != null
                          ? `Total reward points: ${reward.totalPoints.toLocaleString()}`
                          : "Check your dashboard for updated rewards."}

                      </p>

                    </div>

                  </div>

                  {reward?.badges?.length > 0 && (

                    <div className="mt-3 border-t border-amber-200/70 pt-3">

                      <p className="text-xs font-medium text-amber-700">

                        {reward.badges.length} achievement
                        {reward.badges.length !== 1
                          ? "s"
                          : ""}{" "}
                        awarded in total.

                      </p>

                    </div>

                  )}

                </div>

                {/* Scan Location Summary */}
                {locationReady && (

                  <div className="rounded-2xl border border-primary-100 bg-primary-50 p-4">

                    <div className="mb-2 flex items-center gap-2 font-semibold text-primary-800">

                      <MapPin size={18} />

                      Scan Location

                    </div>

                    <p className="break-words text-sm leading-relaxed text-primary-800/80">

                      {address ||
                        "Location coordinates captured."}

                    </p>

                    <div className="mt-3 flex flex-wrap gap-2 text-xs text-primary-700">

                      <span className="rounded-md bg-white px-2.5 py-1.5">

                        Lat: {location.lat.toFixed(5)}

                      </span>

                      <span className="rounded-md bg-white px-2.5 py-1.5">

                        Lng: {location.lng.toFixed(5)}

                      </span>

                    </div>

                  </div>

                )}

                {/* Recycling Tip */}
                <div className="rounded-2xl bg-primary-50 p-4">

                  <div className="mb-2 flex items-center gap-2 font-semibold text-primary-800">

                    <Leaf size={18} />

                    Recycling Tip

                  </div>

                  <p className="text-sm leading-relaxed text-primary-800/80">

                    {result.tip}

                  </p>

                </div>

                {/* Scan Another Image */}
                <button
                  type="button"
                  onClick={resetScanner}

                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-primary-200 py-3 text-sm font-semibold text-primary-700 hover:bg-primary-50"
                >

                  <RefreshCw size={18} />

                  Scan Another Image

                </button>

              </motion.div>

            ) : (

              /* Empty State */
              <div className="flex min-h-[350px] flex-col items-center justify-center rounded-2xl bg-slate-50 p-6 text-center">

                <div className="mb-5 flex h-24 w-24 items-center justify-center rounded-3xl border border-primary-100 bg-white text-primary-400 shadow-soft">

                  <ScanLine
                    size={44}
                    strokeWidth={1.3}
                  />

                </div>

                <h4 className="font-semibold text-slate-700">

                  Ready to analyze

                </h4>

                <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-400">

                  Upload or capture a waste image and
                  enable your location to see the AI
                  classification results.

                </p>

              </div>

            )}

          </section>

        </div>

        {/* =========================
            SUPPORTED WASTE CATEGORIES
        ========================= */}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">

          <h3 className="mb-4 font-bold text-slate-900">

            Supported Waste Categories

          </h3>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">

            {Object.entries(wasteInfo).map(
              ([key, item]) => (

                <div
                  key={key}

                  className="flex flex-col items-center gap-2 rounded-xl p-3 text-center"

                  style={{
                    backgroundColor:
                      item.background,

                    color: item.color,
                  }}
                >

                  <Recycle size={23} />

                  <span className="text-xs font-semibold">

                    {item.label}

                  </span>

                </div>

              )
            )}

          </div>

        </section>

        {/* Footer */}
        <footer className="flex items-center justify-center gap-2 py-3 text-xs text-slate-400">

          <Leaf
            size={14}
            className="text-primary-600"
          />

          EcoSmart — A greener tomorrow.

        </footer>

      </div>

    </DashboardLayout>
  );
}

export default WasteClassifier;
