# =========================
# IMPORTS
# =========================

from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
import numpy as np
from tensorflow.keras.models import load_model
from tensorflow.keras.applications.efficientnet import preprocess_input
from PIL import Image
import io
from pymongo import MongoClient
from datetime import datetime
import traceback
from math import radians, cos, sin, sqrt, atan2

# =========================
# APP SETUP
# =========================

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# =========================
# DATABASE
# =========================

client = MongoClient("mongodb://localhost:27017/")
db = client["ecosmart"]

users_collection = db["users"]
predictions_collection = db["predictions"]

# ✅ Unique email index
users_collection.create_index(
    "email",
    unique=True,
    partialFilterExpression={"email": {"$type": "string"}}
)

# =========================
# LOAD MODEL
# =========================

model = load_model("final_model.keras", compile=False)

CLASS_NAMES = [
    "cardboard","e_waste","glass","metal",
    "organic","paper","plastic","trash"
]

# =========================
# AUTH APIs
# =========================

@app.post("/auth/register")
def register(user: dict):
    try:
        users_collection.insert_one({
            "name": user["name"],
            "email": user["email"],
            "password": user["password"],
            "role": user.get("role", "user"),
            "points": 0
        })
        return {"message": "Registered successfully"}
    except:
        return {"message": "User already exists"}

@app.post("/auth/login")
def login(user: dict):
    db_user = users_collection.find_one({
        "email": user["email"],
        "password": user["password"]
    })

    if not db_user:
        return {"message": "Invalid credentials"}

    return {
        "user": {
            "name": db_user["name"],
            "email": db_user["email"],
            "role": db_user["role"],
            "points": db_user.get("points", 0)
        }
    }

# =========================
# HELPER
# =========================

def add_points(username):
    users_collection.update_one(
        {"name": username},
        {"$inc": {"points": 10}},
        upsert=True
    )

# =========================
# PREDICT
# =========================

@app.post("/predict")
async def predict(file: UploadFile = File(...), username: str = Form(...)):
    try:
        img = Image.open(io.BytesIO(await file.read())).convert("RGB")
        img = img.resize((224, 224))

        img_array = np.expand_dims(np.array(img), axis=0)
        img_array = preprocess_input(img_array)

        preds = model.predict(img_array)

        idx = int(np.argmax(preds))
        confidence = float(np.max(preds))

        add_points(username)

        predictions_collection.insert_one({
            "username": username,
            "waste_type": CLASS_NAMES[idx],
            "confidence": confidence,
            "lat": 25.6,
            "lng": 85.1,
            "date": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        })

        return {
            "waste_type": CLASS_NAMES[idx],
            "confidence": confidence
        }

    except Exception as e:
        print(traceback.format_exc())
        return {"error": str(e)}

# =========================
# LEADERBOARD
# =========================

@app.get("/leaderboard")
def leaderboard():
    users = list(
        users_collection.find(
            {"role": "user"}   # ✅ FILTER ONLY USERS
        ).sort("points", -1)
    )

    return [
        {
            "username": u.get("username") or u.get("name"),
            "points": u.get("points", 0)
        }
        for u in users
    ]

# =========================
# ANALYTICS
# =========================

@app.get("/stats/wastecounts")
def waste_counts():
    result = list(predictions_collection.aggregate([
        {"$group": {"_id": "$waste_type", "count": {"$sum": 1}}}
    ]))

    return {
        "counts": [
            {"waste_type": r["_id"], "count": r["count"]}
            for r in result
        ]
    }

@app.get("/stats/hotspots")
def hotspots():
    result = list(predictions_collection.aggregate([
        {"$group": {"_id": {"lat": "$lat","lng": "$lng"}, "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 5}
    ]))

    return {
        "hotspots": [
            {"lat": r["_id"]["lat"], "lng": r["_id"]["lng"], "count": r["count"]}
            for r in result
        ]
    }

# =========================
# USER-WISE WASTE ANALYTICS
# =========================

@app.get("/stats/user-wastecounts/{username}")
def user_waste_counts(username: str):
    result = list(predictions_collection.aggregate([
        {"$match": {"username": username}},  # ✅ FILTER USER
        {"$group": {"_id": "$waste_type", "count": {"$sum": 1}}}
    ]))

    return {
        "counts": [
            {"waste_type": r["_id"], "count": r["count"]}
            for r in result
        ]
    }

# =========================
# USER-WISE HOTSPOTS
# =========================

@app.get("/stats/user-hotspots/{username}")
def user_hotspots(username: str):
    result = list(predictions_collection.aggregate([
        {"$match": {"username": username}},  # ✅ FILTER USER
        {
            "$group": {
                "_id": {"lat": "$lat", "lng": "$lng"},
                "count": {"$sum": 1}
            }
        },
        {"$sort": {"count": -1}},
        {"$limit": 5}
    ]))

    return {
        "hotspots": [
            {
                "lat": r["_id"]["lat"],
                "lng": r["_id"]["lng"],
                "count": r["count"]
            }
            for r in result
        ]
    }


# =========================
# DAILY GOAL
# =========================

@app.get("/daily/{username}")
def daily(username: str):
    today = datetime.now().strftime("%Y-%m-%d")

    count = predictions_collection.count_documents({
        "username": username,
        "date": {"$regex": today}
    })

    points = count * 10
    goal = 200
    percent = min(int((points / goal) * 100), 100)

    return {
        "dailyPoints": points,
        "dailyGoal": goal,
        "percent": percent
    }

# =========================
# HISTORY
# =========================

@app.get("/history/{username}")
def history(username: str):
    data = list(predictions_collection.find(
        {"username": username}
    ).sort("date", -1).limit(20))

    return {
        "history": [
            {
                "waste_type": d["waste_type"],
                "points": 10,
                "confidence": d["confidence"],
                "date": d["date"]
            }
            for d in data
        ]
    }

# =========================
# ROUTE OPTIMIZATION
# =========================

def distance(p1, p2):
    R = 6371
    lat1, lon1 = radians(p1[0]), radians(p1[1])
    lat2, lon2 = radians(p2[0]), radians(p2[1])

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = sin(dlat/2)**2 + cos(lat1)*cos(lat2)*sin(dlon/2)**2
    return 2 * R * atan2(sqrt(a), sqrt(1-a))

def optimize_route(points):
    route = [points[0]]
    remaining = points[1:]

    while remaining:
        last = route[-1]
        next_point = min(remaining, key=lambda p: distance(last, p))
        route.append(next_point)
        remaining.remove(next_point)

    return route

@app.get("/route")
def route():
    hotspots = list(predictions_collection.aggregate([
        {"$group": {"_id": {"lat": "$lat","lng": "$lng"}, "count": {"$sum": 1}}},
        {"$limit": 6}
    ]))

    if not hotspots:
        return {"route": []}

    points = [(h["_id"]["lat"], h["_id"]["lng"]) for h in hotspots]
    optimized = optimize_route(points)

    return {
        "route": [{"lat": p[0], "lng": p[1]} for p in optimized]
    }

# =========================
# ADMIN APIs
# =========================

@app.get("/admin/users")
def users():
    return {"users": list(users_collection.find({}, {"_id": 0}))}

@app.delete("/admin/delete/{email}")
def delete(email: str):
    users_collection.delete_one({"email": email})
    return {"message": "deleted"}

@app.get("/admin/stats")
def stats():
    return {
        "totalUsers": users_collection.count_documents({}),
        "totalPredictions": predictions_collection.count_documents({})
    }

# =========================
# DRIVER COLLECTION TRACK
# =========================

@app.post("/driver/collect")
def collect(username: str, lat: float, lng: float):
    db["collections"].insert_one({
        "driver": username,
        "lat": lat,
        "lng": lng,
        "status": "collected"
    })
    return {"message": "Collected recorded"}

@app.get("/admin/driver-stats")
def driver_stats():
    pipeline = [
        {
            "$group": {
                "_id": "$driver",
                "collected": {"$sum": 1}
            }
        }
    ]

    result = list(db["collections"].aggregate(pipeline))

    return {
        "drivers": [
            {
                "driver": r["_id"],
                "collected": r["collected"]
            }
            for r in result
        ]
    }