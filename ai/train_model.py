# ============================================================
# IMPORTS
# ============================================================
import os
import tensorflow as tf
import numpy as np
import matplotlib.pyplot as plt
import pandas as pd

from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications import EfficientNetB0
from tensorflow.keras.applications.efficientnet import preprocess_input
from tensorflow.keras.layers import Dense, GlobalAveragePooling2D, Dropout
from tensorflow.keras.models import Model
from tensorflow.keras.callbacks import EarlyStopping, ReduceLROnPlateau, ModelCheckpoint
from tensorflow.keras import regularizers
from tensorflow.keras.utils import plot_model

from sklearn.utils.class_weight import compute_class_weight
from sklearn.metrics import confusion_matrix, ConfusionMatrixDisplay, classification_report

# ============================================================
# OUTPUT FOLDER
# ============================================================
os.makedirs("outputs", exist_ok=True)

# ============================================================
# DATA GENERATORS
# ============================================================
train_datagen = ImageDataGenerator(
    preprocessing_function=preprocess_input,
    rotation_range=20,
    width_shift_range=0.1,
    height_shift_range=0.1,
    zoom_range=0.1,
    brightness_range=[0.9, 1.1],
    horizontal_flip=True
)

val_datagen = ImageDataGenerator(
    preprocessing_function=preprocess_input
)

train_gen = train_datagen.flow_from_directory(
    "dataset/train",
    target_size=(224, 224),
    batch_size=32,
    class_mode="categorical"
)

val_gen = val_datagen.flow_from_directory(
    "dataset/val",
    target_size=(224, 224),
    batch_size=32,
    class_mode="categorical",
    shuffle=False
)

NUM_CLASSES = train_gen.num_classes
class_names = list(train_gen.class_indices.keys())

# ============================================================
# DATASET DISTRIBUTION (PNG)
# ============================================================
train_counts = np.bincount(train_gen.classes)

plt.figure(figsize=(8, 5))
plt.bar(class_names, train_counts)
plt.xlabel("Classes")
plt.ylabel("Number of Images")
plt.title("Dataset Distribution")
plt.xticks(rotation=45)
plt.savefig("outputs/dataset_distribution.png", dpi=300, bbox_inches="tight")
plt.close()

# ============================================================
# CLASS WEIGHTS
# ============================================================
class_weights = compute_class_weight(
    class_weight="balanced",
    classes=np.unique(train_gen.classes),
    y=train_gen.classes
)
class_weights = dict(enumerate(class_weights))

# ============================================================
# MODEL
# ============================================================
base_model = EfficientNetB0(
    input_shape=(224, 224, 3),
    include_top=False,
    weights="imagenet"
)
base_model.trainable = False

x = base_model.output
x = GlobalAveragePooling2D()(x)
x = Dropout(0.5)(x)
x = Dense(
    512,
    activation="relu",
    kernel_regularizer=regularizers.l2(1e-4)
)(x)
x = Dropout(0.4)(x)
output = Dense(NUM_CLASSES, activation="softmax")(x)

model = Model(inputs=base_model.input, outputs=output)

# ============================================================
# MODEL ARCHITECTURE DIAGRAM (PNG)
# ============================================================
plot_model(
    model,
    to_file="outputs/model_architecture.png",
    show_shapes=True,
    show_layer_names=True
)

# ============================================================
# PHASE 1 – WARMUP
# ============================================================
model.compile(
    optimizer=tf.keras.optimizers.AdamW(learning_rate=3e-4),
    loss=tf.keras.losses.CategoricalCrossentropy(label_smoothing=0.1),
    metrics=["accuracy"]
)

print("Phase 1: Training classifier head")
model.fit(
    train_gen,
    epochs=5,
    validation_data=val_gen,
    class_weight=class_weights
)

# ============================================================
# PHASE 2 – FINE TUNING
# ============================================================
base_model.trainable = True
for layer in base_model.layers[:-40]:
    layer.trainable = False

model.compile(
    optimizer=tf.keras.optimizers.AdamW(learning_rate=3e-5),
    loss=tf.keras.losses.CategoricalCrossentropy(label_smoothing=0.1),
    metrics=["accuracy"]
)

callbacks = [
    EarlyStopping(patience=6, restore_best_weights=True),
    ReduceLROnPlateau(patience=3, factor=0.2),
    ModelCheckpoint("final_model.keras", save_best_only=True)
]

history = model.fit(
    train_gen,
    epochs=40,
    validation_data=val_gen,
    class_weight=class_weights,
    callbacks=callbacks
)

# ============================================================
# ACCURACY & LOSS CURVES (PNG)
# ============================================================
plt.figure(figsize=(8, 5))
plt.plot(history.history["accuracy"], label="Train Accuracy")
plt.plot(history.history["val_accuracy"], label="Validation Accuracy")
plt.xlabel("Epoch")
plt.ylabel("Accuracy")
plt.legend()
plt.title("Accuracy Curve")
plt.savefig("outputs/accuracy_curve.png", dpi=300, bbox_inches="tight")
plt.close()

plt.figure(figsize=(8, 5))
plt.plot(history.history["loss"], label="Train Loss")
plt.plot(history.history["val_loss"], label="Validation Loss")
plt.xlabel("Epoch")
plt.ylabel("Loss")
plt.legend()
plt.title("Loss Curve")
plt.savefig("outputs/loss_curve.png", dpi=300, bbox_inches="tight")
plt.close()

# ============================================================
# CONFUSION MATRIX (PNG)
# ============================================================
y_pred = model.predict(val_gen)
y_pred_classes = np.argmax(y_pred, axis=1)
y_true = val_gen.classes

cm = confusion_matrix(y_true, y_pred_classes)

fig, ax = plt.subplots(figsize=(8, 6))
ConfusionMatrixDisplay(
    confusion_matrix=cm,
    display_labels=class_names
).plot(ax=ax, cmap="Blues", xticks_rotation=45)

plt.title("Confusion Matrix")
plt.savefig("outputs/confusion_matrix.png", dpi=300, bbox_inches="tight")
plt.close()

# ============================================================
# PRECISION / RECALL / F1 (FIXED TABLE + PNG)
# ============================================================
report = classification_report(
    y_true,
    y_pred_classes,
    target_names=class_names,
    output_dict=True
)

df_report = pd.DataFrame(report).transpose()
df_report.to_csv("outputs/classification_report.csv")

# Only class-wise metrics
df_metrics = df_report.loc[class_names, ["precision", "recall", "f1-score"]]

fig, ax = plt.subplots(figsize=(10, 5))
ax.axis("off")

ax.table(
    cellText=np.round(df_metrics.values, 3),
    colLabels=["Precision", "Recall", "F1-score"],
    rowLabels=class_names,
    loc="center"
)

plt.title("Precision / Recall / F1-score (Class-wise)")
plt.savefig("outputs/precision_recall_f1.png", dpi=300, bbox_inches="tight")
plt.close()

# ============================================================
# COMPARISON TABLE (TRAIN vs VALIDATION)
# ============================================================
comparison = pd.DataFrame({
    "Metric": ["Accuracy", "Loss"],
    "Train": [
        history.history["accuracy"][-1],
        history.history["loss"][-1]
    ],
    "Validation": [
        history.history["val_accuracy"][-1],
        history.history["val_loss"][-1]
    ]
})

comparison.to_csv("outputs/comparison_table.csv", index=False)

# ============================================================
# SYSTEM WORKFLOW / PIPELINE (PNG)
# ============================================================
plt.figure(figsize=(10, 6))
plt.text(0.1, 0.8, "Dataset", fontsize=12)
plt.text(0.1, 0.7, "↓", fontsize=16)
plt.text(0.1, 0.6, "Data Augmentation", fontsize=12)
plt.text(0.1, 0.5, "↓", fontsize=16)
plt.text(0.1, 0.4, "EfficientNetB0", fontsize=12)
plt.text(0.1, 0.3, "↓", fontsize=16)
plt.text(0.1, 0.2, "Classifier Head", fontsize=12)
plt.text(0.1, 0.1, "↓", fontsize=16)
plt.text(0.1, 0.02, "Prediction & Evaluation", fontsize=12)
plt.axis("off")

plt.title("System Workflow / Pipeline")
plt.savefig("outputs/system_workflow.png", dpi=300, bbox_inches="tight")
plt.close()

print("✅ ALL OUTPUTS GENERATED SUCCESSFULLY")
print("✅ Trained model saved as final_model.keras")
