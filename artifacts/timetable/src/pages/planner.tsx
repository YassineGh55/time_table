import React, { useState, useMemo } from "react";
import { format, startOfToday, parse, differenceInMinutes } from "date-fns";
import { 
  useListSchedules, 
  useCreateSchedule,
  useGetSchedule,
  useAddTimeBlock,
  useDeleteTimeBlock,
  getListSchedulesQueryKey,
  getGetScheduleQueryKey,
  getGetScheduleSummaryQueryKey,
  TimeBlockCategory
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Calendar as CalendarIcon, Clock, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

const categoryColors = {
  self: "var(--color-self)",
  work: "var(--color-work)",
  others: "var(--color-others)",
};

const categoryLabels = {
  self: "Self Care",
  work: "Work & Focus",
  others: "Social & Others",
};

export default function Planner() {
  const today = format(startOfToday(), "yyyy-MM-dd");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: schedules, isLoading: isLoadingSchedules } = useListSchedules({
    query: { queryKey: getListSchedulesQueryKey() }
  });

  const todayScheduleId = useMemo(() => {
    return schedules?.find(s => s.date === today)?.id;
  }, [schedules, today]);

  const { data: schedule, isLoading: isLoadingSchedule } = useGetSchedule(todayScheduleId!, {
    query: { 
      enabled: !!todayScheduleId,
      queryKey: getGetScheduleQueryKey(todayScheduleId!)
    }
  });

  const createSchedule = useCreateSchedule({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListSchedulesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetScheduleSummaryQueryKey() });
        toast({ title: "Schedule created!" });
      }
    }
  });

  const addTimeBlock = useAddTimeBlock({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetScheduleQueryKey(todayScheduleId!) });
        queryClient.invalidateQueries({ queryKey: getGetScheduleSummaryQueryKey() });
        setIsAddingBlock(false);
        toast({ title: "Time block added!" });
      }
    }
  });

  const deleteTimeBlock = useDeleteTimeBlock({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetScheduleQueryKey(todayScheduleId!) });
        queryClient.invalidateQueries({ queryKey: getGetScheduleSummaryQueryKey() });
        toast({ title: "Time block deleted" });
      }
    }
  });

  const [isAddingBlock, setIsAddingBlock] = useState(false);
  const [newBlock, setNewBlock] = useState({
    label: "",
    category: "work" as TimeBlockCategory,
    startTime: "09:00",
    endTime: "10:00",
    color: categoryColors.work,
  });

  const handleCreateToday = () => {
    createSchedule.mutate({
      data: {
        name: `My Plan for ${format(new Date(), "MMMM d")}`,
        date: today
      }
    });
  };

  const handleAddBlock = () => {
    if (!todayScheduleId) return;
    addTimeBlock.mutate({
      id: todayScheduleId,
      data: {
        ...newBlock,
        color: categoryColors[newBlock.category as keyof typeof categoryColors]
      }
    });
  };

  if (isLoadingSchedules || (todayScheduleId && isLoadingSchedule)) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-primary/20" />
          <div className="h-4 w-32 bg-muted rounded" />
        </div>
      </div>
    );
  }

  if (!todayScheduleId) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] text-center space-y-6">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-24 h-24 rounded-3xl bg-secondary/20 flex items-center justify-center rotate-6"
        >
          <CalendarIcon className="w-12 h-12 text-secondary -rotate-6" />
        </motion.div>
        <div className="space-y-2 max-w-md">
          <h2 className="text-3xl font-bold">A fresh day awaits</h2>
          <p className="text-muted-foreground text-lg">You haven't created a schedule for today yet. Let's make it a good one.</p>
        </div>
        <Button 
          size="lg" 
          onClick={handleCreateToday}
          disabled={createSchedule.isPending}
          className="rounded-2xl h-14 px-8 text-lg bg-primary hover:bg-primary/90 text-white"
        >
          <Plus className="w-5 h-5 mr-2" />
          Create Today's Plan
        </Button>
      </div>
    );
  }

  // Calculate timeline
  const WAKING_HOUR_START = 6; // 6 AM
  const WAKING_HOUR_END = 24; // 12 AM
  const totalMinutes = (WAKING_HOUR_END - WAKING_HOUR_START) * 60;

  const getBlockStyle = (startTime: string, endTime: string) => {
    const start = parse(startTime, "HH:mm", new Date());
    const end = parse(endTime, "HH:mm", new Date());
    const dayStart = parse(`${WAKING_HOUR_START}:00`, "HH:mm", new Date());
    
    let startOffset = differenceInMinutes(start, dayStart);
    if (startOffset < 0) startOffset = 0;
    
    let duration = differenceInMinutes(end, start);
    if (duration <= 0) duration = 30; // Min height

    const top = (startOffset / totalMinutes) * 100;
    const height = (duration / totalMinutes) * 100;

    return { top: `${top}%`, height: `${height}%` };
  };

  const hours = Array.from({ length: WAKING_HOUR_END - WAKING_HOUR_START + 1 }, (_, i) => i + WAKING_HOUR_START);

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{schedule?.name}</h1>
          <p className="text-muted-foreground mt-1">
            {format(new Date(schedule?.date || today), "EEEE, MMMM do, yyyy")}
          </p>
        </div>
        
        <Dialog open={isAddingBlock} onOpenChange={setIsAddingBlock}>
          <DialogTrigger asChild>
            <Button className="rounded-xl h-12 bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20">
              <Plus className="w-5 h-5 mr-2" />
              Add Time Block
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px] rounded-3xl">
            <DialogHeader>
              <DialogTitle>Add to your day</DialogTitle>
            </DialogHeader>
            <div className="grid gap-6 py-4">
              <div className="space-y-2">
                <Label htmlFor="label">What are you doing?</Label>
                <Input 
                  id="label" 
                  value={newBlock.label}
                  onChange={(e) => setNewBlock({...newBlock, label: e.target.value})}
                  className="rounded-xl h-12"
                  placeholder="e.g. Deep Work, Reading, Lunch"
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select 
                  value={newBlock.category} 
                  onValueChange={(val: TimeBlockCategory) => setNewBlock({...newBlock, category: val})}
                >
                  <SelectTrigger className="rounded-xl h-12">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="self">
                      <div className="flex items-center">
                        <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: categoryColors.self }} />
                        Self Care
                      </div>
                    </SelectItem>
                    <SelectItem value="work">
                      <div className="flex items-center">
                        <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: categoryColors.work }} />
                        Work & Focus
                      </div>
                    </SelectItem>
                    <SelectItem value="others">
                      <div className="flex items-center">
                        <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: categoryColors.others }} />
                        Social & Others
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startTime">Start Time</Label>
                  <Input 
                    id="startTime" 
                    type="time" 
                    value={newBlock.startTime}
                    onChange={(e) => setNewBlock({...newBlock, startTime: e.target.value})}
                    className="rounded-xl h-12"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endTime">End Time</Label>
                  <Input 
                    id="endTime" 
                    type="time" 
                    value={newBlock.endTime}
                    onChange={(e) => setNewBlock({...newBlock, endTime: e.target.value})}
                    className="rounded-xl h-12"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button 
                onClick={handleAddBlock} 
                disabled={addTimeBlock.isPending || !newBlock.label}
                className="w-full rounded-xl h-12"
              >
                Add Block
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-card rounded-3xl p-6 shadow-sm border border-border">
        <div className="relative" style={{ height: '800px' }}>
          {/* Time axis */}
          <div className="absolute left-0 top-0 bottom-0 w-16 border-r border-border/50">
            {hours.map((hour) => (
              <div 
                key={hour} 
                className="absolute w-full text-xs text-muted-foreground font-medium pr-3 text-right -translate-y-1/2"
                style={{ top: `${((hour - WAKING_HOUR_START) * 60 / totalMinutes) * 100}%` }}
              >
                {hour === 12 ? '12 PM' : hour === 24 ? '12 AM' : hour > 12 ? `${hour - 12} PM` : `${hour} AM`}
              </div>
            ))}
          </div>

          {/* Grid lines */}
          <div className="absolute left-16 right-0 top-0 bottom-0">
            {hours.map((hour) => (
              <div 
                key={`grid-${hour}`} 
                className="absolute w-full border-t border-border/30"
                style={{ top: `${((hour - WAKING_HOUR_START) * 60 / totalMinutes) * 100}%` }}
              />
            ))}
            
            {/* Blocks */}
            <div className="absolute inset-0 pl-4 pr-2">
              <AnimatePresence>
                {schedule?.blocks.map((block) => {
                  const style = getBlockStyle(block.startTime, block.endTime);
                  return (
                    <motion.div
                      key={block.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      className="absolute left-4 right-2 p-3 rounded-2xl overflow-hidden group shadow-sm transition-shadow hover:shadow-md border border-white/20 dark:border-black/20"
                      style={{
                        top: style.top,
                        height: style.height,
                        backgroundColor: categoryColors[block.category] + '20', // 20% opacity background
                        borderLeft: `6px solid ${categoryColors[block.category]}`,
                      }}
                    >
                      <div className="flex justify-between items-start h-full">
                        <div>
                          <div className="font-bold text-foreground">{block.label}</div>
                          <div className="text-xs font-medium mt-1 flex items-center gap-1" style={{ color: categoryColors[block.category] }}>
                            <Clock className="w-3 h-3" />
                            {block.startTime} - {block.endTime}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 rounded-full hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => {
                            if(confirm("Delete this block?")) {
                              deleteTimeBlock.mutate({ id: todayScheduleId, blockId: block.id });
                            }
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
