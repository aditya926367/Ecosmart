# =========================
# IMPORTS
# =========================

from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import numpy as np
from tensorflow.keras.models import load_model
from tensorflow.keras.applications.efficientnet import preprocess_input
from PIL import Image
import io
from pymongo import MongoClient, ReturnDocument

from reward_engine import (
    POINTS_PER_SCAN,
    BADGE_THRESHOLDS,
    calculate_points,
    calculate_daily_progress,
    get_eligible_badges
)
from datetime import datetime
import traceback
from math import radians, cos, sin, sqrt, atan2, isfinite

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
    "points": 0,
    "badges": [],
    "dailyPoints": 0,
    "lastActiveDate": None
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


def add_points(username, waste_type=None):
    earned_points = calculate_points(waste_type)

    # Find the registered recycler.
    # Do not create incomplete or duplicate users.
    matches = list(
        users_collection.find(
            {
                "name": username,
                "role": "user",
                "email": {"$type": "string"}
            },
            {"_id": 1}
        ).limit(2)
    )

    if not matches:
        raise ValueError("Registered recycler not found")

    if len(matches) > 1:
        raise ValueError(
            "Multiple users have the same name. "
            "Unable to identify the correct account."
        )

    user_id = matches[0]["_id"]

    # Build badge conditions using centralized thresholds.
    badge_conditions = [
        {
            "$cond": [
                {"$gte": ["$points", badge["points"]]},
                [badge["key"]],
                []
            ]
        }
        for badge in BADGE_THRESHOLDS
    ]

    # Atomically update points and badges in one document.
    updated_user = users_collection.find_one_and_update(
        {"_id": user_id},
        [
            {
                "$set": {
                    "points": {
                        "$add": [
                            {"$ifNull": ["$points", 0]},
                            earned_points
                        ]
                    }
                }
            },
            {
                "$set": {
                    "badges": {
                        "$setUnion": [
                            {
                                "$cond": [
                                    {"$isArray": "$badges"},
                                    "$badges",
                                    []
                                ]
                            },
                            *badge_conditions
                        ]
                    }
                }
            }
        ],
        projection={
            "_id": 0,
            "points": 1,
            "badges": 1
        },
        return_document=ReturnDocument.AFTER
    )

    if updated_user is None:
        raise ValueError("Unable to update user rewards")

    return {
        "earnedPoints": earned_points,
        "totalPoints": updated_user.get("points", 0),
        "badges": updated_user.get("badges", [])
    }


def sync_existing_badges():
    updated_count = 0

    for user in users_collection.find(
        {
            "role": "user",
            "email": {"$type": "string"}
        },
        {
            "points": 1,
            "badges": 1
        }
    ):
        points = user.get("points", 0) or 0

        existing_badges = user.get("badges", [])

        if not isinstance(existing_badges, list):
            print(
                "Skipping user with invalid badge data:",
                user["_id"]
            )
            continue

        eligible_badges = get_eligible_badges(points)

        missing_badges = [
            badge
            for badge in eligible_badges
            if badge not in existing_badges
        ]

        if missing_badges:
            result = users_collection.update_one(
                {"_id": user["_id"]},
                {
                    "$addToSet": {
                        "badges": {
                            "$each": missing_badges
                        }
                    }
                }
            )

            updated_count += result.modified_count

    return updated_count



# =========================
# PREDICT WITH MANDATORY GPS
# =========================

@app.post("/predict")
async def predict(
    file: UploadFile = File(...),
    username: str = Form(...),
    lat: float = Form(..., ge=-90, le=90),
    lng: float = Form(..., ge=-180, le=180),
    accuracy: float = Form(..., ge=0),
    address: str = Form("", max_length=1000)
):

    # Validate coordinates before AI processing
    if not isfinite(lat) or not isfinite(lng):
        raise HTTPException(
            status_code=422,
            detail="Valid GPS coordinates are required."
        )

    if not isfinite(accuracy):
        raise HTTPException(
            status_code=422,
            detail="Invalid GPS accuracy."
        )

    if not username.strip():
        raise HTTPException(
            status_code=400,
            detail="Username is required."
        )

    try:
        # Read uploaded image
        img = Image.open(
            io.BytesIO(await file.read())
        ).convert("RGB")

        img = img.resize((224, 224))

        img_array = np.expand_dims(
            np.array(img),
            axis=0
        )

        img_array = preprocess_input(img_array)

        # AI prediction
        preds = model.predict(img_array)

        idx = int(np.argmax(preds))
        confidence = float(np.max(preds))

        waste_type = CLASS_NAMES[idx]

        # Update points and badges
        reward = add_points(username, waste_type)

        # Save prediction with actual location
        predictions_collection.insert_one({
            "username": username,
            "waste_type": waste_type,
            "confidence": confidence,
            "points": reward["earnedPoints"],

            "lat": lat,
            "lng": lng,
            "location_accuracy": accuracy,
            "location_source": "browser_geolocation",

            "date": datetime.now().strftime(
                "%Y-%m-%d %H:%M:%S"
            )
        })

        return {
            "waste_type": waste_type,
            "confidence": confidence,

            "earnedPoints": reward["earnedPoints"],
            "totalPoints": reward["totalPoints"],
            "badges": reward["badges"],

            "location": {
                "lat": lat,
                "lng": lng,
                "accuracy": accuracy
            }
        }

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    except Exception:
        print(traceback.format_exc())

        raise HTTPException(
            status_code=500,
            detail="Unable to complete waste scanning."
        )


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
        "date": {"$regex": f"^{today}"}
    })

    return calculate_daily_progress(count)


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
                "points": d.get(
                    "points",
                    POINTS_PER_SCAN
                ),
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