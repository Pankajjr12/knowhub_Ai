
import { Router } from "express";

import { authenticate } from "../../middleware/auth.middleware";
import { workspaceController } from "./workspace.controller";

const router = Router();

// All workspace routes require authentication.
router.use(authenticate);

router.post("/", (req, res, next) =>
  workspaceController.create(req, res, next)
);

router.get("/", (req, res, next) =>
  workspaceController.findAll(req, res, next)
);

router.get("/:id", (req, res, next) =>
  workspaceController.findById(req, res, next)
);

router.patch("/:id", (req, res, next) =>
  workspaceController.update(req, res, next)
);

router.delete("/:id", (req, res, next) =>
  workspaceController.delete(req, res, next)
);

export default router;
