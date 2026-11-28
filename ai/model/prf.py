import tensorflow as tf
import numpy as np
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from sklearn.metrics import classification_report

# Load trained model
model = tf.keras.models.load_model("final_model.keras")

# Load validation data
val_datagen = ImageDataGenerator(rescale=1./255)
val_gen = val_datagen.flow_from_directory(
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

# Report
print("\nClassification Report:\n")
#print(classification_report(y_true, y_pred, target_names=val_gen.class_indices.keys()))
