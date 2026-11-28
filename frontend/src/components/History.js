import React, { useEffect, useState } from "react";
import axios from "axios";
import "./History.css";

function History() {
  const [history, setHistory] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));

    if (!user || !user.name) return;

    fetchHistory(user.name);
  }, []);

  const fetchHistory = async (username) => {
    try {
      const res = await axios.get(
        `http://localhost:8000/history/${username}`
      );

      setHistory(res.data.history || []);
      setFiltered(res.data.history || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    let data = [...history];

    if (search) {
      data = data.filter((h) =>
        h.waste_type
          .toLowerCase()
          .includes(search.toLowerCase())
      );
    }

    const now = new Date();

    if (filter === "today") {
      data = data.filter(
        (h) =>
          new Date(h.date).toDateString() ===
          now.toDateString()
      );
    }

    if (filter === "week") {
      data = data.filter((h) => {
        const d = new Date(h.date);
        return (
          (now - d) /
            (1000 * 60 * 60 * 24) <=
          7
        );
      });
    }

    setFiltered(data);
  }, [search, filter, history]);

  const exportHistory = () => {
    const content = filtered
      .map(
        (h) =>
          `${h.waste_type} | +${h.points} | ${Math.round(
            h.confidence * 100
          )}% | ${h.date}`
      )
      .join("\n");

    const blob = new Blob([content], {
      type: "text/plain",
    });

    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "scan_history.txt";
    link.click();
  };

  return (
    <div className="history-page">
      <div className="history-card">

        <h1 className="history-title">
          📜 Scan History
        </h1>

        <div className="history-controls">

          <input
            type="text"
            placeholder="🔍 Search Waste Type"
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
            className="history-input"
          />

          <select
            value={filter}
            onChange={(e) =>
              setFilter(e.target.value)
            }
            className="history-select"
          >
            <option value="all">
              All Records
            </option>

            <option value="today">
              Today
            </option>

            <option value="week">
              Last 7 Days
            </option>
          </select>

          <button
            className="history-btn"
            onClick={exportHistory}
          >
            📥 Export
          </button>

        </div>

        {filtered.length === 0 ? (
          <p className="history-empty">
            No history found
          </p>
        ) : (
          <div className="table-container">
            <table className="history-table">

              <thead>
                <tr>
                  <th>Waste Type</th>
                  <th>Points</th>
                  <th>Confidence</th>
                  <th>Date</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((h, i) => (
                  <tr key={i}>
                    <td>{h.waste_type}</td>

                    <td className="points">
                      +{h.points}
                    </td>

                    <td>
                      {Math.round(
                        h.confidence * 100
                      )}
                      %
                    </td>

                    <td>
                      {new Date(
                        h.date
                      ).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

      </div>
    </div>
  );
}

export default History;