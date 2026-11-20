import express from "express"
import { register, login, getUsers } from "../Controller/authController.js";
import protect from "../Middleware/authMiddleware.js"

const authroute = express.Router()

authroute.post("/register", register)
authroute.post("/login", login)

export default authroute;