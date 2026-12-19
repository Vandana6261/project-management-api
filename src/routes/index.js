import express from "express";
import authRoute from "./authRoute.js";
import projectRoute from "./projectRoute.js";
import taskRoute from "./taskRoute.js";


const app = express();
const router = express.Router();

console.log("index router loaded");

router.use("/auth", authRoute);
router.use("/project", projectRoute);
router.use("/project/task", taskRoute);


export default router;