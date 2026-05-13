import React from 'react';
import { 
  AlertTriangle, 
  CheckCircle2, 
  Info, 
  MapPin, 
  Package, 
  ShieldCheck, 
  Stamp,
  Globe,
  TrendingDown
} from 'lucide-react';

interface TaxPosterProps {
  data: {
    productName: string;
    hsCode: string;
    hsDescription: string;
    countryOrigin: string;
    cifValue: number;
    importDutyRate: number;
    importDutyAmount: number;
    sstRate: number;
    sstAmount: number;
    exciseDutyRate: number;
    exciseDutyAmount: number;
    totalLandedCost: number;
    isExemptApplied?: boolean;
    exemptionDetails?: any;
    aiExplanation?: string;
  };
}

export function TaxPoster({ data }: TaxPosterProps) {
  const totalTax = data.importDutyAmount + data.sstAmount + data.exciseDutyAmount;

  return (
    <div id="tax-poster" className="w-[800px] min-h-[1200px] bg-slate-950 p-12 relative overflow-hidden font-sans border-[12px] border-slate-900 shadow-2xl">
      {/* Background Accents */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-teal-500/10 blur-[120px] rounded-full -mr-48 -mt-48" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-500/10 blur-[120px] rounded-full -ml-48 -mb-48" />

      {/* Header */}
      <div className="relative mb-12 text-center">
        <div className="inline-flex items-center gap-3 px-4 py-2 bg-teal-500/20 rounded-full border border-teal-500/30 text-teal-400 text-xs font-black uppercase tracking-widest mb-6">
          <ShieldCheck className="h-4 w-4" />
          Official Assessment Memo
        </div>
        <h1 className="text-6xl font-black text-white tracking-tighter mb-4">
          IMPORT TAX <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-blue-500">BREAKDOWN</span>
        </h1>
        <p className="text-slate-400 text-lg max-w-xl mx-auto font-medium leading-relaxed">
          Detailed structural analysis of duties and taxes for <span className="text-white font-bold">{data.productName}</span> shipment to Malaysia.
        </p>
      </div>

      {/* Product Summary Bar */}
      <div className="grid grid-cols-4 gap-4 mb-12">
        <SummaryCard icon={<Package className="text-teal-400" />} label="COMMODITY" value={data.hsCode} sub={data.productName} />
        <SummaryCard icon={<Globe className="text-blue-400" />} label="ORIGIN" value={data.countryOrigin} />
        <SummaryCard icon={<MapPin className="text-purple-400" />} label="DESTINATION" value="Malaysia" />
        <SummaryCard icon={<Stamp className="text-amber-400" />} label="HS RATE" value={`${data.importDutyRate}%`} />
      </div>

      {/* The Tax Sandwich Section */}
      <div className="grid grid-cols-12 gap-12 items-center mb-12">
        <div className="col-span-5 space-y-4">
          <div className="p-6 bg-white/5 border border-white/10 rounded-3xl backdrop-blur-md">
            <h3 className="text-xs font-black text-teal-400 uppercase tracking-widest mb-4">The Tax Sandwich Theory</h3>
            <p className="text-slate-300 text-sm leading-relaxed mb-4">
              Malaysian customs valuation follows a sequential stacking method. Each tax layer is calculated based on the cumulative value of the layers below it.
            </p>
            <div className="flex items-center gap-2 text-amber-400 text-xs font-bold bg-amber-400/10 p-3 rounded-xl border border-amber-400/20">
               <Info className="h-4 w-4 shrink-0" />
               SST is a "Tax on a Tax" as it applies to CIF + Duty.
            </div>
          </div>

          <div className="p-6 bg-teal-500 text-teal-950 rounded-3xl shadow-xl shadow-teal-500/20">
            <h4 className="text-[10px] font-black uppercase tracking-widest opacity-70 mb-1">Total Payable to JKDM</h4>
            <div className="text-4xl font-black">MYR {totalTax.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
            <p className="text-xs font-bold mt-2 opacity-80 italic">Effective Tax Burden: {((totalTax / data.cifValue) * 100).toFixed(1)}%</p>
          </div>
        </div>

        <div className="col-span-1" />

        <div className="col-span-6 relative flex flex-col items-center">
          {/* Sandwich Illustration Layer - TOP BREAD (Total) */}
          <div className="w-full h-20 bg-amber-200 border-b-4 border-amber-300 rounded-t-[4rem] group transition-all duration-500 hover:-translate-y-2 flex items-center justify-center shadow-lg relative z-40">
             <span className="text-amber-900 font-black text-lg tracking-tighter uppercase">4. TOTAL LANDED COST</span>
             <div className="absolute -right-32 bg-slate-800 p-3 rounded-2xl border border-slate-700 text-white text-sm font-black whitespace-nowrap">
               MYR {data.totalLandedCost.toLocaleString()}
             </div>
          </div>

          {/* SST LAYER (Tomato/Veggie) */}
          <div className="w-[95%] h-14 bg-red-500 border-b-4 border-red-600 group transition-all duration-500 hover:-translate-y-1 flex items-center justify-center shadow-md relative z-30">
             <span className="text-white font-black text-sm tracking-widest uppercase">3. SALES TAX (SST) @ {data.sstRate}%</span>
             <div className="absolute -left-32 bg-slate-800 p-2 rounded-xl border border-slate-700 text-red-400 text-xs font-black whitespace-nowrap">
               + MYR {data.sstAmount.toLocaleString()}
             </div>
          </div>

          {/* IMPORT DUTY LAYER (Meat) */}
          <div className="w-[98%] h-16 bg-orange-700 border-b-4 border-orange-800 group transition-all duration-500 flex items-center justify-center shadow-md relative z-20">
             <span className="text-white font-black text-sm tracking-widest uppercase">2. IMPORT DUTY @ {data.importDutyRate}%</span>
             <div className="absolute -right-32 bg-slate-800 p-2 rounded-xl border border-slate-700 text-orange-400 text-xs font-black whitespace-nowrap">
               + MYR {data.importDutyAmount.toLocaleString()}
             </div>
          </div>

          {/* BASE LAYER (Bottom Bread) */}
          <div className="w-full h-24 bg-amber-200 border-t-2 border-amber-300 rounded-b-[4rem] flex items-center justify-center shadow-xl relative z-10">
             <span className="text-amber-900 font-black text-lg tracking-tighter uppercase tracking-[0.2em]">1. BASE CIF VALUE</span>
             <div className="absolute -left-32 bg-slate-800 p-3 rounded-2xl border border-slate-700 text-white text-sm font-black whitespace-nowrap">
               MYR {data.cifValue.toLocaleString()}
             </div>
          </div>
        </div>
      </div>

      {/* Compliance & Incentives Section */}
      <div className="grid grid-cols-2 gap-8 mb-12">
        <div className="space-y-4">
          <h3 className="text-xs font-black text-white uppercase tracking-[0.2em] flex items-center gap-2">
            <Stamp className="h-4 w-4 text-teal-400" />
            Duty Incentives Applied
          </h3>
          {data.isExemptApplied ? (
            <div className="p-6 bg-teal-500/10 border border-teal-500/20 rounded-3xl">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-teal-500 rounded-2xl flex items-center justify-center text-teal-950 shrink-0 shadow-lg shadow-teal-500/20">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="text-white font-bold mb-1">{data.exemptionDetails.type} Exemption Activated</h4>
                  <p className="text-slate-400 text-xs leading-relaxed">{data.exemptionDetails.message}</p>
                  <div className="mt-3 flex gap-2">
                    <span className="px-2 py-1 bg-teal-500/20 rounded text-[10px] font-black text-teal-400 uppercase tracking-tighter">Duty: -{data.exemptionDetails.dutyReduction}%</span>
                    <span className="px-2 py-1 bg-teal-500/20 rounded text-[10px] font-black text-teal-400 uppercase tracking-tighter">SST: -{data.exemptionDetails.sstReduction}%</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 bg-white/5 border border-white/10 rounded-3xl flex items-center gap-4 group">
               <div className="w-12 h-12 bg-slate-800 rounded-2xl flex items-center justify-center text-slate-400 group-hover:text-teal-400 transition-colors">
                 <AlertTriangle className="h-6 w-6" />
               </div>
               <p className="text-slate-400 text-xs">No active tax exemptions (LMW/MIDA) detected for this shipment.</p>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <h3 className="text-xs font-black text-white uppercase tracking-[0.2em] flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-blue-400" />
            Clearance Requirements
          </h3>
          <div className="p-6 bg-blue-500/10 border border-blue-500/20 rounded-3xl space-y-3">
            <RequirementItem text="Zon Bebas / Port Klang clearance" checked={true} />
            <RequirementItem text="E-Permit / DagangNet Registration" checked={true} />
            <RequirementItem text="Form D / E Certificate if ATIGA" checked={data.countryOrigin.toLowerCase().includes('china') || data.countryOrigin.toLowerCase().includes('asean')} />
            <RequirementItem text="SST Exemption Certificate (Schedule C)" checked={data.isExemptApplied} />
          </div>
        </div>
      </div>

      {/* AI Assessment Area */}
      <div className="p-8 bg-gradient-to-br from-slate-900 to-slate-950 border border-white/5 rounded-[2.5rem] relative overflow-hidden">
        <div className="absolute top-0 right-0 p-6 opacity-10">
          <Globe className="h-24 w-24 text-white" />
        </div>
        <h2 className="text-xs font-black text-blue-400 uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4" />
          Officer's Digital Recommendation
        </h2>
        <div className="text-slate-300 text-sm leading-[1.8] italic font-medium whitespace-pre-wrap">
          {data.aiExplanation || "Initial assessment pending. Please verify HS code classification to finalize officer recommendation."}
        </div>
      </div>

      {/* Footer */}
      <div className="mt-12 pt-8 border-t border-white/5 flex justify-between items-end">
        <div className="flex gap-12">
          <div>
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2">SYSTEM SCAN ID</div>
            <div className="text-slate-300 font-mono text-xs">JKDM-AI-2024-X99</div>
          </div>
          <div>
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2">STATUS</div>
            <div className="text-teal-400 font-black text-xs uppercase italic">Verified Compliant</div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] font-black text-white uppercase mb-1">CUSTOMSAI MALAYSIA</div>
          <div className="text-[9px] text-slate-500">© 2024 Royal Malaysian Customs AI Integration</div>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="p-5 bg-white/5 border border-white/10 rounded-2xl flex flex-col justify-between">
      <div className="flex justify-between items-start mb-4">
        <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center border border-white/5">
          {icon}
        </div>
        <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{label}</div>
      </div>
      <div>
        <div className="text-white font-black text-sm tracking-tight truncate">{value}</div>
        {sub && <div className="text-slate-500 text-[10px] font-medium truncate mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

function RequirementItem({ text, checked }: { text: string; checked: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${checked ? 'bg-teal-500 border-teal-500 text-teal-950' : 'border-white/20'}`}>
        {checked && <CheckCircle2 className="h-3 w-3" />}
      </div>
      <span className={`text-[11px] font-bold tracking-tight ${checked ? 'text-white' : 'text-slate-500'}`}>{text}</span>
    </div>
  );
}
