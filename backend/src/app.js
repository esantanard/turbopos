import express from "express";
import cookieParser from "cookie-parser";
import { config } from "./config.js";
import usersRoutes from "./routes/users.routes.js";
import authRoutes from "./routes/auth.routes.js"
import limiter from "./middlewares/limiter.middleware.js";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware.js";
import { startRefreshTokenCleanup } from "./services/refreshTokenCleanUp.services.js";

const PORT = config.port || 3000;
const app = express();
app.set('trust proxy', 1)

const startTime = Date.now();

app.use(express.json());
app.use(cookieParser());
app.use(limiter);

app.get('/health', (req, res) => {
    const upTimeSeconds = Math.floor((Date.now() - startTime) / 1000)
    res.json(
        {
            mensaje: "Servidor corriendo",
            upTimeSeconds: upTimeSeconds,
            timestamp: new Date().toISOString()
        }
    );
})

app.use("/api/v1", usersRoutes);
app.use("/api/v1", authRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

startRefreshTokenCleanup();

app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
})

export default app;