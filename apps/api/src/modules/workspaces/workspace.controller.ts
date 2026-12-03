
import type {
    Response,
    NextFunction,
} from "express";

import type { AuthRequest } from "../../middleware/auth.middleware";

import { workspaceService } from "./workspace.service";

import {
    createWorkspaceSchema,
    updateWorkspaceSchema,
} from "./workspace.validation";

function getWorkspaceId(req: AuthRequest): string | null {
    const id = req.params.id;

    if (typeof id !== "string" || !id.trim()) {
        return null;
    }

    return id;
}

export class WorkspaceController {
    async create(
        req: AuthRequest,
        res: Response,
        next: NextFunction
    ) {
        try {
            const parsed = createWorkspaceSchema.safeParse(req.body);

            if (!parsed.success) {
                return res.status(400).json({
                    message: "Validation failed",
                    errors: parsed.error.flatten(),
                });
            }

            const workspace = await workspaceService.create(
                req.userId!,
                parsed.data
            );

            return res.status(201).json({
                message: "Workspace created successfully",
                data: workspace,
            });
        } catch (error) {
            next(error);
        }
    }

    async findAll(
        req: AuthRequest,
        res: Response,
        next: NextFunction
    ) {
        try {
            const workspaces = await workspaceService.findAll(
                req.userId!
            );

            return res.status(200).json({
                message: "Workspaces fetched successfully",
                data: workspaces,
            });
        } catch (error) {
            next(error);
        }
    }

    async findById(
        req: AuthRequest,
        res: Response,
        next: NextFunction
    ) {
        try {
            const workspaceId = getWorkspaceId(req);

            if (!workspaceId) {
                return res.status(400).json({
                    message: "Invalid workspace ID",
                });
            }

            const workspace = await workspaceService.findById(
                req.userId!,
                workspaceId
            );

            if (!workspace) {
                return res.status(404).json({
                    message: "Workspace not found",
                });
            }

            return res.status(200).json({
                message: "Workspace fetched successfully",
                data: workspace,
            });
        } catch (error) {
            next(error);
        }
    }

    async update(
        req: AuthRequest,
        res: Response,
        next: NextFunction
    ) {
        try {
            const workspaceId = getWorkspaceId(req);

            if (!workspaceId) {
                return res.status(400).json({
                    message: "Invalid workspace ID",
                });
            }

            const parsed = updateWorkspaceSchema.safeParse(req.body);

            if (!parsed.success) {
                return res.status(400).json({
                    message: "Validation failed",
                    errors: parsed.error.flatten(),
                });
            }

            const workspace = await workspaceService.update(
                req.userId!,
                workspaceId,
                parsed.data
            );

            if (!workspace) {
                return res.status(404).json({
                    message: "Workspace not found",
                });
            }

            return res.status(200).json({
                message: "Workspace updated successfully",
                data: workspace,
            });
        } catch (error) {
            next(error);
        }
    }

    async delete(
        req: AuthRequest,
        res: Response,
        next: NextFunction
    ) {
        try {
            const workspaceId = getWorkspaceId(req);

            if (!workspaceId) {
                return res.status(400).json({
                    message: "Invalid workspace ID",
                });
            }

            const deleted = await workspaceService.delete(
                req.userId!,
                workspaceId
            );

            if (!deleted) {
                return res.status(404).json({
                    message: "Workspace not found",
                });
            }

            return res.status(200).json({
                message: "Workspace deleted successfully",
            });
        } catch (error) {
            next(error);
        }
    }
}

export const workspaceController = new WorkspaceController();
