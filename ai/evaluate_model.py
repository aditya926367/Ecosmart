import tensorflow as tf
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from sklearn.metrics import confusion_matrix, classification_report
from collections import Counter
from tensorflow.keras.utils import plot_model
import os

# =========================
# LOAD MODEL
# =========================
MODEL_PATH = "final_model.keras"
model = tf.keras.models.load_model(MODEL_PATH)
print("Model loaded")

# =========================
# DATA GENERATOR (NO SHUFFLE)
# =========================
val_datagen = ImageDataGenerator(
    preprocessing_function=tf.keras.applications.efficientnet.preprocess_input
)

val_gen = val_datagen.flow_from_directory(
    "dataset/val",
    target_size=(224,224),
    batch_size=32,
    class_mode="categorical",
    shuffle=False   # 🚨 VERY IMPORTANT
)

class_names = list(val_gen.class_indices.keys())
print("Classes:", class_names)

# =========================
# PREDICTIONS
# =========================
val_gen.reset()
preds = model.predict(val_gen, verbose=1)
y_pred = np.argmax(preds, axis=1)
y_true = val_gen.classes

# =========================
# CONFUSION MATRIX
# =========================
cm = confusion_matrix(y_true, y_pred)

plt.figure(figsize=(10,8))
sns.heatmap(cm, annot=True, fmt="d",
            xticklabels=class_names,
            yticklabels=class_names,
            cmap="Blues")
plt.xlabel("Predicted")
plt.ylabel("Actual")
plt.title("Confusion Matrix")
plt.tight_layout()
plt.savefig("confusion_matrix.png")
plt.show()

# =========================
# PRECISION / RECALL / F1
# =========================
report = classification_report(
    y_true, y_pred, target_names=class_names, output_dict=True
)

metrics = ["precision", "recall", "f1-score"]
data = [[report[c][m] for m in metrics] for c in class_names]

plt.figure(figsize=(8,6))
sns.heatmap(data, annot=True, cmap="viridis",
            xticklabels=metrics,
            yticklabels=class_names)
plt.title("Precision Recall F1 Score")
plt.tight_layout()
plt.savefig("precision_recall_f1.png")
plt.show()

# =========================
# DATASET DISTRIBUTION
# =========================
counts = Counter(y_true)

plt.figure(figsize=(10,5))
plt.bar(class_names, [counts[i] for i in range(len(class_names))])
plt.xticks(rotation=45)
plt.ylabel("Number of Images")
plt.title("Dataset Class Distribution")
plt.tight_layout()
plt.savefig("dataset_distribution.png")
plt.show()

# =========================
# MODEL ARCHITECTURE
# =========================
plot_model(
    model,
    to_file="model_architecture.png",
    show_shapes=True,
    show_layer_names=True
)

print("Model architecture saved")

# =========================
# OPTIONAL: ACCURACY & LOSS CURVES
# =========================
if os.path.exists("history.npy"):
    history = np.load("history.npy", allow_pickle=True).item()

    # Accuracy Curve
    plt.figure()
    plt.plot(history["accuracy"], label="Train Accuracy")
    plt.plot(history["val_accuracy"], label="Val Accuracy")
    plt.legend()
    plt.title("Accuracy Curve")
    plt.savefig("accuracy_curve.png")
    plt.show()

    # Loss Curve
    plt.figure()
    plt.plot(history["loss"], label="Train Loss")
    plt.plot(history["val_loss"], label="Val Loss")
    plt.legend()
    plt.title("Loss Curve")
    plt.savefig("loss_curve.png")
    plt.show()

    print("Accuracy & Loss curves saved")
else:
    print("history.npy not found → Skipping Accuracy & Loss curves")

print("✅ ALL EVALUATION IMAGES GENERATED SUCCESSFULLY")
