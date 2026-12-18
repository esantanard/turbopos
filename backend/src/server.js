import app from "./app.js";
import { config } from "./config.js";
import { startRefreshTokenCleanup } from "./services/refreshTokenCleanUp.services.js";

const PORT = config.port || 3000;

startRefreshTokenCleanup();

app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
