const IS_PROD = true;

const server = IS_PROD
    ? "https://apnavideocall-backend-2x4w.onrender.com"
    : "http://localhost:8000";

export default server;