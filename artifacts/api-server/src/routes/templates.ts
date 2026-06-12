import { Router } from "express";
import { db } from "@workspace/db";
import {
  schedulesTable,
  timeBlocksTable,
  templatesTable,
  templateBlocksTable,
} from "@workspace/db";
import { eq } from "drizzle-orm";
import { ApplyTemplateBody } from "@workspace/api-zod";

const router = Router();

async function getTemplateWithBlocks(id: number) {
  const template = await db.query.templatesTable.findFirst({
    where: eq(templatesTable.id, id),
    with: { blocks: true },
  });
  if (!template) return null;
  return {
    ...template,
    blocks: template.blocks.map((b) => ({ ...b, note: b.note ?? null })),
  };
}

router.get("/templates", async (req, res) => {
  const templates = await db.query.templatesTable.findMany({
    with: { blocks: true },
  });
  res.json(
    templates.map((t) => ({
      ...t,
      blocks: t.blocks.map((b) => ({ ...b, note: b.note ?? null })),
    }))
  );
});

router.get("/templates/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const template = await getTemplateWithBlocks(id);
  if (!template) {
    res.status(404).json({ error: "Template not found" });
    return;
  }
  res.json(template);
});

router.post("/templates/:id/apply", async (req, res) => {
  const templateId = Number(req.params.id);
  if (isNaN(templateId)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const parsed = ApplyTemplateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const template = await getTemplateWithBlocks(templateId);
  if (!template) {
    res.status(404).json({ error: "Template not found" });
    return;
  }

  const [schedule] = await db
    .insert(schedulesTable)
    .values({ name: parsed.data.name, date: parsed.data.date })
    .returning();

  if (template.blocks.length > 0) {
    await db.insert(timeBlocksTable).values(
      template.blocks.map((b) => ({
        scheduleId: schedule.id,
        category: b.category,
        label: b.label,
        startTime: b.startTime,
        endTime: b.endTime,
        color: b.color,
        note: b.note ?? null,
      }))
    );
  }

  const scheduleWithBlocks = await db.query.schedulesTable.findFirst({
    where: eq(schedulesTable.id, schedule.id),
    with: { blocks: true },
  });

  res.status(201).json({
    ...scheduleWithBlocks,
    createdAt: scheduleWithBlocks!.createdAt.toISOString(),
    blocks: scheduleWithBlocks!.blocks.map((b) => ({
      ...b,
      note: b.note ?? null,
    })),
  });
});

export default router;
