import React, { useEffect, useState } from 'react';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot,
  Timestamp,
  doc,
  deleteDoc
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../AuthContext';
import { 
  History, 
  Calendar, 
  ChevronRight, 
  Trash2, 
  Download,
  Info,
  Package,
  ArrowRight,
  TrendingUp,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface CalculationRecord {
  id: string;
  productName: string;
  hsCode: string;
  totalLandedCost: number;
  totalTaxAmount: number;
  cifValue: number;
  createdAt: Timestamp;
  isExemptApplied?: boolean;
  exemptionDetails?: any;
  countryOrigin: string;
}

export function CalculationHistory({ onSelect }: { onSelect: (record: CalculationRecord) => void }) {
  const { user } = useAuth();
  const [records, setRecords] = useState<CalculationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'calculations'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as CalculationRecord[];
      setRecords(data);
      setLoading(false);
    }, (error) => {
      console.error("History fetch error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this record?")) return;
    
    try {
      await deleteDoc(doc(db, 'calculations', id));
      toast.success("Record deleted");
    } catch (err) {
      toast.error("Failed to delete record");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="h-10 w-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-400 font-medium">Retrieving Assessment Archives...</p>
      </div>
    );
  }

  if (records.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-6">
        <div className="w-20 h-20 bg-slate-800 rounded-3xl flex items-center justify-center">
          <History className="h-10 w-10 text-slate-500" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-bold text-white">No Archive Data Found</h3>
          <p className="text-slate-400 max-w-xs">Your past tax assessments will appear here once saved.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end pb-4 border-b border-white/10">
        <div>
          <h2 className="text-3xl font-black text-white tracking-tighter">ASSESSMENT <span className="text-teal-400">HISTORY</span></h2>
          <p className="text-slate-400 font-medium">Browse your archived compliance reports and tax records.</p>
        </div>
        <Badge className="bg-teal-500/10 text-teal-400 border-teal-500/20 px-3 py-1 font-bold">
          {records.length} RECORDS
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {records.map((record, index) => (
          <motion.div
            key={record.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <Card 
              onClick={() => onSelect(record)}
              className="group border-white/10 bg-white/5 hover:bg-white/10 transition-all cursor-pointer overflow-hidden relative"
            >
              <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button 
                  size="icon" 
                  variant="ghost" 
                  onClick={(e) => handleDelete(e, record.id)}
                  className="text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded-full"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center border border-white/5 text-teal-400 group-hover:scale-110 transition-transform">
                      <Package className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{record.createdAt ? format(record.createdAt.toDate(), 'dd MMM yyyy') : 'Unknown Date'}</span>
                        {record.isExemptApplied && (
                          <Badge className="bg-teal-500/20 text-teal-400 border-none text-[9px] h-4">EXEMPT</Badge>
                        )}
                      </div>
                      <h3 className="text-white font-bold text-lg leading-none mb-1 group-hover:text-teal-400 transition-colors uppercase">{record.productName}</h3>
                      <p className="text-slate-500 font-mono text-sm font-bold flex items-center gap-2">
                        {record.hsCode} <ArrowRight className="h-3 w-3" /> {record.countryOrigin}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-8 md:text-right">
                    <div className="hidden sm:block">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Total Tax</p>
                      <p className="text-lg font-black text-red-400">MYR {record.totalTaxAmount?.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Landed Cost</p>
                      <p className="text-xl font-black text-white">MYR {record.totalLandedCost?.toLocaleString()}</p>
                    </div>
                    <div className="w-10 h-10 rounded-full flex items-center justify-center bg-white/5 text-slate-500 group-hover:bg-teal-500 group-hover:text-teal-950 transition-all">
                      <ChevronRight className="h-6 w-6" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export function CalculationDetail({ record, onBack }: { record: any; onBack: () => void }) {
  const totalTaxAmount = (record.importDutyAmount || 0) + (record.sstAmount || 0) + (record.exciseDutyAmount || 0);

  return (
    <div className="space-y-8 pb-20">
      <div className="flex items-center gap-4 mb-4">
        <Button variant="ghost" onClick={onBack} className="text-slate-400 hover:text-white rounded-full">
          <ArrowRight className="h-5 w-5 rotate-180" />
        </Button>
        <h2 className="text-2xl font-black text-white tracking-tighter">ASSESSMENT DETAIL</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card className="bg-white/5 border-white/10 rounded-[2rem] overflow-hidden">
             <CardHeader className="p-8 border-b border-white/5 bg-white/2">
                <div className="flex justify-between items-start">
                  <div>
                    <Badge className="bg-teal-500/10 text-teal-400 border-teal-500/20 mb-4 px-3 py-1 font-bold uppercase tracking-widest">
                       Official History Record
                    </Badge>
                    <h3 className="text-4xl font-black text-white tracking-tighter uppercase">{record.productName}</h3>
                    <p className="text-slate-400 font-bold mt-2">HS CODE: <span className="text-teal-400 font-mono tracking-widest">{record.hsCode}</span></p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-black text-slate-500 uppercase tracking-widest mb-1">Assessment Date</p>
                    <p className="text-white font-bold">{record.createdAt ? format(record.createdAt.toDate(), 'MMMM dd, yyyy') : 'Unknown'}</p>
                    <p className="text-slate-400 text-xs mt-1">{record.createdAt ? format(record.createdAt.toDate(), 'HH:mm:ss') : ''}</p>
                  </div>
                </div>
             </CardHeader>
             <CardContent className="p-8 space-y-8">
                {/* Visual Stack Re-implementation (Simplified) */}
                <div className="space-y-4">
                   <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-4">Tax Sandwich Structure</h4>
                   <div className="flex flex-col items-center">
                      <div className="w-full p-4 bg-amber-200/20 border border-amber-200/30 rounded-t-3xl flex justify-between items-center">
                        <span className="text-amber-200 font-black text-xs uppercase">4. TOTAL LANDED COST</span>
                        <span className="text-white font-black">MYR {(record.totalLandedCost || 0).toLocaleString()}</span>
                      </div>
                      <div className="w-[95%] p-4 bg-red-500/20 border border-red-500/30 flex justify-between items-center">
                        <span className="text-red-400 font-black text-xs uppercase">3. SALES TAX (SST)</span>
                        <span className="text-red-400 font-black">+ MYR {(record.sstAmount || 0).toLocaleString()}</span>
                      </div>
                      <div className="w-[98%] p-4 bg-orange-700/20 border border-orange-700/30 flex justify-between items-center">
                        <span className="text-orange-400 font-black text-xs uppercase">2. IMPORT DUTY</span>
                        <span className="text-orange-400 font-black">+ MYR {(record.importDutyAmount || 0).toLocaleString()}</span>
                      </div>
                      <div className="w-full p-4 bg-slate-800 border border-white/5 rounded-b-3xl flex justify-between items-center">
                        <span className="text-slate-400 font-black text-xs uppercase">1. BASE CIF VALUE</span>
                        <span className="text-white font-black">MYR {(record.cifValue || 0).toLocaleString()}</span>
                      </div>
                   </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                   <div className="p-6 bg-white/5 border border-white/10 rounded-2xl">
                     <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Total Duty & Tax</p>
                     <p className="text-2xl font-black text-red-400">MYR {totalTaxAmount.toLocaleString()}</p>
                   </div>
                   <div className="p-6 bg-white/5 border border-white/10 rounded-2xl">
                     <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Effective Rate</p>
                     <p className="text-2xl font-black text-teal-400">{record.cifValue && record.cifValue > 0 
                          ? ((totalTaxAmount / record.cifValue) * 100).toFixed(1) 
                          : "0.0"}%
</p>
                   </div>
                </div>
             </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="bg-slate-900 border-white/10 rounded-3xl overflow-hidden shadow-2xl relative">
             <div className="absolute top-0 right-0 p-6 opacity-10">
               <ShieldCheck className="h-20 w-20 text-teal-400" />
             </div>
             <CardHeader className="p-6">
               <CardTitle className="text-sm font-black text-teal-400 uppercase tracking-widest mb-4">Compliance Status</CardTitle>
               <div className="flex items-center gap-3">
                 <div className="w-10 h-10 rounded-xl bg-teal-500/20 flex items-center justify-center text-teal-400">
                    <ShieldCheck className="h-6 w-6" />
                 </div>
                 <div>
                   <p className="text-white font-bold leading-none">ARCHIVED REPORT</p>
                   <p className="text-slate-500 text-[10px] font-bold mt-1">JKDM AI SYSTEM VERIFIED</p>
                 </div>
               </div>
             </CardHeader>
             <CardContent className="p-6 pt-0 space-y-4">
                <div className="space-y-2">
                   <div className="flex justify-between text-xs font-bold">
                     <span className="text-slate-400">Origin Country</span>
                     <span className="text-white">{record.countryOrigin}</span>
                   </div>
                   <div className="flex justify-between text-xs font-bold">
                     <span className="text-slate-400">HS Classification</span>
                     <span className="text-white">{record.hsCode}</span>
                   </div>
                   <div className="flex justify-between text-xs font-bold">
                     <span className="text-slate-400">Exemption Active</span>
                     <Badge className={record.isExemptApplied ? "bg-teal-500/20 text-teal-400 border-none" : "bg-slate-800 text-slate-500 border-none"}>
                       {record.isExemptApplied ? "YES" : "NO"}
                     </Badge>
                   </div>
                </div>

                {record.isExemptApplied && (
                  <div className="p-4 bg-teal-500/10 border border-teal-500/20 rounded-2xl">
                    <h5 className="text-[10px] font-black text-teal-400 uppercase tracking-widest mb-1">{record.exemptionDetails?.type || 'Incentive'}</h5>
                    <p className="text-xs text-slate-300 italic">"{(record.exemptionDetails as any).message}"</p>
                  </div>
                )}
                
                <Button className="w-full bg-teal-500 hover:bg-teal-400 text-teal-950 font-black rounded-xl h-12 shadow-xl shadow-teal-500/20">
                  <Download className="mr-2 h-4 w-4" /> DOWNLOAD ARCHIVE PDF
                </Button>
             </CardContent>
          </Card>

          <div className="p-6 bg-gradient-to-br from-blue-600/20 to-teal-400/20 border border-white/10 rounded-3xl backdrop-blur-md">
             <div className="flex items-center gap-3 mb-4">
               <Info className="h-5 w-5 text-teal-300" />
               <p className="text-xs font-bold text-white uppercase tracking-widest">Audit Notice</p>
             </div>
             <p className="text-[10px] text-slate-300 leading-relaxed italic">
               This is an AI-generated historical record. Customs rates are subject to change by the Royal Malaysian Customs Department (JKDM). Always verify with current gazette notifications for active shipments.
             </p>
          </div>
        </div>
      </div>
    </div>
  );
}
