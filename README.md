# 🌱 EcoSmart – AI-Powered Waste Management System

EcoSmart is an AI-powered, sensor-less waste management platform designed to promote sustainable waste disposal, encourage recycling through gamification, and improve waste collection through route optimization.

## 🚀 Key Features

### User Module
- User registration and login
- Role-based dashboard navigation
- AI-powered waste image classification
- Reward points and gamification
- Leaderboard and achievement badges
- Waste classification history
- Daily recycling goals
- Waste analytics and visualization

### Admin Module
- User management
- Waste classification statistics
- Waste hotspot visualization
- Driver performance monitoring

### Driver Module
- Waste hotspot identification
- Waste collection tracking
- Route optimization
- Interactive map visualization

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Create React App, CSS |
| Backend | Node.js, Express.js |
| AI Backend | Python, FastAPI, Uvicorn |
| Database | MongoDB |
| Database Connectivity | Mongoose, PyMongo |
| API Communication | Axios, REST APIs |
| Deep Learning | TensorFlow, Keras, EfficientNetB0 |
| Image Processing | NumPy, Pillow |
| Data Visualization | Recharts, Matplotlib, Seaborn |
| Maps and Routing | Leaflet, OpenStreetMap, OSRM, Nominatim |
| Route Optimization | Haversine Formula, Nearest Neighbor Algorithm |
| Authentication | bcryptjs and JWT in the Express service |
| Version Control | Git, GitHub |

## 🏗️ System Architecture

```text
                 React.js Frontend
                    Port 3000
                        |
                   Axios / REST
                        |
          +-------------+-------------+
          |                           |
    Node.js + Express           Python + FastAPI
       Port 5000                   Port 8000
          |                           |
       Mongoose                    PyMongo
          |                           |
          +-------------+-------------+
                        |
                     MongoDB
                    Port 27017

             FastAPI AI Pipeline
                        |
                Image Preprocessing
                        |
                  EfficientNetB0
                        |
           Waste Category + Confidence
```

## 📂 Project Structure

```text
EcoSmart/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── App.js
│   │   └── index.js
│   ├── package.json
│   └── package-lock.json
│
├── backend/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── server.js
│   ├── .env.example
│   └── package.json
│
├── ai/
│   ├── ai_api.py
│   ├── train_model.py
│   ├── evaluate_model.py
│   ├── reward_engine.py
│   ├── route_optimizer.py
│   └── class_names.txt
│
├── outputs/
├── .gitignore
└── README.md
```

The training dataset, trained model files, installed dependencies, local database files and environment secrets are excluded from version control.

## 🧠 AI Waste Classification

EcoSmart uses EfficientNetB0 with transfer learning for waste image classification.

### Supported Waste Categories

1. Cardboard
2. E-waste
3. Glass
4. Metal
5. Organic
6. Paper
7. Plastic
8. Trash

### Model Configuration

| Parameter | Configuration |
|---|---|
| Architecture | EfficientNetB0 |
| Pretrained Weights | ImageNet |
| Input Shape | 224 × 224 × 3 |
| Batch Size | 32 |
| Optimizer | AdamW |
| Loss Function | Categorical Crossentropy |
| Output Activation | Softmax |
| Training Strategy | Transfer Learning and Fine-tuning |
| Model Format | Keras |

### Prediction Workflow

```text
Image Capture / Upload
          ↓
React Frontend
          ↓
FastAPI Prediction Endpoint
          ↓
Image Preprocessing
          ↓
EfficientNetB0 Model
          ↓
Waste Classification
          ↓
MongoDB Storage
          ↓
Reward Points Update
          ↓
Prediction Result
```

## 📊 Model Evaluation

The model evaluation pipeline includes:

- Accuracy and loss curves
- Confusion matrix
- Precision
- Recall
- F1-score
- Dataset class distribution
- Model architecture visualization

Evaluation scripts are included in the repository. Actual performance metrics depend on the trained model and validation dataset.

## 🗺️ Route Optimization

EcoSmart implements waste collection route optimization using:

- Haversine Formula for geographical distance calculation.
- Nearest Neighbor Algorithm for ordering collection locations.
- Leaflet for interactive map visualization.
- OpenStreetMap for map data.
- OSRM for road-based route generation.

The nearest-neighbor approach provides a heuristic route and does not guarantee the globally shortest route.

## 🗄️ Database

MongoDB is used as the shared database for both backend services.

**Database Name:** ecosmart

| Collection | Purpose |
|---|---|
| users | User accounts, roles and reward points |
| predictions | AI classification results |
| scans | Waste scan records |
| collections | Driver waste collection records |

Node.js connects to MongoDB through Mongoose, while Python connects through PyMongo.

## ⚙️ Installation and Setup

### Prerequisites

- Node.js and npm
- Python
- MongoDB Server
- MongoDB Shell
- Git
- Compatible trained AI model

### 1. Clone the Repository

```bash
git clone YOUR_ECOSMART_REPOSITORY_URL
cd EcoSmart
```

### 2. Configure MongoDB

Start MongoDB locally.

```text
mongodb://localhost:27017/ecosmart
```

### 3. Setup Node.js Backend

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` as the template.

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/ecosmart
JWT_SECRET=your_generated_secure_secret
```

Start the backend:

```bash
node server.js
```

Backend URL: http://localhost:5000

### 4. Setup Python AI Backend

Open a separate terminal from the project root.

```bash
cd ai
python -m pip install fastapi uvicorn tensorflow numpy pillow pymongo python-multipart
```

Place the compatible `final_model.keras` file inside the `ai` directory.

Start FastAPI:

```bash
python -m uvicorn ai_api:app --host 127.0.0.1 --port 8000
```

FastAPI URL: http://localhost:8000

Swagger API Documentation: http://localhost:8000/docs

### 5. Setup React Frontend

Open another terminal from the project root.

```bash
cd frontend
npm install
npm start
```

Frontend URL: http://localhost:3000

## 🔗 API Endpoints

### FastAPI

| Method | Endpoint | Description |
|---|---|---|
| POST | /auth/register | Register user |
| POST | /auth/login | User login |
| POST | /predict | Classify waste image |
| GET | /leaderboard | User rankings |
| GET | /history/{username} | Prediction history |
| GET | /daily/{username} | Daily goal progress |
| GET | /stats/wastecounts | Waste statistics |
| GET | /stats/hotspots | Waste hotspots |
| GET | /stats/user-wastecounts/{username} | User waste statistics |
| GET | /stats/user-hotspots/{username} | User hotspots |
| GET | /route | Collection route |
| GET | /admin/users | User management |
| DELETE | /admin/delete/{email} | Delete user |
| GET | /admin/stats | Admin statistics |
| POST | /driver/collect | Record waste collection |
| GET | /admin/driver-stats | Driver statistics |

### Express.js

| Method | Endpoint | Description |
|---|---|---|
| POST | /users/register | User registration |
| POST | /users/login | JWT generation |
| POST | /users/award | Reward points |
| GET | /users/:email | User details |
| GET | /users/history/:email | Scan history |
| GET | /users/leaderboard/top/:n | Leaderboard |
| GET | /users/badges/:email | Achievement badges |
| GET | /users/daily/:email | Daily progress |
| GET | /stats/wastecounts | Waste statistics |
| GET | /stats/hotspots | Waste hotspots |
| GET | /route/optimize | Route optimization |
| POST | /scan/add | Store scan |

## 🎮 Gamification

The FastAPI prediction workflow awards 10 points for each successful prediction and maintains a daily target of 200 points.

The Express service contains additional category-based reward and badge logic.

## ✅ Verified Functionality

The following functionality has been tested in the local development environment:

- React frontend startup
- Node.js and Express backend startup
- FastAPI backend startup
- MongoDB connectivity
- User registration and login
- AI image classification
- Prediction storage
- Reward points calculation
- Leaderboard
- Prediction history
- Daily goal tracking

## ⚠️ Known Limitations

EcoSmart is currently a development-stage prototype.

- Authentication and authorization require further security improvements.
- FastAPI password storage requires secure password hashing.
- Prediction GPS coordinates are currently hardcoded.
- Reward and badge logic requires synchronization between backend services.
- Driver collection API integration requires further verification and correction.
- Duplicate backend functionality requires consolidation.
- Existing dependency vulnerabilities require review.
- The dataset and trained model are not bundled with this repository.

The application should not be deployed publicly without addressing these limitations.

## 🔮 Future Improvements

- Modern and responsive frontend redesign
- Centralized authentication and authorization
- Real-time GPS-based waste tracking
- Improved route optimization
- Unified reward and badge management
- Centralized API configuration
- Automated testing
- Docker-based deployment
- Cloud database integration
- Production-ready security

## 👨‍💻 Developer Contribution

My primary contributions include:

- Frontend development using React.js
- Backend development using REST APIs
- MongoDB database connectivity
- Frontend and backend integration
- AI prediction API integration
- Dashboard development
- Reward and leaderboard integration
- Waste analytics and map visualization

## 🌍 Project Objective

To encourage responsible waste disposal, promote recycling habits, and demonstrate how artificial intelligence and full-stack development can contribute to smarter and more sustainable cities.

---

**EcoSmart – Building a cleaner and smarter future through technology.**