import React, { useEffect, useState } from "react";
import axios from "axios";
import "./DailyGoal.css";

function DailyGoal() {
  const [daily, setDaily] = useState({
    dailyPoints: 0,
    dailyGoal: 200,
    percent: 0
  });

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));

    if (!user || !user.name) return;

    fetchDaily(user.name);

    const interval = setInterval(() => {
      fetchDaily(user.name);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const fetchDaily = async (username) => {
    try {
      const res = await axios.get(
        `http://localhost:8000/daily/${username}`
      );

      setDaily(res.data);
    } catch (err) {
      console.error("Daily Goal Error:", err);
    }
  };

  return (
    <div className="goal-page">
      <div className="goal-card">

        <div className="goal-icon">
          🔥
        </div>

        <h1 className="goal-title">
          Daily Goal Challenge
        </h1>

        <p className="goal-points">
          {daily.dailyPoints} / {daily.dailyGoal} Points
        </p>

        <div className="progress-bar">
          <div
            className={`progress-fill ${
              daily.percent >= 100 ? "completed" : ""
            }`}
            style={{
              width: `${Math.min(daily.percent, 100)}%`
            }}
          />
        </div>

        <p className="goal-percent">
          {daily.percent}% Completed
        </p>

        <div className="goal-message">
          {daily.percent >= 100
            ? "🎉 Congratulations! Goal Achieved!"
            : "💪 Keep Recycling & Earn More Points!"}
        </div>

      </div>
    </div>
  );
}

export default DailyGoal;