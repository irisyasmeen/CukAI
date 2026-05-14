import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Calculator as CalcIcon, 
  Search, 
  ArrowRight, 
  ArrowLeft, 
  CheckCircle2, 
  AlertTriangle,
  FileText,
  Camera,
  Globe,
  Download,
  ShieldCheck,
  FileBadge
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CustomsAIService, HSCodeSuggestion } from "@/services/CustomsAI";
import { db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { useAuth } from "../../AuthContext";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";
import { toast } from "sonner";
import confetti from "canvas-confetti";
import { jsPDF } from "jspdf";
import "jspdf-autotable";
import { toPng } from 'html-to-image';
import { TaxPoster } from "./TaxPoster";

export function CalculatorWizard({ initialData, onClearInitialData }: { initialData?: any; onClearInitialData?: () => void }) {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [isExportingPoster, setIsExportingPoster] = useState(false);
  const [showPosterModal, setShowPosterModal] = useState(false);
  const [formData, setFormData] = useState({
    productName: "",
    hsCode: "",
    hsDescription: "",
    hsRequirements: [] as string[],
    hsTradeAgreements: [] as string[],
    cifValue: 0,
    countryOrigin: "China",
    importDutyRate: 0,
    sstRate: 10,
    exciseDutyRate: 0,
    exemptionNumber: "",
    isExemptApplied: false,
    exemptionDetails: null as any
  });

  useEffect(() => {
    if (initialData) {
      setFormData(prev => ({
        ...prev,
        productName: initialData.productName || prev.productName,
        cifValue: initialData.totalValue || prev.cifValue,
        countryOrigin: initialData.originCountry || prev.countryOrigin,
      }));
      if (onClearInitialData) onClearInitialData();
      toast.info("Data imported from scan");
    }
  }, [initialData, onClearInitialData]);

  const [hsSuggestions, setHsSuggestions] = useState<HSCodeSuggestion[]>([]);
  const [results, setResults] = useState<any>(null);
  const [aiExplanation, setAiExplanation] = useState<string>("");
  const [isExplaining, setIsExplaining] = useState(false);
  const [complianceAlerts, setComplianceAlerts] = useState<any[]>([]);
  const [isCheckingCompliance, setIsCheckingCompliance] = useState(false);
  const [isVerifyingExemption, setIsVerifyingExemption] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const nextStep = () => setStep(step + 1);
  const prevStep = () => setStep(step - 1);

  const handleHSLookup = async () => {
    if (!formData.productName) return;
    setLoading(true);
    try {
      const suggestions = await CustomsAIService.suggestHSCode(formData.productName);
      setHsSuggestions(suggestions);
      if (suggestions.length > 0) {
        setFormData(prev => ({
          ...prev,
          hsCode: suggestions[0].code,
          hsDescription: suggestions[0].description,
          hsRequirements: suggestions[0].requirements || [],
          hsTradeAgreements: (suggestions[0] as any).tradeAgreements || [],
          importDutyRate: suggestions[0].dutyRate,
          sstRate: suggestions[0].sstRate
        }));
      }
    } catch (error) {
      toast.error("Failed to suggest HS codes");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyExemption = async () => {
    if (!formData.exemptionNumber || !formData.hsCode) return;
    setIsVerifyingExemption(true);
    try {
      const result = await CustomsAIService.validateExemption(formData.exemptionNumber, formData.hsCode);
      if (result.isValid) {
        // Find the base rates from suggestions if possible, or use current if it's the first time
        const suggestion = hsSuggestions.find(s => s.code === formData.hsCode);
        const baseDuty = suggestion ? suggestion.dutyRate : formData.importDutyRate;
        const baseSST = suggestion ? suggestion.sstRate : formData.sstRate;

        setFormData(prev => ({
          ...prev,
          isExemptApplied: true,
          exemptionDetails: result,
          // Apply reductions to the BASE rates, not current (to avoid double reduction)
          importDutyRate: Math.max(0, baseDuty - (baseDuty * (result.dutyReduction / 100))),
          sstRate: Math.max(0, baseSST - (baseSST * (result.sstReduction / 100)))
        }));
        toast.success(`Exemption Applied: ${result.type}`);
      } else {
        toast.error(result.message || "Invalid exemption number");
      }
    } catch (err) {
      toast.error("Exemption verification failed");
    } finally {
      setIsVerifyingExemption(false);
    }
  };

  const handleRemoveExemption = () => {
    const suggestion = hsSuggestions.find(s => s.code === formData.hsCode);
    setFormData(prev => ({
      ...prev,
      isExemptApplied: false,
      exemptionDetails: null,
      importDutyRate: suggestion ? suggestion.dutyRate : prev.importDutyRate,
      sstRate: suggestion ? suggestion.sstRate : prev.sstRate,
      exemptionNumber: ""
    }));
    toast.info("Exemption removed");
  };

  const generatePDF = () => {
    const doc = new jsPDF() as any;
    
    // Header
    doc.setFillColor(20, 184, 166); // Teal
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.text("MALAYSIAN CUSTOMS COMPLIANCE REPORT", 10, 25);
    doc.setFontSize(10);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 10, 35);

    // Summary
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(16);
    doc.text("1. Assessment Summary", 10, 55);
    
    const summaryData = [
      ["Product Name", results.productName],
      ["HS Code", results.hsCode],
      ["HS Description", results.hsDescription],
      ["Origin", results.countryOrigin],
      ["CIF Base Value", `MYR ${results.cifValue.toLocaleString()}`],
      ["Total Landed Cost", `MYR ${results.totalLandedCost.toLocaleString()}`]
    ];

    doc.autoTable({
      startY: 60,
      head: [["Field", "Value"]],
      body: summaryData,
      theme: 'grid',
      headStyles: { fillColor: [45, 55, 72] }
    });

    // Tax Details
    doc.setFontSize(16);
    doc.text("2. Taxation Breakdown", 10, doc.lastAutoTable.finalY + 15);
    
    const taxData = [
      ["Import Duty", `${results.importDutyRate}%`, `MYR ${results.importDutyAmount.toLocaleString()}`],
      ["Excise Duty", `${results.exciseDutyRate}%`, `MYR ${results.exciseDutyAmount.toLocaleString()}`],
      ["SST", `${results.sstRate}%`, `MYR ${results.sstAmount.toLocaleString()}`]
    ];

    if (results.isExemptApplied) {
      taxData.push(["Exemption Applied", results.exemptionDetails.type, results.exemptionDetails.message]);
    }

    doc.autoTable({
      startY: doc.lastAutoTable.finalY + 20,
      head: [["Tax Item", "Rate", "Amount"]],
      body: taxData,
      theme: 'striped',
      headStyles: { fillColor: [45, 55, 72] }
    });

    // Compliance Alerts
    if (complianceAlerts.length > 0) {
      doc.setFontSize(16);
      doc.text("3. Compliance Alerts & Risks", 10, doc.lastAutoTable.finalY + 15);
      
      const alertData = complianceAlerts.map(a => [
        a.type.toUpperCase(),
        a.message,
        a.prevention
      ]);

      doc.autoTable({
        startY: doc.lastAutoTable.finalY + 20,
        head: [["Level", "Issue", "Recommended Action"]],
        body: alertData,
        theme: 'grid',
        headStyles: { fillColor: [180, 0, 0] }
      });
    }

    // AI Assessment
    const splitExplanation = doc.splitTextToSize(aiExplanation, 180);
    doc.setFontSize(16);
    doc.text("4. AI Executive Assessment", 10, doc.lastAutoTable.finalY + 15);
    doc.setFontSize(10);
    doc.text(splitExplanation, 10, doc.lastAutoTable.finalY + 25);

    doc.save(`Customs_Report_${results.hsCode}.pdf`);
    toast.success("PDF Report Generated");
  };

  const exportPoster = async () => {
    const el = document.getElementById('tax-poster-capture');
    if (!el) return;
    
    setIsExportingPoster(true);
    try {
      // Ensure fonts and images are loaded
      const dataUrl = await toPng(el, { 
        quality: 0.95,
        cacheBust: true,
        pixelRatio: 2
      });
      
      const link = document.createElement('a');
      link.download = `Customs_Poster_${results.hsCode}.png`;
      link.href = dataUrl;
      link.click();
      toast.success("Assessment Poster Exported!");
    } catch (err) {
      console.error("Poster export error:", err);
      toast.error("Failed to generate poster");
    } finally {
      setIsExportingPoster(false);
    }
  };

  const calculate = async () => {
    const importDutyAmount = (formData.cifValue * formData.importDutyRate) / 100;
    const exciseDutyAmount = (formData.cifValue * formData.exciseDutyRate) / 100;
    const sstBase = formData.cifValue + importDutyAmount + exciseDutyAmount;
    const sstAmount = (sstBase * formData.sstRate) / 100;
    const totalTaxAmount = importDutyAmount + exciseDutyAmount + sstAmount;
    const totalLandedCost = formData.cifValue + totalTaxAmount;

    const data = {
      ...formData,
      importDutyAmount,
      exciseDutyAmount,
      sstAmount,
      totalTaxAmount,
      totalLandedCost,
      userId: user?.uid,
      saveType: 'auto',
      createdAt: serverTimestamp(),
    };

    setResults(data);
    setStep(4);

    // Fetch AI Explanation & Compliance Alerts
    setIsExplaining(true);
    setIsCheckingCompliance(true);
    
    Promise.all([
      CustomsAIService.explainCalculation(data),
      CustomsAIService.checkCompliance(data)
    ]).then(([explanation, alerts]) => {
      setAiExplanation(explanation);
      setComplianceAlerts(alerts);
    }).catch(err => {
      console.error("AI services error:", err);
    }).finally(() => {
      setIsExplaining(false);
      setIsCheckingCompliance(false);
    });

    if (user) {
      const path = "calculations";
      try {
        await addDoc(collection(db, path), data);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, path);
      }
    }
    
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });
    setIsSaved(false); // Reset saved status for new calculation
  };

  const handleManualSave = async () => {
    if (!user || !results || isSaved) return;
    setIsSaving(true);
    const path = "calculations";
    try {
      await addDoc(collection(db, path), {
        ...results,
        saveType: 'manual',
        createdAt: serverTimestamp()
      });
      setIsSaved(true);
      toast.success("Calculation saved to history");
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    } finally {
      setIsSaving(false);
    }
  };

  const currentProgress = (step / 4) * 100;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white/5 border border-white/10 rounded-3xl backdrop-blur-xl p-6 shadow-2xl mb-8">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-teal-500/20 flex items-center justify-center">
                <CalcIcon className="h-5 w-5 text-teal-400" />
             </div>
             <div>
                <h2 className="text-xl font-bold text-white leading-none tracking-tight">Calculator Wizard</h2>
                <p className="text-xs text-slate-400 mt-1">AI-Powered Duty & SST Assessment</p>
             </div>
          </div>
          <div className="text-right">
            <span className="text-xs font-bold text-teal-400 block uppercase tracking-wider">Step {step} of 4</span>
            <span className="text-sm font-mono text-slate-300">{Math.round(currentProgress)}% Complete</span>
          </div>
        </div>
        <Progress value={currentProgress} className="h-1.5 bg-white/5" />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.3 }}
        >
          {step === 1 && (
            <Card className="bg-white/5 border-white/10 rounded-[2rem] backdrop-blur-2xl shadow-2xl overflow-hidden border">
              <CardHeader className="bg-white/5 border-b border-white/5 pb-8">
                <CardTitle className="text-2xl font-bold text-white">Product Information</CardTitle>
                <CardDescription className="text-slate-400 font-medium">Describe the goods you are importing to determine HS codes and tax rates.</CardDescription>
              </CardHeader>
              <CardContent className="p-8 space-y-8">
                <div className="space-y-3">
                  <Label htmlFor="product" className="text-xs font-bold text-slate-400 uppercase tracking-widest">Product Search / HS Code lookup</Label>
                  <div className="flex gap-3">
                    <div className="relative flex-1">
                      <Input
                        id="product"
                        placeholder="Search by keywords or partial HS Code..."
                        value={formData.productName}
                        onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
                        onKeyDown={(e) => e.key === "Enter" && handleHSLookup()}
                        className="h-14 bg-white/5 border-white/10 rounded-2xl text-white focus:ring-teal-400/50 text-lg px-12 transition-all w-full"
                      />
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
                    </div>
                    <Button 
                      onClick={handleHSLookup} 
                      disabled={loading || !formData.productName} 
                      className="h-14 px-6 bg-teal-500 hover:bg-teal-400 text-white rounded-2xl flex-shrink-0 shadow-lg shadow-teal-500/20 font-bold"
                    >
                      {loading ? "SEARCHING..." : "SEARCH"}
                    </Button>
                  </div>
                  <p className="text-[10px] text-teal-400 font-medium">Pro-tip: You can enter "electronics", "plastic bags", or "8414.80.9000".</p>
                </div>

                {hsSuggestions.length > 0 && (
                  <div className="space-y-4 pt-4 border-t border-white/5">
                    <div className="flex justify-between items-center">
                      <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">Verified Classifications</Label>
                      <span className="text-[10px] text-slate-500 font-medium">Select the best match for your goods</span>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      {hsSuggestions.map((s) => (
                        <div
                          key={s.code}
                          onClick={() => setFormData({ 
                            ...formData, 
                            hsCode: s.code, 
                            hsDescription: s.description,
                            hsRequirements: s.requirements || [],
                            hsTradeAgreements: (s as any).tradeAgreements || [],
                            importDutyRate: s.dutyRate, 
                            sstRate: s.sstRate 
                          })}
                          className={`p-6 rounded-[1.5rem] border transition-all cursor-pointer group ${
                            formData.hsCode === s.code 
                              ? "bg-teal-500/10 border-teal-500 shadow-[0_0_30px_rgba(20,184,166,0.1)]" 
                              : "bg-white/5 border-white/10 hover:border-white/30 hover:bg-white/10"
                          }`}
                        >
                          <div className="flex justify-between items-start gap-4 mb-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-1">
                                <p className="font-mono text-teal-400 font-black text-xl tracking-tighter">{s.code}</p>
                                {formData.hsCode === s.code && <CheckCircle2 className="h-4 w-4 text-teal-400" />}
                              </div>
                              <p className="text-sm text-white font-bold leading-snug">{s.description}</p>
                            </div>
                            <div className="text-right">
                              <Badge variant="outline" className="bg-teal-500/10 text-teal-400 border-teal-500/20 px-3 py-1 font-black text-[10px]">
                                {s.dutyRate}% DUTY
                              </Badge>
                              <p className="text-[10px] text-slate-500 font-bold mt-1 uppercase mt-1">{s.sstRate}% SST</p>
                            </div>
                          </div>

                          <div className="space-y-3">
                            <p className="text-xs text-slate-400 leading-relaxed bg-black/20 p-3 rounded-xl border border-white/5 italic">
                              <span className="text-teal-500 font-black not-italic mr-2">Officer Rationale:</span>
                              {s.reason}
                            </p>

                            <div className="flex flex-wrap gap-2">
                              {s.requirements && s.requirements.map((req, ridx) => (
                                <Badge key={ridx} variant="secondary" className="bg-red-500/10 text-red-400 hover:bg-red-500/10 border border-red-500/20 text-[9px] uppercase font-black px-2 py-0.5">
                                  <AlertTriangle className="h-3 w-3 mr-1" /> {req}
                                </Badge>
                              ))}
                              {(s as any).tradeAgreements && (s as any).tradeAgreements.map((ta: string, tidx: number) => (
                                <Badge key={tidx} variant="secondary" className="bg-blue-500/10 text-blue-400 hover:bg-blue-500/10 border border-blue-500/20 text-[9px] uppercase font-black px-2 py-0.5">
                                  <Globe className="h-3 w-3 mr-1" /> {ta}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-end pt-8">
                  <Button onClick={nextStep} disabled={!formData.hsCode} className="h-14 px-10 bg-gradient-to-r from-blue-600 to-teal-500 text-white rounded-2xl font-bold shadow-xl shadow-blue-500/20 hover:scale-[1.02] transition-transform">
                    NEXT STEP <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {step === 2 && (
            <Card className="bg-white/5 border-white/10 rounded-[2rem] backdrop-blur-2xl shadow-2xl overflow-hidden border">
              <CardHeader className="bg-white/5 border-b border-white/5 pb-8">
                <CardTitle className="text-2xl font-bold text-white">Value & Origin</CardTitle>
                <CardDescription className="text-slate-400 font-medium">Calculation accuracy depends on accurate CIF (Cost, Insurance, Freight) valuation.</CardDescription>
              </CardHeader>
              <CardContent className="p-8 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <Label htmlFor="cif" className="text-xs font-bold text-slate-400 uppercase tracking-widest">CIF Value (MYR)</Label>
                    <div className="relative">
                      <Input
                        id="cif"
                        type="number"
                        value={formData.cifValue}
                        onChange={(e) => setFormData({ ...formData, cifValue: Number(e.target.value) })}
                        className="h-14 bg-white/5 border-white/10 rounded-2xl text-white focus:ring-teal-400/50 text-xl font-mono px-6 transition-all"
                      />
                      <span className="absolute right-6 top-4 text-slate-500 font-bold">MYR</span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <Label htmlFor="origin" className="text-xs font-bold text-slate-400 uppercase tracking-widest">Country of Origin</Label>
                    <Select value={formData.countryOrigin} onValueChange={(val) => setFormData({...formData, countryOrigin: val})}>
                      <SelectTrigger className="h-14 bg-white/5 border-white/10 rounded-2xl text-white focus:ring-teal-400/50 px-6">
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-900 border-white/10 text-white rounded-xl">
                        <SelectItem value="China">China (ACFTA)</SelectItem>
                        <SelectItem value="USA">USA</SelectItem>
                        <SelectItem value="Japan">Japan (MJEPA)</SelectItem>
                        <SelectItem value="Germany">Germany (EU)</SelectItem>
                        <SelectItem value="ASEAN">ASEAN Countries</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex justify-between pt-8">
                  <Button variant="ghost" onClick={prevStep} className="h-14 px-8 text-slate-400 hover:text-white hover:bg-white/5 rounded-2xl transition-all">
                    <ArrowLeft className="mr-2 h-5 w-5" /> REVISE
                  </Button>
                  <Button onClick={nextStep} disabled={formData.cifValue <= 0} className="h-14 px-10 bg-gradient-to-r from-blue-600 to-teal-500 text-white rounded-2xl font-bold shadow-xl shadow-blue-500/20 hover:scale-[1.02] transition-transform">
                    CONTINUE <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {step === 3 && (
            <Card className="bg-white/5 border-white/10 rounded-[2rem] backdrop-blur-2xl shadow-2xl overflow-hidden border">
              <CardHeader className="bg-white/5 border-b border-white/5 pb-8">
                <CardTitle className="text-2xl font-bold text-white">Review Tax Rates</CardTitle>
                <CardDescription className="text-slate-400 font-medium">Verify suggested duty rates. You can override them if you have a specific exemption or AP.</CardDescription>
              </CardHeader>
              <CardContent className="p-8 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="space-y-3">
                    <Label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Import Duty (%)</Label>
                    <div className="relative">
                      <Input
                        type="number"
                        value={formData.importDutyRate}
                        onChange={(e) => setFormData({ ...formData, importDutyRate: Number(e.target.value) })}
                        className={`h-14 bg-white/5 rounded-2xl text-white focus:ring-teal-400/50 text-xl font-mono px-6 transition-all ${
                          formData.isExemptApplied ? "border-teal-500/40 text-teal-400" : "border-white/10"
                        }`}
                      />
                      {formData.isExemptApplied && <ShieldCheck className="absolute right-12 top-1/2 -translate-y-1/2 h-4 w-4 text-teal-400 animate-pulse" />}
                      <span className={`absolute right-4 top-1/2 -translate-y-1/2 font-bold ${formData.isExemptApplied ? "text-teal-500" : "text-slate-500"}`}>%</span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <Label className="text-xs font-bold text-slate-400 uppercase tracking-widest">SST (%)</Label>
                    {formData.isExemptApplied ? (
                      <div className="relative">
                        <Input
                          type="number"
                          value={formData.sstRate}
                          onChange={(e) => setFormData({ ...formData, sstRate: Number(e.target.value) })}
                          className="h-14 bg-white/5 border-teal-500/40 rounded-2xl text-teal-400 focus:ring-teal-400/50 text-xl font-mono px-6 transition-all"
                        />
                         <ShieldCheck className="absolute right-12 top-1/2 -translate-y-1/2 h-4 w-4 text-teal-400 animate-pulse" />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-teal-500 font-bold">%</span>
                      </div>
                    ) : (
                      <Select value={String(formData.sstRate)} onValueChange={(val) => setFormData({...formData, sstRate: Number(val)})}>
                        <SelectTrigger className="h-14 bg-white/5 border-white/10 rounded-2xl text-white focus:ring-teal-400/50 px-6 font-bold">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-900 border-white/10 text-white rounded-xl">
                          <SelectItem value="0" className="font-bold">0% EXEMPT</SelectItem>
                          <SelectItem value="5" className="font-bold">5% SST</SelectItem>
                          <SelectItem value="10" className="font-bold">10% SST</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                   <div className="space-y-3">
                    <Label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Excise Duty (%)</Label>
                    <Input
                      type="number"
                      value={formData.exciseDutyRate}
                      onChange={(e) => setFormData({ ...formData, exciseDutyRate: Number(e.target.value) })}
                      className="h-14 bg-white/5 border-white/10 rounded-2xl text-white focus:ring-teal-400/50 text-xl font-mono px-6 transition-all"
                    />
                  </div>
                </div>

                <div className="pt-6 border-t border-white/5 space-y-4">
                  <div className="flex items-center gap-2">
                    <FileBadge className="h-4 w-4 text-teal-400" />
                    <Label className="text-[10px] font-black text-white uppercase tracking-[0.2em]">Exemption Certificate / AP</Label>
                  </div>
                  <div className="flex gap-3">
                    <Input
                      placeholder="Enter Certificate Number (e.g. MIDA/2024/001)"
                      value={formData.exemptionNumber}
                      onChange={(e) => setFormData({ ...formData, exemptionNumber: e.target.value })}
                      onKeyDown={(e) => e.key === "Enter" && handleVerifyExemption()}
                      className="h-12 bg-white/5 border-white/10 rounded-xl text-white text-sm px-4"
                    />
                    <Button 
                      onClick={formData.isExemptApplied ? handleRemoveExemption : handleVerifyExemption}
                      disabled={isVerifyingExemption || !formData.exemptionNumber}
                      variant="outline"
                      className={`h-12 px-6 rounded-xl font-bold transition-all ${
                        formData.isExemptApplied 
                          ? "border-red-500/50 text-red-400 hover:bg-red-500/10" 
                          : "border-teal-500/50 text-teal-400 hover:bg-teal-500/10"
                      }`}
                    >
                      {isVerifyingExemption ? "VERIFYING..." : formData.isExemptApplied ? "REMOVE" : "APPLY"}
                    </Button>
                  </div>
                  {formData.isExemptApplied && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="p-4 bg-teal-500/10 border border-teal-500/20 rounded-2xl space-y-2 mt-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm font-bold text-teal-400">
                          <Badge className="bg-teal-500 text-teal-950 border-none text-[10px] uppercase font-black">{formData.exemptionDetails.type}</Badge>
                          <span>Verification Successful</span>
                        </div>
                        <ShieldCheck className="h-4 w-4 text-teal-400" />
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed italic">"{formData.exemptionDetails.message}"</p>
                      <div className="flex gap-4 pt-2 border-t border-teal-500/10 mt-2">
                        <div>
                          <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Duty Reduction</p>
                          <p className="text-xs font-bold text-white">{formData.exemptionDetails.dutyReduction}% Off</p>
                        </div>
                        <div>
                          <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">SST Reduction</p>
                          <p className="text-xs font-bold text-white">{formData.exemptionDetails.sstReduction}% Off</p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>

                <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-6 flex gap-4 backdrop-blur-md">
                   <AlertTriangle className="h-6 w-6 text-amber-400 shrink-0" />
                   <p className="text-xs text-blue-100 leading-relaxed font-medium">
                     <span className="font-bold text-white block mb-1">JKDM NOTICE:</span>
                     Rates shown are current estimates. Final determination is subject to the review of the Royal Malaysian Customs Department (JKDM) during the physical inspection or declaration audit.
                   </p>
                </div>

                <div className="flex justify-between pt-8">
                  <Button variant="ghost" onClick={prevStep} className="h-14 px-8 text-slate-400 hover:text-white hover:bg-white/5 rounded-2xl transition-all">
                    <ArrowLeft className="mr-2 h-5 w-5" /> REVISE
                  </Button>
                  <Button onClick={calculate} className="h-14 px-10 bg-gradient-to-r from-blue-600 to-teal-500 text-white rounded-2xl font-bold shadow-xl shadow-blue-500/20 hover:scale-[1.02] transition-transform">
                    PERFORM CALCULATION <CalcIcon className="ml-2 h-5 w-5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {step === 4 && results && (
            <div className="space-y-8">
              <Card className="bg-white/5 border-teal-500/30 rounded-[2.5rem] backdrop-blur-3xl shadow-2xl overflow-hidden relative border-2 ring-1 ring-teal-500/20 px-4">
                <div className="absolute top-6 right-8">
                   <div className="bg-teal-500 text-white text-[10px] uppercase font-black px-3 py-1.5 rounded-full shadow-lg shadow-teal-500/30">Certified Outcome</div>
                </div>
                <CardHeader className="border-b border-white/10 pt-12 pb-8 px-8 text-center md:text-left">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] mb-2 font-mono">Estimated Landed Cost</p>
                  <CardTitle className="text-teal-400 text-5xl font-black tracking-tighter">MYR {results.totalLandedCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</CardTitle>
                  <CardDescription className="text-slate-300 font-medium text-lg mt-2">Compliance Report for "{results.productName}"</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y divide-white/5">
                    <div className="flex justify-between p-8 text-sm group hover:bg-white/5 transition-colors">
                      <span className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">CIF Base Value</span>
                      <span className="text-white font-mono text-lg font-bold">MYR {results.cifValue.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between p-8 text-sm group hover:bg-white/5 transition-colors">
                      <div className="flex flex-col">
                         <span className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Import Duty Liability</span>
                         <span className="text-xs text-teal-500 font-medium">{results.importDutyRate}% Assessment Rate</span>
                      </div>
                      <span className="text-white font-mono text-lg font-bold">MYR {results.importDutyAmount.toLocaleString()}</span>
                    </div>
                    {results.exciseDutyAmount > 0 && (
                       <div className="flex justify-between p-8 text-sm group hover:bg-white/5 transition-colors">
                        <span className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Excise Duty Liability</span>
                        <span className="text-white font-mono text-lg font-bold">MYR {results.exciseDutyAmount.toLocaleString()}</span>
                      </div>
                    )}
                    <div className="flex justify-between p-8 text-sm group hover:bg-white/5 transition-colors rounded-b-[2.5rem]">
                       <div className="flex flex-col">
                         <span className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">SST Liability</span>
                         <span className="text-xs text-teal-500 font-medium">{results.sstRate}% on Composite base</span>
                      </div>
                      <span className="text-white font-mono text-lg font-bold">MYR {results.sstAmount.toLocaleString()}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Exemption Details Banner */}
              {results.isExemptApplied && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-teal-500/10 border border-teal-500/20 rounded-3xl p-6 flex items-start gap-4"
                >
                  <div className="w-12 h-12 bg-teal-500 rounded-2xl flex items-center justify-center text-teal-950 shrink-0 shadow-lg shadow-teal-500/20">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="text-white font-bold text-sm uppercase tracking-wider">{results.exemptionDetails?.type || 'TAX'} EXEMPTION APPLIED</h4>
                        <p className="text-xs text-teal-400 font-medium mt-1">Certificate: {results.exemptionNumber}</p>
                      </div>
                      <div className="text-right">
                        <Badge className="bg-teal-500 text-teal-950 font-black border-none">ACTIVE</Badge>
                      </div>
                    </div>
                    <p className="text-xs text-slate-400 mt-3 leading-relaxed">{results.exemptionDetails?.message}</p>
                    <div className="flex gap-4 mt-4 pt-4 border-t border-teal-500/10">
                      <div>
                        <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Duty Reduction</p>
                        <p className="text-sm font-black text-white">-{results.exemptionDetails?.dutyReduction}%</p>
                      </div>
                      <div>
                        <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">SST Reduction</p>
                        <p className="text-sm font-black text-white">-{results.exemptionDetails?.sstReduction}%</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Detailed Breakdown Section */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="space-y-4"
              >
                <div className="flex items-center gap-2 mb-4">
                  <Globe className="h-5 w-5 text-teal-400" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-widest">Tariff Classification & Origin Details</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white/5 border border-white/5 rounded-2xl p-6 backdrop-blur-md">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">HS Classification</p>
                    <div className="flex items-center gap-3 mb-2">
                       <span className="font-mono text-xl font-black text-teal-400">{results.hsCode}</span>
                       <Badge variant="outline" className="bg-teal-500/10 text-teal-400 border-teal-400/20">JKDM Verified</Badge>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed italic mb-4">"{results.hsDescription}"</p>
                    
                    {results.hsRequirements && results.hsRequirements.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-[9px] font-bold text-teal-500 uppercase tracking-widest">Permit Requirements</p>
                        <div className="flex flex-wrap gap-2">
                          {results.hsRequirements.map((req: string, i: number) => (
                            <Badge key={i} variant="secondary" className="bg-slate-800 text-[10px] py-0 px-2 border-white/5 uppercase">
                              {req}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="bg-white/5 border border-white/5 rounded-2xl p-6 backdrop-blur-md">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">Origin & Agreements</p>
                    <p className="text-lg font-bold text-white mb-1">{results.countryOrigin}</p>
                    {results.countryOrigin === 'China' && (
                      <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/20">ACFTA Protocol</Badge>
                    )}
                    {results.countryOrigin === 'Japan' && (
                      <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/20">MJEPA Trade Link</Badge>
                    )}
                    {results.countryOrigin === 'ASEAN' && (
                      <Badge className="bg-teal-500/20 text-teal-400 border-teal-400/20">ATIGA Agreement</Badge>
                    )}
                    <p className="text-[10px] text-slate-500 mt-3">Preferred rates applied where applicable.</p>
                  </div>
                </div>

                <div className="bg-white/5 border border-white/5 rounded-3xl p-8 backdrop-blur-md overflow-hidden relative">
                   <div className="absolute top-0 left-0 w-1 h-full bg-teal-500/50" />
                   <h4 className="text-xs font-black text-white uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                     <CheckCircle2 className="h-4 w-4 text-teal-400" />
                     Assessment Logic Breakdown
                   </h4>
                   
                   <div className="space-y-6 text-sm">
                      <div className="flex justify-between items-start gap-4">
                         <div className="flex-1">
                            <p className="text-white font-bold mb-1">1. Import Duty Assessment</p>
                            <p className="text-xs text-slate-400">Calculated as {results.importDutyRate}% of CIF Value (MYR {results.cifValue.toLocaleString()})</p>
                         </div>
                         <p className="font-mono text-teal-400 font-bold">MYR {results.importDutyAmount.toLocaleString()}</p>
                      </div>

                      <div className="flex justify-between items-start gap-4 border-t border-white/5 pt-6">
                         <div className="flex-1">
                            <p className="text-white font-bold mb-1">2. Excise Duty Assessment</p>
                            <p className="text-xs text-slate-400">Applied based on specific classification {results.hsCode}</p>
                         </div>
                         <p className="font-mono text-teal-400 font-bold">MYR {results.exciseDutyAmount.toLocaleString()}</p>
                      </div>

                      <div className="flex justify-between items-start gap-4 border-t border-white/5 pt-6">
                         <div className="flex-1">
                            <p className="text-white font-bold mb-1">3. Sales Tax Calculation (SST)</p>
                            <p className="text-xs text-slate-400">Calculation: {results.sstRate}% × (CIF + Import Duty + Excise Duty)</p>
                            <p className="text-[10px] text-slate-500 mt-1">Base value for SST: MYR {(results.cifValue + results.importDutyAmount + results.exciseDutyAmount).toLocaleString()}</p>
                         </div>
                         <p className="font-mono text-teal-400 font-bold">MYR {results.sstAmount.toLocaleString()}</p>
                      </div>
                   </div>
                </div>

                {/* Compliance Alerts Section */}
                {(isCheckingCompliance || complianceAlerts.length > 0) && (
                  <div className={`bg-white/5 border-2 rounded-3xl p-8 backdrop-blur-md relative overflow-hidden transition-all duration-500 ${
                    complianceAlerts.some(a => a.type === 'error') ? 'border-red-500/30' : 
                    complianceAlerts.some(a => a.type === 'warning') ? 'border-amber-500/30' : 
                    'border-teal-500/20'
                  }`}>
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                       <AlertTriangle className="h-20 w-20 text-white" />
                    </div>
                    <h4 className="text-xs font-black text-white uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-400" />
                      Regulatory Guidance & Risk Assessment
                    </h4>
                    
                    {isCheckingCompliance ? (
                      <div className="space-y-4">
                        <div className="h-16 bg-white/5 rounded-2xl animate-pulse" />
                        <div className="h-16 bg-white/5 rounded-2xl animate-pulse" />
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {complianceAlerts.length > 0 ? (
                          complianceAlerts.map((alert, i) => (
                            <motion.div 
                              key={i} 
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: i * 0.1 }}
                              className={`p-5 rounded-2xl border backdrop-blur-sm ${
                                alert.type === 'error' ? 'bg-red-500/10 border-red-500/20' : 
                                alert.type === 'warning' ? 'bg-amber-500/10 border-amber-500/20' : 
                                'bg-teal-500/10 border-teal-500/20'
                              }`}
                            >
                              <div className="flex gap-4">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-lg ${
                                  alert.type === 'error' ? 'bg-red-500 text-white shadow-red-500/20' : 
                                  alert.type === 'warning' ? 'bg-amber-500 text-white shadow-amber-500/20' : 
                                  'bg-teal-500 text-white shadow-teal-500/20'
                                }`}>
                                  <AlertTriangle className="h-5 w-5" />
                                </div>
                                <div className="space-y-1">
                                  <p className="text-sm font-black text-white">{alert.message}</p>
                                  <p className="text-xs text-slate-400 leading-relaxed"><span className="text-teal-400 font-bold uppercase text-[9px] mr-1">Pre-Import Tip:</span> {alert.prevention}</p>
                                </div>
                              </div>
                            </motion.div>
                          ))
                        ) : (
                          <div className="flex items-center gap-3 p-4 bg-teal-500/10 rounded-2xl border border-teal-500/20">
                             <CheckCircle2 className="h-5 w-5 text-teal-400" />
                             <p className="text-sm text-teal-100 font-medium tracking-tight">No high-risk compliance barriers detected for this commodity classification.</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Tariff Environment Section */}
                <div className="bg-white/5 border border-white/5 rounded-3xl p-8 backdrop-blur-md overflow-hidden relative">
                   <div className="absolute top-0 right-0 p-4 opacity-5">
                      <Globe className="h-16 w-16 text-teal-500" />
                   </div>
                   <h4 className="text-xs font-black text-white uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                     <Globe className="h-4 w-4 text-teal-400" />
                     Execution & Regulatory Framework
                   </h4>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-4">
                         <div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Taxation Basis</p>
                            <p className="text-sm text-white font-medium">Ad-valorem assessment based on CIF value.</p>
                         </div>
                         <div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Applicable Order</p>
                            <p className="text-sm text-teal-400 font-mono">P.U. (A) 114/2022 (Customs Duties Order)</p>
                         </div>
                      </div>
                      <div className="space-y-4">
                         <div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Trade Status</p>
                            <div className="flex flex-wrap gap-2 mt-1">
                               {results.hsTradeAgreements && results.hsTradeAgreements.length > 0 ? (
                                 results.hsTradeAgreements.map((ta: string, i: number) => (
                                   <Badge key={i} className="bg-blue-500/20 text-blue-400 border-blue-500/20">{ta}</Badge>
                                 ))
                               ) : (
                                 <p className="text-sm text-white font-medium">
                                    {results.countryOrigin === 'China' ? 'ACFTA Protocol' : 
                                     results.countryOrigin === 'Japan' ? 'MJEPA Trade Link' : 
                                     results.countryOrigin === 'ASEAN' ? 'ATIGA Agreement' : 
                                     'MFN (Most Favoured Nation) Rate'}
                                 </p>
                               )}
                            </div>
                         </div>
                         <div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Valuation Method</p>
                            <p className="text-sm text-white font-medium">WTO Valuation Agreement (Method 1)</p>
                         </div>
                      </div>
                   </div>
                </div>

                {/* AI Executive Summary */}
                <div className="bg-white/5 border border-white/5 rounded-3xl p-8 backdrop-blur-md relative overflow-hidden">
                   <div className="absolute top-0 right-0 p-4 opacity-10">
                      <CalcIcon className="h-20 w-20 text-teal-500" />
                   </div>
                   <h4 className="text-xs font-black text-white uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                     <div className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
                     Digital Officer's Assessment
                   </h4>
                   
                   {isExplaining ? (
                     <div className="space-y-2">
                        <div className="h-4 bg-white/5 rounded w-3/4 animate-pulse" />
                        <div className="h-4 bg-white/5 rounded w-full animate-pulse" />
                        <div className="h-4 bg-white/5 rounded w-5/6 animate-pulse" />
                     </div>
                   ) : (
                     <p className="text-sm text-slate-300 leading-relaxed italic">
                       {aiExplanation || "AI is finalizing the report..."}
                     </p>
                   )}
                </div>
              </motion.div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                 <div className="grid grid-cols-2 gap-3">
                   <Button onClick={() => setStep(1)} className="h-16 rounded-[1.5rem] bg-white/5 hover:bg-white/10 text-white font-bold border border-white/10 backdrop-blur-md">
                     NEW
                   </Button>
                   <Button 
                     onClick={handleManualSave} 
                     disabled={isSaving || isSaved || !user}
                     className={`h-16 rounded-[1.5rem] font-bold border transition-all ${
                       isSaved 
                         ? "bg-teal-500/20 border-teal-500/30 text-teal-400" 
                         : "bg-white/5 border-white/10 text-white hover:bg-white/10"
                     }`}
                   >
                     {isSaving ? "..." : isSaved ? "SAVED" : "SAVE"}
                   </Button>
                 </div>
                 <div className="grid grid-cols-2 gap-3">
                    <Button onClick={generatePDF} className="h-16 rounded-[1.5rem] bg-slate-800 text-white font-bold border border-white/10 flex items-center justify-center">
                      <Download className="mr-2 h-5 w-5" /> PDF
                    </Button>
                    <Button 
                      onClick={exportPoster} 
                      disabled={isExportingPoster}
                      className="h-16 rounded-[1.5rem] bg-gradient-to-r from-teal-500 to-blue-600 text-white font-black shadow-xl shadow-teal-500/20 flex items-center justify-center"
                    >
                      {isExportingPoster ? (
                        "..."
                      ) : (
                        <><Globe className="mr-2 h-5 w-5" /> POSTER</>
                      )}
                    </Button>
                 </div>
              </div>

              {/* Hidden Capture Element */}
              <div className="opacity-0 pointer-events-none fixed left-[-9999px] top-0">
                  <div id="tax-poster-capture">
                    <TaxPoster data={{ ...results, aiExplanation }} />
                  </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
