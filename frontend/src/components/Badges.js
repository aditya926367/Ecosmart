// frontend/src/components/Badges.js
import React, { useEffect, useState } from "react";
import axios from "axios";

function Badges() {
  const [badges, setBadges] = useState([]);
  const [points, setPoints] = useState(0);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));
    if (!user) return;
    fetchBadges(user.email);
  }, []);

  const fetchBadges = async (email) => {
    try {
      const res = await axios.get(`http://localhost:5000/users/badges/${email}`);
      setBadges(res.data.badges || []);
      setPoints(res.data.points || 0);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>🎖 Badges</h2>
      <p>Total Points: {points}</p>
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
        {badges.map((b) => (
          <div key={b.key} style={{
            border: b.awarded ? "2px solid green" : "1px solid #ccc",
            padding: 12, borderRadius: 8, width: 180
          }}>
            <h4>{b.title}</h4>
            <p>Needed: {b.required} points</p>
            <p>{b.awarded ? "🏅 Awarded" : "⏳ Not yet"}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Badges;
