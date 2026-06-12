import React from "react";
import { format } from "date-fns";
import { 
  useListSchedules, 
  useDeleteSchedule,
  getListSchedulesQueryKey,
  getGetScheduleSummaryQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { List, Calendar as CalendarIcon, Trash2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { Link } from "wouter";

const categoryColors = {
  self: "var(--color-self)",
  work: "var(--color-work)",
  others: "var(--color-others)",
};

export default function Schedules() {
  const queryClient = useQueryClient();
  const { data: schedules, isLoading } = useListSchedules({
    query: { queryKey: getListSchedulesQueryKey() }
  });

  const deleteSchedule = useDeleteSchedule({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListSchedulesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetScheduleSummaryQueryKey() });
      }
    }
  });

  // Sort descending by date
  const sortedSchedules = schedules ? [...schedules].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()) : [];

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl md:text-4xl font-black text-foreground">
          My <span className="text-secondary">Schedules</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-xl">
          A history of your planned days. Reflect on how you've been balancing your time.
        </p>
      </header>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : sortedSchedules.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center space-y-4 border-2 border-dashed border-border rounded-3xl">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
            <List className="w-8 h-8 text-muted-foreground" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-foreground">No schedules yet</h3>
            <p className="text-muted-foreground">Start by creating a plan for today.</p>
          </div>
          <Link href="/planner">
            <Button className="rounded-xl mt-2">Go to Planner</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedSchedules.map((schedule, i) => {
            // Count blocks
            const blocks = schedule.blocks || [];
            const selfCount = blocks.filter(b => b.category === 'self').length;
            const workCount = blocks.filter(b => b.category === 'work').length;
            const othersCount = blocks.filter(b => b.category === 'others').length;
            const totalCount = blocks.length;

            return (
              <motion.div
                key={schedule.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Card className="rounded-2xl border-border shadow-sm hover:shadow-md transition-shadow overflow-hidden group">
                  <div className="flex flex-col md:flex-row md:items-center">
                    <div className="p-6 flex-1 flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                        <CalendarIcon className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg text-foreground">{schedule.name}</h3>
                        <p className="text-sm text-muted-foreground flex items-center gap-2">
                          {format(new Date(schedule.date), "MMMM do, yyyy")}
                          <span>•</span>
                          {totalCount} blocks
                        </p>
                        
                        {totalCount > 0 && (
                          <div className="flex gap-4 mt-3">
                            {selfCount > 0 && (
                              <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: categoryColors.self }} />
                                {selfCount} Self
                              </div>
                            )}
                            {workCount > 0 && (
                              <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: categoryColors.work }} />
                                {workCount} Work
                              </div>
                            )}
                            {othersCount > 0 && (
                              <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: categoryColors.others }} />
                                {othersCount} Social
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex md:flex-col justify-end p-4 md:p-6 md:border-l border-t md:border-t-0 border-border gap-2 bg-muted/20">
                      <Link href={`/planner`}>
                        <Button variant="outline" className="w-full rounded-xl gap-2">
                          View
                          <ArrowRight className="w-4 h-4" />
                        </Button>
                      </Link>
                      <Button 
                        variant="ghost" 
                        className="w-full text-destructive hover:text-destructive hover:bg-destructive/10 rounded-xl"
                        onClick={() => {
                          if(confirm("Are you sure you want to delete this schedule?")) {
                            deleteSchedule.mutate({ id: schedule.id });
                          }
                        }}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
