import React, { useState } from "react";
import { format, startOfToday } from "date-fns";
import { 
  useListTemplates, 
  useApplyTemplate,
  getListTemplatesQueryKey,
  getListSchedulesQueryKey,
  getGetScheduleSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { LayoutTemplate, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";

const categoryColors = {
  self: "var(--color-self)",
  work: "var(--color-work)",
  others: "var(--color-others)",
};

const lifestyleColors = {
  balanced: "bg-emerald-500/10 text-emerald-600 border-emerald-200",
  "deep-work": "bg-blue-500/10 text-blue-600 border-blue-200",
  social: "bg-amber-500/10 text-amber-600 border-amber-200",
  "self-care": "bg-rose-500/10 text-rose-600 border-rose-200",
  student: "bg-indigo-500/10 text-indigo-600 border-indigo-200",
};

export default function Templates() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const today = format(startOfToday(), "yyyy-MM-dd");

  const { data: templates, isLoading } = useListTemplates({
    query: { queryKey: getListTemplatesQueryKey() }
  });

  const applyTemplate = useApplyTemplate({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListSchedulesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetScheduleSummaryQueryKey() });
        toast({ title: "Template applied!" });
        setLocation("/planner");
      }
    }
  });

  const [applyingId, setApplyingId] = useState<number | null>(null);

  const handleApply = (id: number, name: string) => {
    setApplyingId(id);
    applyTemplate.mutate({
      id,
      data: {
        name: `${name} (${format(new Date(), "MMM d")})`,
        date: today
      }
    }, {
      onSettled: () => setApplyingId(null)
    });
  };

  const calculateBreakdown = (blocks: any[]) => {
    let self = 0, work = 0, others = 0;
    
    blocks.forEach(b => {
      // Simplified: assume 1 hour per block if we just want a visual breakdown
      // Actually we have startTime/endTime but it's string. Let's just give equal weight for the pie chart 
      // or parse it. For simplicity in the card, we can count the blocks per category.
      if (b.category === 'self') self += 1;
      else if (b.category === 'work') work += 1;
      else if (b.category === 'others') others += 1;
    });

    return [
      { name: "Self Care", value: self, color: categoryColors.self },
      { name: "Work", value: work, color: categoryColors.work },
      { name: "Others", value: others, color: categoryColors.others },
    ].filter(d => d.value > 0);
  };

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl md:text-4xl font-black text-foreground">
          Suggested <span className="text-accent">Plans</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-xl">
          Not sure how to structure your day? Pick a pre-built template designed for different lifestyles and goals.
        </p>
      </header>

      {isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <Card key={i} className="rounded-3xl border-0 shadow-sm">
              <CardHeader>
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-4 w-1/3 mt-2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-32 w-full rounded-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates?.map((template, index) => {
            const chartData = calculateBreakdown(template.blocks);
            const isApplying = applyingId === template.id;

            return (
              <motion.div
                key={template.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="h-full flex flex-col rounded-3xl border-border shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                  <CardHeader>
                    <div className="flex justify-between items-start mb-2">
                      <div className="w-10 h-10 rounded-2xl bg-muted flex items-center justify-center">
                        <LayoutTemplate className="w-5 h-5 text-muted-foreground" />
                      </div>
                      <Badge variant="outline" className={`capitalize rounded-full ${lifestyleColors[template.lifestyle] || ""}`}>
                        {template.lifestyle.replace("-", " ")}
                      </Badge>
                    </div>
                    <CardTitle className="text-xl">{template.name}</CardTitle>
                    <CardDescription>{template.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <div className="h-32 w-full relative">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={chartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={40}
                            outerRadius={55}
                            paddingAngle={5}
                            dataKey="value"
                            stroke="none"
                          >
                            {chartData.map((entry, i) => (
                              <Cell key={`cell-${i}`} fill={entry.color} />
                            ))}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <span className="text-sm font-bold text-muted-foreground">{template.blocks.length}</span>
                      </div>
                    </div>
                    <div className="flex justify-center gap-3 mt-2 flex-wrap">
                      {chartData.map(d => (
                        <div key={d.name} className="flex items-center gap-1.5">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
                          <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">{d.name}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button 
                      className="w-full rounded-xl h-12 font-semibold"
                      variant="secondary"
                      disabled={applyTemplate.isPending}
                      onClick={() => handleApply(template.id, template.name)}
                    >
                      {isApplying ? (
                        "Applying..."
                      ) : (
                        <>
                          Apply for Today <ArrowRight className="w-4 h-4 ml-2" />
                        </>
                      )}
                    </Button>
                  </CardFooter>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
