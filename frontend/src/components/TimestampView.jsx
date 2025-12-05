import React from "react";

function unixtimeToJstFormat(unixtime) {
  if (!unixtime) return "";

  return new Date(unixtime * 1000).toLocaleString("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function TimestampView({ unixtime }) {
  return (
    <div
      style={{
        position: "absolute",
        top: "20px",
        right: "20px",
        padding: "6px 10px",
        background: "rgba(0,0,0,0.6)",
        color: "white",
        borderRadius: "6px",
        fontSize: "14px",
        zIndex: 1100,
        pointerEvents: "none"
      }}
    >
      {unixtimeToJstFormat(unixtime)}
    </div>
  );
}
