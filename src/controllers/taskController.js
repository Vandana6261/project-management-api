import { projectExists } from "../services/projectService.js";
import { checkProjectMembers, createTaskService, getAssignedTaskService, getTaskByIdService, updateTaskService } from "../services/taskService.js";
import { AppError } from "../utils/AppError.js";
import { createTaskSchema } from "../validations/taskValidation.js";

export const createTask = async (req, res) => {
  const taskData = req.body;

  const validationResult = createTaskSchema.safeParse(req.body);

  if (!validationResult.success) {
    console.log(validationResult, "validate Result");
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      error: validationResult.error.issues,
    });
  }

  const projectId = taskData.projectId;

  const isProjectNameExist = await projectExists("", taskData.projectId);
  if (!isProjectNameExist)
    throw new AppError("Project doesn't exist with this name", 409);

  const invalidMembers = await checkProjectMembers(
    taskData.projectId,
    taskData.members,
  );
  if(invalidMembers.length) {
    throw new AppError("All assigned user must belongs to the project", 409)
  }

  const task = await createTaskService(taskData);

  return res.status(201).json({ success: true, message: "Task Created Successfully" });
};

export const getAssignedTask = async (req, res) => {
  const userId = req.user.userId;
  const projectId = req.query.projectId;

  if (projectId) {
    const isProjectExist = await projectExists("", projectId);
    if (!isProjectExist) {
      throw new AppError("Project doesn't exist with this ID", 404);
    }
  }

  const userTasks = await getAssignedTaskService(userId, projectId);
  return res.status(200).json({ success: true, data: userTasks });
};

export const getTaskById = async (req, res) => {
  const { taskId } = req.params;
  const task = await getTaskByIdService(taskId);
  if (!task) {
    throw new AppError("Task not found", 404);
  }
  return res.status(200).json({ success: true, data: task });
};

export const updateTask = async (req, res) => {
  const { taskId } = req.params;
  const existingTask = await getTaskByIdService(taskId);
  if (!existingTask) {
    throw new AppError("Task not found", 404);
  }

  if (req.body.members && Array.isArray(req.body.members)) {
    const invalidMembers = await checkProjectMembers(
      existingTask.projectId,
      req.body.members
    );
    if (invalidMembers.length) {
      throw new AppError("All assigned user must belongs to the project", 409);
    }
  }

  const updated = await updateTaskService(taskId, req.body);
  return res.status(200).json({ success: true, message: "Task updated successfully", data: updated });
};