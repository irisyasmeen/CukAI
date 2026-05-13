import { useState } from "react";
import { AuthProvider, useAuth } from "./AuthContext";
import { Dashboard } from "./components/dashboard/Dashboard";
import { CalculatorWizard } from "./components/calculator/CalculatorWizard";
import { CalculationHistory, CalculationDetail } from "./components/calculator/CalculationHistory";
import { Scanner } from "./components/Scanner";
import { ChatAssistant } from "./components/ChatAssistant";
import { Toaster } from "./components/ui/sonner";
import { 
  BarChart2, 
  Calculator, 
  Camera, 
  LogOut, 
  User as UserIcon,
  Globe,
  Settings,
  Bell,
  History
} from "lucide-react";
import { Button } from "./components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "./components/ui/avatar";
import { motion, AnimatePresence } from "motion/react";

type Tab = "dashboard" | "calculator" | "scanner" | "history";

function AppContent() {
  const { user, profile, loading, login, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [importData, setImportData] = useState<any>(null);
  const [selectedHistory, setSelectedHistory] = useState<any>(null);

  const handleImport = (data: any) => {
    setImportData(data);
    setActiveTab("calculator");
  };

  const handleSelectHistory = (record: any) => {
    setSelectedHistory(record);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
           <div className="h-10 w-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
           <p className="text-slate-400 font-medium">Initializing Security Systems...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans">
        {/* Background Decorative Elements */}
        <div className="absolute inset-0 z-0">
          <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#3b82f633] rounded-full blur-[120px]"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#2dd4bf22] rounded-full blur-[100px]"></div>
        </div>
        
        <div className="w-full max-w-md space-y-8 relative z-10 text-center">
          <div className="mx-auto w-20 h-20 bg-gradient-to-br from-teal-400 to-blue-600 rounded-2xl flex items-center justify-center shadow-2xl shadow-teal-500/20 mb-6">
            <Globe className="text-white h-12 w-12" />
          </div>
          <div className="space-y-1">
            <h1 className="text-4xl font-black text-white tracking-tighter">CUKAI<span className="text-teal-400">.AI</span></h1>
            <p className="text-slate-400 text-lg font-medium">Malaysia Customs Intelligence</p>
          </div>
          
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-8 rounded-3xl space-y-6">
             <p className="text-slate-300 text-sm leading-relaxed text-center">
               Sign in to start calculating import duties, generating tax reports, and managing your customs compliance with AI.
             </p>
             <Button 
               onClick={login} 
               className="w-full h-14 bg-white text-black hover:bg-slate-200 rounded-2xl font-bold flex items-center justify-center gap-3 text-lg transition-all"
             >
                <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
                Sign in with Google
             </Button>
             <p className="text-[10px] text-slate-500 text-center uppercase tracking-widest font-semibold">
               Official JKDM & Customs Data Powered by AI
             </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 flex flex-col font-sans overflow-hidden relative">
      {/* Background Decorative Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#3b82f633] rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#2dd4bf22] rounded-full blur-[100px]"></div>
      </div>

      {/* Global Navbar */}
      <header className="relative z-10 flex items-center justify-between px-8 py-4 border-b border-white/10 backdrop-blur-md bg-white/5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400 to-blue-600 flex items-center justify-center shadow-lg shadow-teal-500/20">
             <span className="font-black text-white text-xl">C</span>
          </div>
          <span className="text-xl font-bold tracking-tight text-white">CUKAI<span className="text-teal-400">.AI</span></span>
        </div>

        <div className="flex-1 max-w-xl px-12 hidden md:block">
          <div className="relative">
            <input 
              type="text" 
              placeholder="Search HS Codes or tax rules..." 
              className="w-full bg-white/10 border border-white/10 rounded-full py-2 px-10 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400/50 backdrop-blur-sm transition-all"
            />
            <Globe className="w-4 h-4 absolute left-4 top-2.5 text-slate-400" />
          </div>
        </div>

        <div className="flex items-center gap-6 text-sm font-medium">
          <div className="flex items-center gap-2 text-teal-400">
            <div className="w-2 h-2 rounded-full bg-teal-400 animate-pulse"></div> 
            LIVE KDRM Rates
          </div>
          <Avatar className="h-8 w-8 rounded-full border border-white/20">
            <AvatarImage src={profile?.photoURL || ""} />
            <AvatarFallback className="bg-slate-800 text-white"><UserIcon className="h-4 w-4" /></AvatarFallback>
          </Avatar>
        </div>
      </header>

      <div className="relative z-10 flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="hidden md:flex w-64 flex-col p-6 border-r border-white/10 bg-white/2 backdrop-blur-sm">
          <nav className="flex flex-col gap-2">
            <NavButton 
              active={activeTab === "dashboard"} 
              onClick={() => setActiveTab("dashboard")} 
              icon={<BarChart2 className="w-5 h-5" />}
              label="Dashboard"
            />
            <NavButton 
              active={activeTab === "calculator"} 
              onClick={() => setActiveTab("calculator")} 
              icon={<Calculator className="w-5 h-5" />}
              label="Calculations"
            />
            <NavButton 
              active={activeTab === "history"} 
              onClick={() => setActiveTab("history")} 
              icon={<History className="w-5 h-5" />}
              label="History"
            />
            <NavButton 
              active={activeTab === "scanner"} 
              onClick={() => setActiveTab("scanner")} 
              icon={<Camera className="w-5 h-5" />}
              label="Customs OCR"
            />
          </nav>

          <div className="mt-auto p-4 rounded-2xl bg-gradient-to-br from-blue-600/20 to-teal-600/20 border border-white/10 backdrop-blur-md">
            <p className="text-[10px] font-bold text-teal-300 uppercase tracking-widest mb-1">AI Guide</p>
            <p className="text-xs text-white font-medium mb-3">Questions about SIRIM or MAQIS procedures?</p>
            <Button size="sm" className="w-full bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold border border-white/10">ASK ANYTHING</Button>
          </div>
          
          <button 
            onClick={logout}
            className="mt-4 flex items-center gap-3 px-4 py-2 text-slate-400 hover:text-white transition-colors text-sm font-medium"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-8 overflow-y-auto">
          {activeTab === "dashboard" && <Dashboard onStartNew={() => setActiveTab("calculator")} />}
          {activeTab === "calculator" && (
            <CalculatorWizard 
              initialData={importData} 
              onClearInitialData={() => setImportData(null)} 
            />
          )}
          {activeTab === "history" && (
            selectedHistory ? (
              <CalculationDetail record={selectedHistory} onBack={() => setSelectedHistory(null)} />
            ) : (
              <CalculationHistory onSelect={handleSelectHistory} />
            )
          )}
          {activeTab === "scanner" && <Scanner onImport={handleImport} />}
        </main>
      </div>

      {/* Persistent Chat */}
      <ChatAssistant />

      {/* Mobile Nav */}
      <div className="md:hidden fixed bottom-6 left-6 right-6 h-16 bg-white/10 backdrop-blur-xl border border-white/10 rounded-2xl flex items-center justify-around px-2 z-40 shadow-2xl">
         <button onClick={() => setActiveTab("dashboard")} className={`flex flex-col items-center gap-1 ${activeTab === 'dashboard' ? 'text-teal-400' : 'text-slate-400'}`}>
            <BarChart2 className="h-5 w-5" />
            <span className="text-[10px] font-bold uppercase">Home</span>
         </button>
         <button onClick={() => setActiveTab("calculator")} className={`flex flex-col items-center gap-1 ${activeTab === 'calculator' ? 'text-teal-400' : 'text-slate-400'}`}>
            <Calculator className="h-5 w-5" />
            <span className="text-[10px] font-bold uppercase">Calc</span>
         </button>
         <button onClick={() => setActiveTab("history")} className={`flex flex-col items-center gap-1 ${activeTab === 'history' ? 'text-teal-400' : 'text-slate-400'}`}>
            <History className="h-5 w-5" />
            <span className="text-[10px] font-bold uppercase">History</span>
         </button>
         <button onClick={() => setActiveTab("scanner")} className={`flex flex-col items-center gap-1 ${activeTab === 'scanner' ? 'text-teal-400' : 'text-slate-400'}`}>
            <Camera className="h-5 w-5" />
            <span className="text-[10px] font-bold uppercase">Scan</span>
         </button>
         <button onClick={logout} className="flex flex-col items-center gap-1 text-slate-400">
            <LogOut className="h-5 w-5" />
            <span className="text-[10px] font-bold uppercase">Exit</span>
         </button>
      </div>

      <Toaster theme="dark" position="top-center" />
    </div>
  );
}

function NavButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all text-sm font-medium ${
        active 
          ? "bg-white/10 border-white/10 text-white shadow-xl" 
          : "border-transparent text-slate-400 hover:bg-white/5 hover:text-white"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
