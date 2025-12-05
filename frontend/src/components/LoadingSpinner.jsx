import React from "react";
import CircularProgress from "@mui/material/CircularProgress";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

export default function LoadingSpinner({ isLoading, message = "ロード中…" }) {
  if (!isLoading) return null;

  return (
    <Box
      sx={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        backgroundColor: "rgba(0,0,0,0.3)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 2000,
      }}
    >
      <CircularProgress size={70} thickness={4} />

      <Typography
        variant="h6"
        sx={{
          mt: 2,
          color: "#fff",
          fontWeight: "bold",
          textShadow: "0 1px 2px rgba(0,0,0,0.7)",
        }}
      >
        {message}
      </Typography>
    </Box>
  );
}
