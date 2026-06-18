import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { Dna, Sparkles, Heart, Compass, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { SignInForm } from "../components/SignInForm";

export function HomePage() {
  const navigate = useNavigate();
  const loggedInUser = useQuery(api.auth.loggedInUser);

  // Redirect authenticated users to the genomics cockpit
  useEffect(() => {
    if (loggedInUser) {
      navigate("/genomics", { replace: true });
    }
  }, [loggedInUser, navigate]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between">
      {/* Top Hero Section */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 md:p-8 max-w-5xl mx-auto w-full space-y-12">
        <div className="text-center space-y-6 max-w-3xl">
          <div className="flex justify-center">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-teal-400 via-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-teal-500/10 animate-pulse">
              <Dna className="w-10 h-10 text-white" />
            </div>
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-none text-balance">
              HelixGenius <span className="bg-gradient-to-r from-teal-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">AI Cockpit</span>
            </h1>
            <p className="text-base md:text-lg text-slate-400 max-w-xl mx-auto leading-relaxed">
              Transform raw DNA raw data from 23andMe, AncestryDNA, or Whole Genome Sequencing (VCF) into an actionable scientific intelligence profile.
            </p>
          </div>

          {/* Genomic Pillar Badges */}
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <span className="inline-flex items-center gap-1 bg-slate-900 border border-slate-800 text-slate-300 text-xs px-3 py-1 rounded-full">
              <Heart className="h-3.5 w-3.5 text-rose-400" /> Cardiovascular & Health Risk
            </span>
            <span className="inline-flex items-center gap-1 bg-slate-900 border border-slate-800 text-slate-300 text-xs px-3 py-1 rounded-full">
              <Sparkles className="h-3.5 w-3.5 text-teal-400" /> Longevity (FOXO3/SIRT1)
            </span>
            <span className="inline-flex items-center gap-1 bg-slate-900 border border-slate-800 text-slate-300 text-xs px-3 py-1 rounded-full">
              <Compass className="h-3.5 w-3.5 text-indigo-400" /> Ancestry Intelligence
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl items-center">
          {/* Key Inclusions Card */}
          <div className="bg-slate-900/40 border border-slate-800/80 p-6 rounded-2xl space-y-4 hidden md:block">
            <h3 className="text-lg font-bold text-slate-200">Multidisciplinary Platform</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Every medical and physiological interpretation maps with strict scientific grading, avoiding any genetic determinism:
            </p>
            <ul className="space-y-2.5 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
                <strong>Evidence Grades (A-E):</strong> Multiple meta-analyses validation.
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                <strong>Pharmacogenomics:</strong> Cytochrome CYP2D6/CYP2C19 compatibilities.
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                <strong>Polygenic Risk Score Engine:</strong> Live bell-curve charting.
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                <strong>AI Research Agent:</strong> Simulated real-time study discovery.
              </li>
            </ul>
            <div className="pt-2 text-[10px] text-slate-500 flex items-start gap-1">
              <ShieldAlert className="h-3.5 w-3.5 text-slate-500 shrink-0 mt-0.5" />
              <span>We never replace professional clinicians. All findings represent genetic correlation over absolute diagnostic causality.</span>
            </div>
          </div>

          {/* Authentication Panel */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
            <div className="text-center">
              <h3 className="text-md font-bold text-slate-200">Begin Genomic Analysis</h3>
              <p className="text-xs text-slate-400">Sign in securely or run an anonymous session.</p>
            </div>
            
            <Authenticated>
              <Button
                size="lg"
                onClick={() => navigate("/genomics")}
                className="w-full bg-gradient-to-r from-teal-500 to-indigo-600 hover:from-teal-600 hover:to-indigo-700 text-white font-semibold"
              >
                Enter Genomic Cockpit
              </Button>
            </Authenticated>

            <Unauthenticated>
              <SignInForm />
            </Unauthenticated>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="py-4 border-t border-slate-900 text-center text-xs text-slate-600">
        HelixGenius Clinical Platform • Built with Cloudflare + Convex AI
      </footer>
    </div>
  );
}
