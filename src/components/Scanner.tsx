import { useState } from "react";
import { Camera, FileText, Upload, Sparkles, AlertCircle, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CustomsAIService } from "@/services/CustomsAI";
import { toast } from "sonner";
import { motion } from "motion/react";

export function Scanner({ onImport }: { onImport: (data: any) => void }) {
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setScanning(true);
    setResult(null);

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = (reader.result as string).split(",")[1];
        const data = await CustomsAIService.scanInvoice(base64);
        if (data) {
          setResult(data);
          toast.success("Invoice scanned successfully!");
        } else {
          toast.error("Could not parse invoice. Please try again or enter manually.");
        }
        setScanning(false);
      };
      reader.readAsDataURL(file);
    } catch (error) {
       toast.error("Scanning failed");
       setScanning(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-black text-white tracking-tighter">Customs OCR</h2>
        <p className="text-slate-400 font-medium">Scan invoices or packing lists to extract line items automatically.</p>
      </div>

      <Card className="bg-white/5 border-white/10 rounded-[2.5rem] backdrop-blur-2xl shadow-2xl overflow-hidden border">
        <CardHeader className="bg-white/5 border-b border-white/5 p-8">
          <CardTitle className="text-xl font-bold text-white flex items-center gap-3">
             <div className="p-2 bg-teal-500/20 rounded-lg">
              <Camera className="h-5 w-5 text-teal-400" />
            </div>
            AI Document Analysis
          </CardTitle>
          <CardDescription className="text-slate-400 font-medium mt-1">
            Gemini Vision will extract product names, values, and origin data for Malaysian JKDM compliance.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-8 space-y-8">
          {!result ? (
            <div className="border-2 border-dashed border-white/10 rounded-3xl p-12 text-center space-y-6 hover:border-teal-500/30 transition-all group cursor-pointer bg-white/2">
              <input
                type="file"
                id="invoice-upload"
                className="hidden"
                accept="image/*"
                onChange={handleFileUpload}
              />
              <label
                htmlFor="invoice-upload"
                className="cursor-pointer flex flex-col items-center gap-6"
              >
                <div className="h-20 w-20 bg-white/5 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform border border-white/5 shadow-xl">
                  <Upload className="h-10 w-10 text-teal-400" />
                </div>
                <div>
                  <p className="text-white font-bold text-xl">Click to upload invoice</p>
                  <p className="text-slate-500 text-sm mt-1">Supports PNG, JPG, PDF (Max 10MB)</p>
                </div>
                <div className="flex bg-white/10 p-1 rounded-xl">
                  <div className="px-4 py-1.5 bg-white/20 rounded-lg text-[10px] font-black text-white uppercase tracking-widest">Local Drive</div>
                  <div className="px-4 py-1.5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Cloud Storage</div>
                </div>
              </label>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="bg-teal-500/10 border border-teal-500/20 rounded-2xl p-6 flex items-center justify-between backdrop-blur-md">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-teal-500 flex items-center justify-center">
                    <CheckCircle className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <span className="text-white font-bold block leading-none">Extraction Successful</span>
                    <span className="text-[10px] text-teal-500 font-bold uppercase tracking-tighter mt-1">Ready for JKDM Calculation</span>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => setResult(null)} className="bg-white/5 border-white/10 text-slate-400 hover:text-white rounded-xl">
                  RESET SCAN
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ResultField label="Product Name" value={result.productName} />
                <ResultField label="Origin Country" value={result.originCountry} />
                <ResultField label="Value" value={`${result.totalValue.toLocaleString()} ${result.currency}`} />
                <ResultField label="Quantity" value={result.quantity} />
              </div>

              <Button 
                onClick={() => onImport(result)}
                className="w-full h-16 bg-gradient-to-r from-teal-500 to-blue-600 text-white font-black rounded-2xl shadow-xl shadow-teal-500/20 hover:scale-[1.01] transition-transform"
              >
                IMPORT TO CALCULATOR <Sparkles className="ml-2 h-6 w-6" />
              </Button>
            </motion.div>
          )}

          {scanning && (
            <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center">
               <div className="text-center space-y-4">
                  <div className="flex justify-center">
                    <div className="relative">
                       <FileText className="h-16 w-16 text-teal-500" />
                       <motion.div 
                          animate={{ y: [0, 60, 0] }}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="absolute inset-0 bg-teal-400/30 h-1 w-16"
                        />
                    </div>
                  </div>
                  <p className="text-white font-bold text-lg flex items-center justify-center gap-2">
                    <Sparkles className="h-5 w-5 text-teal-400 animate-pulse" />
                    AI is analyzing document...
                  </p>
                  <p className="text-slate-400 text-sm">Extracting customs-relevant fields</p>
               </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ResultField({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-white/5 p-5 rounded-2xl border border-white/5 hover:border-white/10 transition-colors">
      <p className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mb-1">{label}</p>
      <p className="text-white font-bold text-lg">{value}</p>
    </div>
  );
}