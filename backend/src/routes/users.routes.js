import { Router } from "express";
import UserController from "../controllers/users.controllers.js";

const router = Router();

router.get("/users", UserController.getUsers);
router.post("/users", UserController.addUsers);
router.get("/users/verify", UserController.verifyUsers);
router.put("/users/:public_id", UserController.updateUsers)

export default router;