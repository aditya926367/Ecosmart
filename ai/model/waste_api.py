# ai/model/waste_api.py
from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import numpy as np
from PIL import Image
import io
import tensorflow as tf

app = FastAPI()

# Allow requests from React / Node origins (adjust in production)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# === LOAD MODEL (use your local path) ===
MODEL_PATH = r"C:\Users\Acer\Desktop\EcoSmart\ai\model\waste_classifier.h5"
model = tf.keras.models.load_model(MODEL_PATH)
# get class mapping used at training (if you saved it, load it; else replicate)
# e.g., classes = ['cardboard','e_waste','glass','metal','organic','paper','plastic','trash']
classes = ['cardboard','e_waste','glass','metal','organic','paper','plastic','trash']

def preprocess_image_bytes(data: bytes):
    img = Image.open(io.BytesIO(data)).convert("RGB")
    img = img.resize((224, 224))
    arr = np.array(img) / 255.0
    arr = np.expand_dims(arr, axis=0)
    return arr

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    contents = await file.read()
    try:
        img_arr = preprocess_image_bytes(contents)
        preds = model.predict(img_arr)
        prob = float(np.max(preds))
        idx = int(np.argmax(preds))
        label = classes[idx]
        return {"waste_type": label, "confidence": prob}
    except Exception as e:
        return {"error": str(e)}

if __name__ == "__main__":
    # start with: python waste_api.py
    uvicorn.run(app, host="127.0.0.1", port=8000)
