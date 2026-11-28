import tensorflow as tf
import numpy as np
from tensorflow.keras.preprocessing.image import ImageDataGenerator

# Load model
model = tf.keras.models.load_model("final_model.keras")

# Load validation data
val_gen = ImageDataGenerator(rescale=1./255).flow_from_directory(
    "dataset/val",
    target_size=(224,224),
    batch_size=32,
    class_mode="categorical",
    shuffle=False
)

# Predict
pred = model.predict(val_gen)
y_pred = np.argmax(pred, axis=1)
y_true = val_gen.classes

# Per-class accuracy
print("\nPer-Class Accuracy:\n")
class_names = list(val_gen.class_indices.keys())
for i, name in enumerate(class_names):
    idx = (y_true == i)
    acc = (y_pred[idx] == y_true[idx]).mean()
    print(f"{name}: {acc:.4f}")
