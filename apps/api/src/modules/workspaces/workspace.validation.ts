
import { z } from "zod";

export const createWorkspaceSchema = z.object({
    name: z
        .string()
        .trim()
        .min(2, "Workspace name must contain at least 2 characters")
        .max(50, "Workspace name cannot exceed 50 characters"),

    description: z
        .string()
        .trim()
        .max(500, "Description cannot exceed 500 characters")
        .optional(),
});

export const updateWorkspaceSchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(2)
            .max(50)
            .optional(),

        description: z
            .string()
            .trim()
            .max(500)
            .nullable()
            .optional(),
    })
    .refine(
        (data) =>
            data.name !== undefined ||
            data.description !== undefined,
        {
            message: "Provide at least one field to update",
        }
    );

export type CreateWorkspaceInput = z.infer<
    typeof createWorkspaceSchema
>;

export type UpdateWorkspaceInput = z.infer<
    typeof updateWorkspaceSchema
>;
