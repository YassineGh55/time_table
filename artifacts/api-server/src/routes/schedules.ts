import { Router } from "express";
import { db } from "@workspace/db";
import {
  schedulesTable,
  timeBlocksTable,
} from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import {
  CreateScheduleBody,
  UpdateScheduleBody,
  AddTimeBlockBody,
  UpdateTimeBlockBody,
} from "@workspace/api-zod";

const router = Router();

function parseTime(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

async function getScheduleWithBlocks(id: number) {
  const schedule = await db.query.schedulesTable.findFirst({
    where: eq(schedulesTable.id, id),
    with: { blocks: true },
  });
  if (!schedule) return null;
  return {
    ...schedule,
    createdAt: schedule.createdAt.toISOString(),
    blocks: schedule.blocks.map((b) => ({
      ...b,
      note: b.note ?? null,
    })),
  };
}

router.get("/schedules/summary", async (req, res) => {
  const blocks = await db.select().from(timeBlocksTable);
  const scheduleCount = (
    await db.select({ count: sql<number>`count(*)` }).from(schedulesTable)
  )[0]?.count ?? 0;

  let totalSelfMinutes = 0;
  let totalWorkMinutes = 0;
  let totalOthersMinutes = 0;

  for (const b of blocks) {
    const mins = parseTime(b.endTime) - parseTime(b.startTime);
    if (b.category === "self") totalSelfMinutes += mins;
    else if (b.category === "work") totalWorkMinutes += mins;
    else if (b.category === "others") totalOthersMinutes += mins;
  }

  res.json({
    totalSelfMinutes,
    totalWorkMinutes,
    totalOthersMinutes,
    scheduleCount: Number(scheduleCount),
  });
});

router.get("/schedules", async (req, res) => {
  const schedules = await db.query.schedulesTable.findMany({
    with: { blocks: true },
    orderBy: (s, { desc }) => [desc(s.createdAt)],
  });
  res.json(
    schedules.map((s) => ({
      ...s,
      createdAt: s.createdAt.toISOString(),
      blocks: s.blocks.map((b) => ({ ...b, note: b.note ?? null })),
    }))
  );
});

router.post("/schedules", async (req, res) => {
  const parsed = CreateScheduleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const [schedule] = await db
    .insert(schedulesTable)
    .values({ name: parsed.data.name, date: parsed.data.date })
    .returning();
  res.status(201).json({
    ...schedule,
    createdAt: schedule.createdAt.toISOString(),
    blocks: [],
  });
});

router.get("/schedules/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const schedule = await getScheduleWithBlocks(id);
  if (!schedule) {
    res.status(404).json({ error: "Schedule not found" });
    return;
  }
  res.json(schedule);
});

router.patch("/schedules/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const parsed = UpdateScheduleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  await db
    .update(schedulesTable)
    .set(parsed.data)
    .where(eq(schedulesTable.id, id));
  const updated = await getScheduleWithBlocks(id);
  if (!updated) {
    res.status(404).json({ error: "Schedule not found" });
    return;
  }
  res.json(updated);
});

router.delete("/schedules/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(schedulesTable).where(eq(schedulesTable.id, id));
  res.status(204).send();
});

router.post("/schedules/:id/blocks", async (req, res) => {
  const scheduleId = Number(req.params.id);
  if (isNaN(scheduleId)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const parsed = AddTimeBlockBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const [block] = await db
    .insert(timeBlocksTable)
    .values({ ...parsed.data, scheduleId, note: parsed.data.note ?? null })
    .returning();
  res.status(201).json({ ...block, note: block.note ?? null });
});

router.patch("/schedules/:id/blocks/:blockId", async (req, res) => {
  const blockId = Number(req.params.blockId);
  if (isNaN(blockId)) {
    res.status(400).json({ error: "Invalid blockId" });
    return;
  }
  const parsed = UpdateTimeBlockBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const [block] = await db
    .update(timeBlocksTable)
    .set(parsed.data)
    .where(eq(timeBlocksTable.id, blockId))
    .returning();
  if (!block) {
    res.status(404).json({ error: "Block not found" });
    return;
  }
  res.json({ ...block, note: block.note ?? null });
});

router.delete("/schedules/:id/blocks/:blockId", async (req, res) => {
  const blockId = Number(req.params.blockId);
  if (isNaN(blockId)) {
    res.status(400).json({ error: "Invalid blockId" });
    return;
  }
  await db.delete(timeBlocksTable).where(eq(timeBlocksTable.id, blockId));
  res.status(204).send();
});

export default router;
