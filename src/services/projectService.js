import { Prisma } from "@prisma/client";
import prisma from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";

export const createProjectService = async (userId, data) => {
  const { name, description, status, priority, dueDate, startDate } = data;
  console.log("project service called");
  // If no due date is provided, set it to 6 months from start date or now.
  const finalDueDate = dueDate
    ? new Date(dueDate)
    : (() => {
        const date = startDate ? new Date(startDate) : new Date();
        date.setMonth(date.getMonth() + 6);
        return date;
      })();

  try {
    const project = await prisma.$transaction(async (tx) => {
      // Create the project
      const newProject = await tx.project.create({
        data: {
          name,
          description,
          status,
          priority,
          startDate: startDate ? new Date(startDate) : null,
          dueDate: finalDueDate,
          createdBy: {
            connect: {
              id: userId
            }
          }
        },
      });

      // Add the creator as the OWNER
      await tx.projectMember.create({
        data: {
          projectId: newProject.id,
          userId,
          role: "OWNER",
        },
      });

      return newProject;
    });

    return project;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        "Project already exists with this name. Please choose another name.",
        409,
      );
    }

    throw error;
  }
};

export const projectExists = async (userId, name = "", projectId = "") => {
  if(userId && name) { 
    const existingProject = await prisma.project.findUnique({ 
      where: { 
        createdById_name: { createdById: userId, name: name } 
      } 
    });

    return existingProject; 
  }

  if (name) {
    const existingProject = await prisma.project.findUnique({
      where: {
        name,
      },
    });

    return existingProject;
  }

  if (projectId) {
    const project = await prisma.project.findUnique({
      where: {
        id: projectId,
      },
    });
    return project;
  }
};

export const getAllProjectService = async (userId, page, limit) => {
  const skip = (page - 1) * limit;

  const [projects, totalProjects] = await Promise.all([
    prisma.projectMember.findMany({
      where: {
        userId,
      },
      skip,
      take: limit,
      orderBy: {
        joinedAt: "desc",
      },
      select: {
        projectId: true,
        role: true,
        joinedAt: true,
        project: {
          select: {
            id: true,
            name: true,
            description: true,
            status: true,
            priority: true,
            startDate: true,
            dueDate: true,
          },
        },
      },
    }),

    prisma.projectMember.count({
      where: {
        userId,
      },
    }),
  ]);

  const totalPages = Math.ceil(totalProjects / limit);

  return {
    projects,
    pagination: {
      currentPage: page,
      limit,
      totalProjects,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
};


export const addMemberService = async (email, role, projectId, userId) => {
  try {
    const member = await prisma.projectMember.create({
      data: {
        projectId,
        userId,
        role,
      },
      include: {
        user: true,
        project: true,
      },
    });

    return member;
  } catch (error) {
    if (error.code === "P2002") {
      console.log(error, "error in add member service");
      throw new AppError("User is already a project member", 409);
    }
  }
};

export const getProjectMemberService = async (projectId) => {
  const members = await prisma.projectMember.findMany({
    where: {
      projectId,
    },
    select: {
      user: {
        select: {
          id: true,
          username: true,
          fullName: true,
        },
      },
    },
  });

  return members.map((member) => member.user);
};

export const getProjectDataByIdService = async (projectId) => {
  const projectData = await prisma.project.findUnique({
    where: {
      id: projectId,
    },
    select: {
      id: true,
      name: true,
      description: true,
      status: true,
      priority: true,
      startDate: true,
      dueDate: true,
      members: {
        select: {
          role: true,
          joinedAt: true,
          user: {
            select: {
              username: true,
              fullName: true,
              id: true,
            },
          },
        },
      },
      tasks: {
        select: {
          id: true,
          title: true,
          description: true,
          status: true,
          priority: true,
          startDate: true,
          dueDate: true,
          assignments: {
            select: {
              assignedAt: true,
              user: {
                select: {
                  id: true,
                  username: true,
                  fullName: true,
                },
              },
            },
          },
        },
      },
    },
  });

  return projectData;
};
