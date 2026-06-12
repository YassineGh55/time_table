import React from "react";
import { Link } from "wouter";
import { useGetScheduleSummary, getGetScheduleSummaryQueryKey } from "@workspace/api-client-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { ArrowRight, Plus, Sparkles, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";

export default function Home() {
  const { data: summary, isLoading, isError } = useGetScheduleSummary({
    query: { queryKey: getGetScheduleSummaryQueryKey() }
  });

  const chartData = summary ? [
    { name: "Self Care", value: summary.totalSelfMinutes, color: "var(--color-self)" },
    { name: "Work", value: summary.totalWorkMinutes, color: "var(--color-work)" },
    { name: "Others", value: summary.totalOthersMinutes, color: "var(--color-others)" },
  ].filter(d => d.value > 0) : [];

  const totalMinutes = summary ? summary.totalSelfMinutes + summary.totalWorkMinutes + summary.totalOthersMinutes : 0;

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/20 text-secondary-foreground font-semibold text-sm mb-4">
            <Sparkles className="w-4 h-4 text-secondary" />
            <span>Welcome back</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-foreground tracking-tight">
            Ready to build a <span className="text-primary">beautiful day?</span>
          </h1>
          <p className="text-xl text-muted-foreground mt-4 max-w-2xl leading-relaxed">
            Your personal time coach is here to help you balance your energy and focus on what matters most.
          </p>
        </motion.div>
      </header>

      <div className="grid md:grid-cols-2 gap-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1, duration: 0.5 }}
        >
          <Card className="h-full border-0 shadow-xl shadow-primary/5 bg-gradient-to-br from-card to-card/50 overflow-hidden relative">
            <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
              <Sparkles className="w-32 h-32 text-primary" />
            </div>
            <CardHeader>
              <CardTitle className="text-2xl">Quick Start</CardTitle>
              <CardDescription className="text-base">Jump right into planning your next masterpiece.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Link href="/planner" className="block">
                <Button size="lg" className="w-full text-lg h-14 rounded-2xl shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90 text-primary-foreground group transition-all">
                  <Plus className="w-6 h-6 mr-2 group-hover:rotate-90 transition-transform" />
                  Plan Today
                </Button>
              </Link>
              <div className="grid grid-cols-2 gap-4">
                <Link href="/templates" className="block">
                  <Button variant="outline" className="w-full h-14 rounded-2xl border-2 hover:bg-secondary/10 hover:text-secondary hover:border-secondary transition-all">
                    Use Template
                  </Button>
                </Link>
                <Link href="/schedules" className="block">
                  <Button variant="outline" className="w-full h-14 rounded-2xl border-2 hover:bg-accent/10 hover:text-accent hover:border-accent transition-all">
                    Saved Plans
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
        >
          <Card className="h-full border-0 shadow-xl shadow-accent/5">
            <CardHeader>
              <CardTitle className="text-2xl">Your Time Balance</CardTitle>
              <CardDescription className="text-base">A look at how you've been spending your time.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center h-48">
                  <Skeleton className="w-48 h-48 rounded-full" />
                </div>
              ) : isError ? (
                <div className="flex flex-col items-center justify-center h-48 text-muted-foreground gap-2">
                  <AlertCircle className="w-8 h-8 text-destructive" />
                  <p>Failed to load summary</p>
                </div>
              ) : totalMinutes === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                    <PieChart className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground font-medium">No plans yet. Start planning to see your balance!</p>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                          stroke="none"
                        >
                          {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(value: number) => [`${Math.round(value / 60)} hours, ${value % 60} mins`, "Time"]}
                          contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex justify-center gap-6 mt-4">
                    {chartData.map((d) => (
                      <div key={d.name} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: d.color }} />
                        <span className="text-sm font-medium text-muted-foreground">{d.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
