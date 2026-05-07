import { Router } from "express";
import { pool } from "../db";
import { generateApiKey } from "../lib/apiKeys";
import { logger } from "../lib/logger";
import bcrypt from "bcryptjs";

const router = Router();

const MAX_NAME_LENGTH = 256;

function validateName(name: unknown): name is string {
  return (
    typeof name === "string" &&
    name.length > 0 &&
    name.length <= MAX_NAME_LENGTH
  );
}

router.get("/projects", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.id, p.name, p.created_at,
              COUNT(k.id)::int AS key_count
       FROM projects p
       LEFT JOIN api_keys k ON k.project_id = p.id
       GROUP BY p.id
       ORDER BY p.created_at DESC`,
    );
    res.json(result.rows);
  } catch (err) {
    logger.error({ err }, "Failed to fetch projects");
    res.status(500).json({ error: "Failed to fetch projects" });
  }
});

router.delete("/projects/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      `DELETE FROM projects WHERE id = $1 RETURNING id, name`,
      [id],
    );
    if (result.rowCount === 0) {
      res.status(404).json({ error: "Project not found" });
      return;
    }
    res.json({ message: "Project deleted", project: result.rows[0] });
  } catch (err) {
    logger.error({ err }, "Failed to delete project");
    res.status(500).json({ error: "Failed to delete project" });
  }
});

router.post("/projects", async (req, res) => {
  const { name } = req.body;
  if (!validateName(name)) {
    res
      .status(400)
      .json({
        error: `name is required and must be a string under ${MAX_NAME_LENGTH} characters`,
      });
    return;
  }

  try {
    const project = await pool.query(
      `INSERT INTO projects (name) VALUES ($1) RETURNING *`,
      [name],
    );

    const key = generateApiKey();
    const hash = await bcrypt.hash(key, 10);
    const prefix = key.slice(0, 15);

    const apiKey = await pool.query(
      `INSERT INTO api_keys (key, key_prefix, project_id, name)
       VALUES ($1, $2, $3, 'Default') RETURNING *`,
      [hash, prefix, project.rows[0].id],
    );

    res.status(201).json({
      project: project.rows[0],
      api_key: { ...apiKey.rows[0], key },
    });
  } catch (err) {
    logger.error({ err }, "Failed to create project");
    res.status(500).json({ error: "Failed to create project" });
  }
});

router.post("/keys", async (req, res) => {
  const { projectId, name } = req.body;
  if (!projectId) {
    res.status(400).json({ error: "projectId is required" });
    return;
  }
  if (name !== undefined && !validateName(name)) {
    res
      .status(400)
      .json({
        error: `name must be a string under ${MAX_NAME_LENGTH} characters`,
      });
    return;
  }

  try {
    const key = generateApiKey();
    const hash = await bcrypt.hash(key, 10);
    const prefix = key.slice(0, 15);

    const result = await pool.query(
      `INSERT INTO api_keys (key, key_prefix, project_id, name)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [hash, prefix, projectId, name ?? "Default"],
    );

    res.status(201).json({ ...result.rows[0], key });
  } catch (err) {
    logger.error({ err }, "Failed to create API key");
    res.status(500).json({ error: "Failed to create API key" });
  }
});

router.get("/keys", async (req, res) => {
  const { projectId } = req.query;
  if (!projectId) {
    res.status(400).json({ error: "projectId is required" });
    return;
  }

  try {
    const result = await pool.query(
      `SELECT id, name, project_id, last_used_at, created_at
       FROM api_keys WHERE project_id = $1 ORDER BY created_at DESC`,
      [projectId],
    );
    res.json(result.rows);
  } catch (err) {
    logger.error({ err }, "Failed to fetch API keys");
    res.status(500).json({ error: "Failed to fetch keys" });
  }
});

router.delete("/keys/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      `DELETE FROM api_keys WHERE id = $1 RETURNING id, name`,
      [id],
    );
    if (result.rowCount === 0) {
      res.status(404).json({ error: "API key not found" });
      return;
    }
    res.json({ message: "API key revoked", key: result.rows[0] });
  } catch (err) {
    logger.error({ err }, "Failed to revoke API key");
    res.status(500).json({ error: "Failed to revoke key" });
  }
});

export default router;
