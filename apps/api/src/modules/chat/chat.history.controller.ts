
import type { Response, NextFunction } from "express";
import type { AuthRequest } from "../../middleware/auth.middleware";
import { prisma } from "../../lib/prisma";

// GET /api/chat/conversations?workspaceId=...
export async function getConversationsController(
    req: AuthRequest,
    res: Response,
    next: NextFunction
) {
    try {
        const userId = req.userId;
        const workspaceId = req.query.workspaceId;

        if (!userId) {
            res.status(401).json({ message: "Unauthorized." });
            return;
        }

        if (typeof workspaceId !== "string" || !workspaceId.trim()) {
            res.status(400).json({
                message: "workspaceId is required.",
            });
            return;
        }

        const conversations = await prisma.conversation.findMany({
            where: {
                userId,
                workspaceId,
            },
            orderBy: {
                updatedAt: "desc",
            },
            include: {
                _count: {
                    select: {
                        messages: true,
                    },
                },
            },
        });

        res.status(200).json({
            message: "Conversations retrieved successfully.",
            data: conversations,
        });
    } catch (error) {
        next(error);
    }
}

// GET /api/chat/conversations/:id
export async function getConversationController(
    req: AuthRequest,
    res: Response,
    next: NextFunction
) {
    try {
        const userId = req.userId;
        const conversationId = Array.isArray(req.params.id)
            ? req.params.id[0]
            : req.params.id;

        if (!conversationId) {
            res.status(400).json({
                message: "Invalid conversation ID.",
            });
            return;
        }

        if (!userId) {
            res.status(401).json({ message: "Unauthorized." });
            return;
        }

        const conversation = await prisma.conversation.findFirst({
            where: {
                id: conversationId,
                userId,
            },
            include: {
                messages: {
                    orderBy: {
                        createdAt: "asc",
                    },
                },
            },
        });

        if (!conversation) {
            res.status(404).json({
                message: "Conversation not found or access denied.",
            });
            return;
        }

        res.status(200).json({
            message: "Conversation retrieved successfully.",
            data: conversation,
        });
    } catch (error) {
        next(error);
    }
}

// DELETE /api/chat/conversations/:id
export async function deleteConversationController(
    req: AuthRequest,
    res: Response,
    next: NextFunction
) {
    try {
        const userId = req.userId;
        const conversationId = Array.isArray(req.params.id)
            ? req.params.id[0]
            : req.params.id;

        if (!conversationId) {
            res.status(400).json({
                message: "Invalid conversation ID.",
            });
            return;
        }

        if (!userId) {
            res.status(401).json({ message: "Unauthorized." });
            return;
        }

        const conversation = await prisma.conversation.findFirst({
            where: {
                id: conversationId,
                userId,
            },
            select: {
                id: true,
            },
        });

        if (!conversation) {
            res.status(404).json({
                message: "Conversation not found or access denied.",
            });
            return;
        }

        await prisma.conversation.delete({
            where: {
                id: conversation.id,
            },
        });

        res.status(200).json({
            message: "Conversation deleted successfully.",
        });
    } catch (error) {
        next(error);
    }
}
