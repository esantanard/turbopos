import { Router } from "express";
import UserController from "../controllers/users.controller.js";

const router = Router();

router.get("/users", UserController.getUsers);
router.put("/users/:public_id", UserController.updateUsers)

export default router;