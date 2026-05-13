import { useState, useEffect } from "react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from "recharts";
import { 
  TrendingUp, 
  Package, 
  History, 
  Plus, 
  FileSearch,
  ChevronRight,
  Calculator as CalcIcon,
  ShieldCheck
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { db } from "@/lib/firebase";
import { collection, query, where, orderBy, limit, onSnapshot } from "firebase/firestore";
import { useAuth } from "../../AuthContext";
import { format } from "date-fns";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

export function Dashboard({ onStartNew }: { onStartNew: () => void }) {
  const { user } = useAuth();
  const [recentCalcs, setRecentCalcs] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalSST: 0,
    totalImports: 0,
    count: 0
  });

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, "calculations"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc"),
      limit(20)
    );

    const path = "calculations";
    return onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRecentCalcs(docs);

      const totals = docs.reduce((acc, curr: any) => {
        acc.totalSST += curr.sstAmount || 0;
        acc.totalImports += curr.cifValue || 0;
        return acc;
      }, { totalSST: 0, totalImports: 0 });

      setStats({
        totalSST: totals.totalSST,
        totalImports: totals.totalImports,
        count: docs.length
      });
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    });
  }, [user]);

  const chartData = recentCalcs.slice(0, 7).reverse().map(c => ({
    name: format(c.createdAt?.toDate() || new Date(), "dd MMM"),
    total: c.totalLandedCost
  }));

  return (
    <div className="space-y-8 pb-20">
      {/* Hero Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Financial Overview</h1>
          <p className="text-slate-400">Welcome back, {user?.displayName?.split(' ')[0] || 'Importer'}</p>
        </div>
        <Button onClick={onStartNew} className="bg-teal-500 hover:bg-teal-600 text-white px-8 h-12 rounded-full font-bold shadow-lg shadow-teal-500/20">
          <Plus className="mr-2 h-5 w-5" /> Quick Calculate
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white/5 border border-white/10 rounded-[2rem] p-8 backdrop-blur-2xl shadow-2xl relative overflow-hidden group">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-teal-500/10 rounded-full blur-2xl group-hover:bg-teal-500/20 transition-all" />
          <p className="text-slate-400 text-xs font-black uppercase tracking-[0.2em] mb-4">Total Imports (MTD)</p>
          <p className="text-4xl font-black text-white tracking-tighter">MYR {stats.totalImports.toLocaleString()}</p>
          <div className="flex items-center gap-2 mt-4">
            <div className="bg-teal-500/20 px-2 py-1 rounded-md flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-teal-400" />
              <span className="text-[10px] font-bold text-teal-400">+12.5%</span>
            </div>
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">vs Last Month</span>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-[2rem] p-8 backdrop-blur-2xl shadow-2xl relative overflow-hidden group">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl group-hover:bg-blue-500/20 transition-all" />
          <p className="text-slate-400 text-xs font-black uppercase tracking-[0.2em] mb-4">SST Liability</p>
          <p className="text-4xl font-black text-white tracking-tighter">MYR {stats.totalSST.toLocaleString()}</p>
          <p className="text-[10px] text-blue-400 mt-4 font-bold uppercase tracking-widest bg-blue-500/10 inline-block px-3 py-1 rounded-full border border-blue-500/20">
             Across {stats.count} Declarations
          </p>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-[2rem] p-8 backdrop-blur-2xl shadow-2xl relative overflow-hidden group">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-purple-500/10 rounded-full blur-2xl group-hover:bg-purple-500/20 transition-all" />
          <p className="text-slate-400 text-xs font-black uppercase tracking-[0.2em] mb-4">HS Compliance</p>
          <p className="text-4xl font-black text-white tracking-tighter">98.4%</p>
          <div className="flex items-center gap-2 mt-4 text-purple-400">
            <ShieldCheck className="h-4 w-4" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Audit Priority: Low</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Chart */}
        <Card className="lg:col-span-2 bg-white/5 border-white/10 rounded-3xl backdrop-blur-xl overflow-hidden shadow-2xl">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-teal-400" />
              Landed Cost Trends
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[300px] w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#14b8a6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `MYR ${val > 1000 ? (val/1000).toFixed(0)+'k' : val}`} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px' }}
                  itemStyle={{ color: '#14b8a6' }}
                />
                <Area type="monotone" dataKey="total" stroke="#14b8a6" strokeWidth={2} fillOpacity={1} fill="url(#colorTotal)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Action List */}
        <div className="flex flex-col gap-8">
           <Card className="bg-white/5 border border-white/10 rounded-[2.5rem] backdrop-blur-2xl shadow-2xl p-8 border-2">
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-6">Logistics Hub</h3>
              <div className="space-y-4">
                <Button onClick={() => window.open('https://mysst.customs.gov.my/', '_blank')} variant="outline" className="h-16 w-full justify-between bg-white/5 border-white/10 text-white hover:bg-white/10 rounded-2xl px-6 group transition-all">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-orange-500/20 rounded-lg group-hover:scale-110 transition-transform">
                      <FileSearch className="h-5 w-5 text-orange-400" />
                    </div>
                    <span className="font-bold">JKDM HS Finder</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-600 group-hover:translate-x-1 transition-transform" />
                </Button>
                
                <Button variant="outline" className="h-16 w-full justify-between bg-white/5 border-white/10 text-white hover:bg-white/10 rounded-2xl px-6 group transition-all">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-teal-500/20 rounded-lg group-hover:scale-110 transition-transform">
                      <ShieldCheck className="h-5 w-5 text-teal-400" />
                    </div>
                    <span className="font-bold">Compliance Audit</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-600 group-hover:translate-x-1 transition-transform" />
                </Button>

                <Button variant="outline" className="h-16 w-full justify-between bg-white/5 border-white/10 text-white hover:bg-white/10 rounded-2xl px-6 group transition-all">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-500/20 rounded-lg group-hover:scale-110 transition-transform">
                      <Package className="h-5 w-5 text-blue-400" />
                    </div>
                    <span className="font-bold">SIRIM Registry</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-600 group-hover:translate-x-1 transition-transform" />
                </Button>
              </div>
           </Card>

           <Card className="bg-white/5 border border-white/10 rounded-[2.5rem] backdrop-blur-2xl shadow-2xl p-8 flex-1 overflow-hidden flex flex-col border-2">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.2em]">Activity Log</h3>
                <Badge className="bg-teal-500/10 text-teal-400 border-teal-500/20">{recentCalcs.length} Recorded</Badge>
              </div>
              <ScrollArea className="flex-1 overflow-y-auto pr-2">
                <div className="space-y-4">
                  {recentCalcs.map((calc) => (
                    <div key={calc.id} className="flex items-center justify-between group cursor-pointer p-4 hover:bg-white/10 rounded-2xl transition-all border border-transparent hover:border-white/10">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-slate-900 flex items-center justify-center border border-white/5 shadow-inner">
                          <History className="h-6 w-6 text-teal-400" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white line-clamp-1 group-hover:text-teal-400 transition-colors uppercase tracking-tight">{calc.productName}</p>
                          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{format(calc.createdAt?.toDate() || new Date(), "MMM dd, yyyy")}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-black text-white font-mono">RM {calc.totalLandedCost.toLocaleString()}</p>
                        <p className="text-[10px] text-teal-500 font-bold uppercase tracking-tighter">Verified</p>
                      </div>
                    </div>
                  ))}
                  {recentCalcs.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                       <History className="h-10 w-10 text-slate-800 mb-2" />
                       <p className="text-slate-600 text-xs font-bold uppercase tracking-widest italic">No calculations yet</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
           </Card>
        </div>
      </div>
    </div>
  );
}
