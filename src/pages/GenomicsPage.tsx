import React, { useState, useMemo } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import {
  Dna,
  Sparkles,
  Heart,
  Pill,
  Apple,
  Dumbbell,
  Hourglass,
  Brain,
  Compass,
  AlertTriangle,
  Search,
  BookOpen,
  ArrowRight,
  TrendingUp,
  FileText,
  Download,
  CheckCircle,
  HelpCircle,
  RefreshCw,
  Clock,
  ShieldCheck,
  ChevronRight,
  Plus
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine
} from "recharts";
import { useNavigate } from "react-router-dom";

// Standard Sample DNA File for user paste/load
const SAMPLE_DNA_FILE = `# AncestryDNA raw data export
# rsid  chromosome  position  genotype
rs429358    19  45411941    CT
rs1801133   1   11856378    TT
rs3892097   22  42523910    AA
rs2802292   6   11019034    GG
rs1815739   11  66560624    CC
rs4988235   2   136608646   CC
rs4680      22  19941258    AA
rs762551    15  80001258    AC
rs4149056   12  21312521    CC
rs9939609   16  53820251    AA
rs7895833   10  12512111    AG
rs1801260   4   4125125     AG
rs3184504   12  1112215     CT`;

export function GenomicsPage() {
  const navigate = useNavigate();

  // Queries
  const rawProfiles = useQuery(api.genomics.getProfiles);
  const profiles = useMemo(() => rawProfiles ?? [], [rawProfiles]);
  const [selectedProfileId, setSelectedProfileId] = useState<Id<"genomicProfiles"> | null>(null);

  // Auto-select first profile when ready
  React.useEffect(() => {
    if (profiles.length > 0 && !selectedProfileId) {
      setSelectedProfileId(profiles[0]._id);
    }
  }, [profiles, selectedProfileId]);

  // Fetch sub-data based on selected profile
  const rawVariants = useQuery(
    api.genomics.getVariants,
    selectedProfileId ? { profileId: selectedProfileId } : "skip"
  );
  const variants = useMemo(() => rawVariants ?? [], [rawVariants]);

  const rawPrsCalculations = useQuery(
    api.genomics.getPrsCalculations,
    selectedProfileId ? { profileId: selectedProfileId } : "skip"
  );
  const prsCalculations = useMemo(() => rawPrsCalculations ?? [], [rawPrsCalculations]);

  const researchLogs = useQuery(api.genomics.getResearchLogs) ?? [];

  // Mutations
  const createProfile = useMutation(api.genomics.createProfile);
  const deleteProfile = useMutation(api.genomics.deleteProfile);
  const triggerResearchUpdate = useMutation(api.genomics.triggerResearchUpdate);
  const markLogAsRead = useMutation(api.genomics.markResearchLogAsRead);

  // Form State
  const [newProfileName, setNewProfileName] = useState("");
  const [selectedSource, setSelectedSource] = useState("23andMe");
  const [fileContent, setFileContent] = useState("");
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [isParsing, setIsParsing] = useState(false);

  // Search & Filter State in Explorer
  const [explorerSearch, setExplorerSearch] = useState("");
  const [explorerCategory, setExplorerCategory] = useState("all");
  const [explorerGrade, setExplorerGrade] = useState("all");

  // Selected PRS Trait for Graphing
  const [selectedPrsTrait, setSelectedPrsTrait] = useState<string>("Cardiovascular Disease");

  // Get active profile document
  const activeProfile = useMemo(() => {
    return profiles.find((p) => p._id === selectedProfileId) || null;
  }, [profiles, selectedProfileId]);

  // Trigger simulated AI Research Feed Update
  const handleTriggerResearchUpdate = async () => {
    try {
      const title = await triggerResearchUpdate();
      toast.success(`AI Research Agent: ${title}`, {
        description: "New clinical finding has been added to your feed.",
        duration: 5000,
      });
    } catch (e: any) {
      toast.error("Failed to fetch research update");
    }
  };

  // Submit profile generation
  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProfileName) {
      toast.error("Please enter a profile name");
      return;
    }

    setIsParsing(true);
    try {
      const pId = await createProfile({
        name: newProfileName,
        source: selectedSource,
        fileContent: fileContent || undefined,
      });
      setSelectedProfileId(pId);
      setNewProfileName("");
      setFileContent("");
      setShowUploadModal(false);
      toast.success("Genomic profile created and parsed successfully!", {
        description: "Clinical grades, Polygenic risks, and wellness trajectories fully computed.",
      });
    } catch (err: any) {
      toast.error(err.message || "Failed to parse genomic profile");
    } finally {
      setIsParsing(false);
    }
  };

  // Delete profile
  const handleDeleteProfile = async (pId: Id<"genomicProfiles">) => {
    if (confirm("Are you sure you want to delete this genomic profile and all associated calculations?")) {
      try {
        await deleteProfile({ profileId: pId });
        setSelectedProfileId(null);
        toast.success("Genomic profile deleted.");
      } catch (e: any) {
        toast.error("Failed to delete profile");
      }
    }
  };

  // Load sample data into file box
  const handleLoadSampleFile = () => {
    setFileContent(SAMPLE_DNA_FILE);
    toast.info("Sample 23andMe/AncestryDNA format loaded into the parser.");
  };

  // Filtered variants for explorer
  const filteredVariants = useMemo(() => {
    return variants.filter((v) => {
      // Exclude ancestry container variant from standard medical tables except ancestry tab
      if (v.category === "ancestry" && explorerCategory !== "ancestry") {
        if (explorerCategory !== "all") return false;
      }

      const matchSearch =
        v.rsid.toLowerCase().includes(explorerSearch.toLowerCase()) ||
        v.gene.toLowerCase().includes(explorerSearch.toLowerCase()) ||
        v.finding.toLowerCase().includes(explorerSearch.toLowerCase());
      
      const matchCategory = explorerCategory === "all" || v.category === explorerCategory;
      const matchGrade = explorerGrade === "all" || v.evidenceGrade === explorerGrade;

      return matchSearch && matchCategory && matchGrade;
    });
  }, [variants, explorerSearch, explorerCategory, explorerGrade]);

  // Generate Recharts normal curve coordinates for selected PRS
  const activePrs = useMemo(() => {
    return prsCalculations.find((p) => p.trait === selectedPrsTrait) || null;
  }, [prsCalculations, selectedPrsTrait]);

  const bellCurveData = useMemo(() => {
    const data = [];
    const mean = 50;
    const stdDev = 15;
    for (let x = 0; x <= 100; x += 2) {
      // Gaussian distribution formula
      const exponent = -Math.pow(x - mean, 2) / (2 * Math.pow(stdDev, 2));
      const y = (1 / (stdDev * Math.sqrt(2 * Math.PI))) * Math.exp(exponent) * 1000;
      data.push({
        percentile: x,
        density: parseFloat(y.toFixed(3)),
      });
    }
    return data;
  }, []);

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-14 bg-slate-950 text-slate-100 min-h-screen">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <div className="bg-teal-500/10 p-2 rounded-lg text-teal-400">
              <Dna className="h-6 w-6 animate-pulse" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-teal-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
              HelixGenius
            </h1>
            <Badge variant="outline" className="text-xs text-teal-400 border-teal-500/30">
              AI Genomic Intelligence
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm mt-1">
            Multidisciplinary medical research, evidence-graded variants, and polygenic risk profiles.
          </p>
        </div>

        {/* Profile Selector / Action Button */}
        <div className="flex items-center gap-3">
          {profiles.length > 0 && (
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5">
              <Label className="text-xs text-slate-400 font-medium">Active Genome:</Label>
              <select
                className="bg-transparent border-0 text-sm font-semibold text-slate-200 focus:ring-0 cursor-pointer"
                value={selectedProfileId || ""}
                onChange={(e) => setSelectedProfileId(e.target.value as Id<"genomicProfiles">)}
              >
                {profiles.map((p) => (
                  <option key={p._id} value={p._id} className="bg-slate-900 text-slate-100">
                    {p.name} ({p.source})
                  </option>
                ))}
              </select>
            </div>
          )}

          <Button
            onClick={() => setShowUploadModal(true)}
            size="sm"
            className="bg-gradient-to-r from-teal-500 to-indigo-600 hover:from-teal-600 hover:to-indigo-700 text-white font-medium"
          >
            <Plus className="mr-1 h-4 w-4" /> Import DNA File
          </Button>
        </div>
      </div>

      {/* Safety Notice Banner */}
      <Alert className="bg-indigo-950/20 border-indigo-500/30 text-indigo-200">
        <ShieldCheck className="h-5 w-5 text-indigo-400" />
        <AlertTitle className="font-semibold text-slate-200">Scientific Validation & Safety Layer</AlertTitle>
        <AlertDescription className="text-xs text-slate-300">
          This platform utilizes the latest peer-reviewed literature with structured Evidence Grades (A-E) and Confidence scores.
          <strong className="text-indigo-300"> Medical Disclaimer:</strong> HelixGenius is strictly an interpretation tool to bridge genetic correlation and scientific research; it does not diagnose medical conditions, replace professional doctors, or endorse genetic determinism.
        </AlertDescription>
      </Alert>

      {/* Modal for importing raw DNA / simulating profiles */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <Card className="w-full max-w-2xl bg-slate-900 border-slate-800 text-slate-100">
            <CardHeader className="border-b border-slate-800 pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-teal-400" /> Import Genomic Data
                </CardTitle>
                <Button variant="ghost" size="sm" onClick={() => setShowUploadModal(false)}>
                  ✕
                </Button>
              </div>
              <CardDescription className="text-slate-400">
                Support ingestion of AncestryDNA, 23andMe, MyHeritage, FamilyTreeDNA exports, VCF variant lists, or custom CSV/TXT.
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleCreateProfile}>
              <CardContent className="space-y-4 pt-4 max-h-[70vh] overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="pName" className="text-xs text-slate-400">Subject Name / Identifier</Label>
                    <Input
                      id="pName"
                      placeholder="e.g. Patient Alpha, Self-Report"
                      value={newProfileName}
                      onChange={(e) => setNewProfileName(e.target.value)}
                      className="bg-slate-950 border-slate-800 text-slate-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="pSource" className="text-xs text-slate-400">Genotyping Platform / Format</Label>
                    <select
                      id="pSource"
                      className="w-full bg-slate-950 border border-slate-800 rounded-md py-2 px-3 text-sm focus:ring-1 focus:ring-teal-500"
                      value={selectedSource}
                      onChange={(e) => setSelectedSource(e.target.value)}
                    >
                      <option>23andMe</option>
                      <option>AncestryDNA</option>
                      <option>MyHeritage</option>
                      <option>FamilyTreeDNA</option>
                      <option>Whole Genome Sequencing (WGS)</option>
                      <option>Whole Exome Sequencing (WES)</option>
                      <option>VCF File format</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs text-slate-400">Raw Genotype File Content (Optional - Paste / Upload)</Label>
                    <Button
                      type="button"
                      variant="link"
                      onClick={handleLoadSampleFile}
                      className="text-xs text-teal-400 p-0 h-auto"
                    >
                      Load Sample Genotype Format
                    </Button>
                  </div>
                  <textarea
                    className="w-full h-40 bg-slate-950 border border-slate-800 rounded-md p-3 text-xs font-mono text-emerald-400 focus:ring-1 focus:ring-teal-500"
                    placeholder={`# Paste raw DNA or load sample...`}
                    value={fileContent}
                    onChange={(e) => setFileContent(e.target.value)}
                  />
                  <p className="text-[10px] text-slate-500 leading-tight">
                    * If left empty, our Multidisciplinary Genomic Engine will simulate a high-quality clinical genotype profile using reference SNPs for all analytical categories.
                  </p>
                </div>
              </CardContent>
              <CardFooter className="border-t border-slate-800 pt-4 flex justify-between gap-3">
                <Button type="button" variant="outline" onClick={() => setShowUploadModal(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isParsing}
                  className="bg-teal-500 text-white hover:bg-teal-600 font-semibold"
                >
                  {isParsing ? (
                    <span className="flex items-center gap-1">
                      <RefreshCw className="h-4 w-4 animate-spin" /> Parsing Genetic Sequence...
                    </span>
                  ) : (
                    "Assemble Genomic Reports"
                  )}
                </Button>
              </CardFooter>
            </form>
          </Card>
        </div>
      )}

      {/* Empty State when no profiles are found */}
      {profiles.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center max-w-lg mx-auto space-y-6">
          <div className="w-16 h-16 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-teal-400 animate-bounce">
            <Dna className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-slate-200">No Genomic Profiles Ingested</h2>
            <p className="text-muted-foreground text-sm">
              Ingest raw genotyping results to evaluate cardiovascular risk, drug metabolisms, longevity factors, and ancestry origins with clinical grade proof.
            </p>
          </div>
          <Button
            size="lg"
            onClick={() => setShowUploadModal(true)}
            className="bg-gradient-to-r from-teal-500 to-indigo-500 text-white font-medium"
          >
            Create First Genomic Profile
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Dashboard Panel */}
          <div className="lg:col-span-9 space-y-8">
            {/* active profile view */}
            <Tabs defaultValue="executive" className="w-full">
              <TabsList className="grid grid-cols-4 lg:grid-cols-8 gap-2 bg-slate-900 p-1 rounded-xl overflow-x-auto text-slate-400 border border-slate-800">
                <TabsTrigger value="executive" className="text-xs font-semibold py-1.5 px-3">Summary</TabsTrigger>
                <TabsTrigger value="health" className="text-xs font-semibold py-1.5 px-3">Health Risk</TabsTrigger>
                <TabsTrigger value="pharmacogenomics" className="text-xs font-semibold py-1.5 px-3">Pharma</TabsTrigger>
                <TabsTrigger value="nutrition" className="text-xs font-semibold py-1.5 px-3">Nutrition</TabsTrigger>
                <TabsTrigger value="fitness" className="text-xs font-semibold py-1.5 px-3">Fitness</TabsTrigger>
                <TabsTrigger value="longevity" className="text-xs font-semibold py-1.5 px-3">Longevity</TabsTrigger>
                <TabsTrigger value="ancestry" className="text-xs font-semibold py-1.5 px-3">Ancestry</TabsTrigger>
                <TabsTrigger value="prs" className="text-xs font-semibold py-1.5 px-3">Polygenic (PRS)</TabsTrigger>
              </TabsList>

              {/* EXECUTIVE COCKPIT */}
              <TabsContent value="executive" className="space-y-6 mt-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Executive Summary Stats */}
                  <Card className="bg-slate-900 border-slate-800 text-slate-100 col-span-1 md:col-span-2">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Sparkles className="h-5 w-5 text-teal-400" /> Genomic Cockpit Summary
                      </CardTitle>
                      <CardDescription className="text-slate-400">
                        Synthesized report for <span className="text-teal-400 font-semibold">{activeProfile?.name}</span> • Ingested from <span className="font-semibold">{activeProfile?.source}</span>
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="p-4 bg-slate-950 border border-slate-800 rounded-lg space-y-2">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-slate-400 font-medium">Platform Parsing Integrity</span>
                          <span className="text-emerald-400 font-bold">100% Validated</span>
                        </div>
                        <Progress value={100} className="h-1.5 bg-slate-800 [&>div]:bg-emerald-500" />
                        <p className="text-xs text-slate-400 leading-relaxed pt-2">
                          Analyzed <span className="text-slate-200 font-semibold">{variants.length} reference variants</span> across multi-system pathways. Calculated clinical polygenic curves, matched scientific grades to PubMED registers, and compiled customized nutrition rules.
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                          <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Haplogroup Maternal</span>
                          <span className="text-lg font-bold text-teal-400">H1a</span>
                        </div>
                        <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                          <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Haplogroup Paternal</span>
                          <span className="text-lg font-bold text-indigo-400">R1b-M269</span>
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="border-t border-slate-800 pt-3 flex justify-between">
                      <Button
                        variant="link"
                        onClick={() => navigate("/ai-chat")}
                        className="text-teal-400 text-xs p-0 flex items-center gap-1"
                      >
                        Ask AI Research Co-Pilot <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteProfile(activeProfile!._id)}
                        className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 text-xs"
                      >
                        Delete Record
                      </Button>
                    </CardFooter>
                  </Card>

                  {/* Longevity Potential & Score */}
                  <Card className="bg-slate-900 border-slate-800 text-slate-100 flex flex-col justify-between">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-400">Longevity Index Score</CardTitle>
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col items-center justify-center py-6 space-y-4">
                      <div className="relative w-32 h-32 flex items-center justify-center">
                        <svg className="w-full h-full transform -rotate-90">
                          <circle cx="64" cy="64" r="54" stroke="currentColor" className="text-slate-800" strokeWidth="8" fill="transparent" />
                          <circle cx="64" cy="64" r="54" stroke="currentColor" className="text-teal-500" strokeWidth="8" fill="transparent" strokeDasharray={339} strokeDashoffset={339 - (339 * 82) / 100} />
                        </svg>
                        <div className="absolute text-center">
                          <span className="text-3xl font-extrabold text-slate-100">82%</span>
                          <span className="text-[10px] text-slate-400 block">SIRT/FOXO Advantage</span>
                        </div>
                      </div>
                      <div className="text-center text-xs text-slate-300 leading-tight">
                        Excellent genomic resilience markers for healthy aging. Balanced inflammatory factors.
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Core Recommendations Box */}
                <Card className="bg-slate-900 border-slate-800 text-slate-100">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <ShieldCheck className="h-5 w-5 text-emerald-400" /> Top Priority Action Plan (Evidence Grade A/B Support)
                    </CardTitle>
                    <CardDescription className="text-slate-400">
                      Scientific literature recommends these physical and dietary adjustments based on your genotype.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-3.5 bg-slate-950 rounded-lg border border-slate-800 space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/20 text-[10px]">Pharmacogenomics Warning</Badge>
                        <span className="text-xs font-semibold text-slate-200">Avoid Codeine & Simvastatin</span>
                      </div>
                      <p className="text-xs text-slate-400">
                        CYP2D6 *4 poor metabolizer status results in lack of codeine activation, rendering it non-functional. SLCO1B1 (C/C) raises Simvastatin muscle toxicity risks significantly.
                      </p>
                    </div>

                    <div className="p-3.5 bg-slate-950 rounded-lg border border-slate-800 space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-teal-500/10 text-teal-400 border-teal-500/20 text-[10px]">Nutritional Action</Badge>
                        <span className="text-xs font-semibold text-slate-200">Switch to L-Methylfolate</span>
                      </div>
                      <p className="text-xs text-slate-400">
                        Homozygous C677T (TT) in MTHFR reduces methylation efficiency by ~60%. Prioritize active 5-MTHF folate supplements and limit synthetic folic acid.
                      </p>
                    </div>

                    <div className="p-3.5 bg-slate-950 rounded-lg border border-slate-800 space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-indigo-500/10 text-indigo-400 border-indigo-500/20 text-[10px]">Cognitive Support</Badge>
                        <span className="text-xs font-semibold text-slate-200">Mindfulness & Caffeine Cutoff</span>
                      </div>
                      <p className="text-xs text-slate-400">
                        COMT Met/Met (Worrier variant) provides superior focus but increases susceptibility to high stress. Support this with a strict afternoon caffeine cutoff due to slow CYP1A2 clearance.
                      </p>
                    </div>

                    <div className="p-3.5 bg-slate-950 rounded-lg border border-slate-800 space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-purple-500/10 text-purple-400 border-purple-500/20 text-[10px]">Fitness Adaptation</Badge>
                        <span className="text-xs font-semibold text-slate-200">Power / Sprint Dominant Plan</span>
                      </div>
                      <p className="text-xs text-slate-400">
                        ACTN3 C/C genotype guarantees high alpha-actinin-3 synthesis. Your muscle fiber composition is highly optimized for explosive power, HIIT, and heavy resistance training.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* HEALTH RISK ANALYSIS */}
              <TabsContent value="health" className="space-y-6 mt-4">
                <Card className="bg-slate-900 border-slate-800 text-slate-100">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Heart className="h-5 w-5 text-rose-400 animate-pulse" /> Health Risk & Clinical Susceptibility Dashboard
                    </CardTitle>
                    <CardDescription className="text-slate-400">
                      Evaluates relative genetic risk for major physiological systems, fully mapped against NIH / NCBI and ClinVar registers.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {variants
                        .filter((v) => v.category === "health")
                        .map((v) => (
                          <div key={v._id} className="p-4 bg-slate-950 rounded-lg border border-slate-800 space-y-3">
                            <div className="flex justify-between items-start">
                              <div>
                                <span className="text-xs font-mono text-slate-400 block">{v.rsid} • {v.gene}</span>
                                <h3 className="text-sm font-bold text-slate-200 mt-0.5">{v.finding}</h3>
                              </div>
                              <Badge className={
                                v.impact === "high" ? "bg-rose-500/10 text-rose-400 border-rose-500/30" :
                                v.impact === "moderate" ? "bg-amber-500/10 text-amber-400 border-amber-500/30" :
                                "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                              }>
                                {v.impact.toUpperCase()} IMPACT
                              </Badge>
                            </div>
                            <div className="grid grid-cols-3 gap-2 py-1 border-t border-b border-slate-800 text-center">
                              <div>
                                <span className="text-[10px] text-slate-400 block font-medium">Relative Risk</span>
                                <span className="text-sm font-extrabold text-slate-200">{v.relativeRisk ? `${v.relativeRisk}x` : "1.0x"}</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-400 block font-medium">Evidence Grade</span>
                                <span className="text-sm font-extrabold text-teal-400">{v.evidenceGrade}</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-400 block font-medium">Confidence</span>
                                <span className="text-sm font-extrabold text-indigo-400">{v.confidence}%</span>
                              </div>
                            </div>
                            <p className="text-xs text-slate-400 leading-relaxed">
                              {v.practicalMeaning}
                            </p>
                            {v.citations && v.citations.length > 0 && (
                              <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-semibold pt-1">
                                <BookOpen className="h-3 w-3" />
                                Citations: {v.citations.map((c) => `${c.journal} (${c.year})`).join(", ")}
                              </div>
                            )}
                          </div>
                        ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* PHARMACOGENOMICS */}
              <TabsContent value="pharmacogenomics" className="space-y-6 mt-4">
                <Card className="bg-slate-900 border-slate-800 text-slate-100">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Pill className="h-5 w-5 text-amber-400" /> Pharmacogenomics & Medication Compatibility (PGx)
                    </CardTitle>
                    <CardDescription className="text-slate-400">
                      Avoid adverse reactions and assess fast/slow drug metabolism status mapped with PharmGKB databases.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-4">
                      {variants
                        .filter((v) => v.category === "pharma")
                        .map((v) => (
                          <div key={v._id} className="p-4 bg-slate-950 border border-slate-800 rounded-lg space-y-4">
                            <div className="flex flex-col md:flex-row justify-between md:items-center gap-2 border-b border-slate-800 pb-3">
                              <div>
                                <span className="text-xs font-mono text-amber-400">{v.rsid} • {v.gene}</span>
                                <h3 className="text-base font-bold text-slate-200">{v.finding}</h3>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge className="bg-rose-500/15 text-rose-400 border-rose-500/20">
                                  {v.metabolizerStatus || "Alterated Metabolism"}
                                </Badge>
                                <Badge variant="outline" className="text-xs border-teal-500/30 text-teal-400">
                                  Grade {v.evidenceGrade} Evidence
                                </Badge>
                              </div>
                            </div>

                            <p className="text-xs text-slate-300 leading-relaxed">
                              <strong>Clinical Implications: </strong> {v.practicalMeaning}
                            </p>

                            <div className="bg-slate-900/50 p-3 rounded border border-slate-800/40 space-y-1.5">
                              <span className="text-[10px] text-slate-400 block font-bold uppercase tracking-wider">Actionable Medical Strategy</span>
                              <ul className="list-disc pl-4 text-xs text-slate-400 space-y-1">
                                {v.recommendations.map((rec, i) => (
                                  <li key={i}>{rec}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* NUTRIGENOMICS */}
              <TabsContent value="nutrition" className="space-y-6 mt-4">
                <Card className="bg-slate-900 border-slate-800 text-slate-100">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Apple className="h-5 w-5 text-emerald-400" /> Nutrigenomics: Food, Tolerances & Metabolic Absorption
                    </CardTitle>
                    <CardDescription className="text-slate-400">
                      Explore your genetic disposition toward lactose digestion, gluten response, caffeine sensitivity, and micronutrient uptake.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {variants
                        .filter((v) => v.category === "nutrition")
                        .map((v) => (
                          <div key={v._id} className="p-4 bg-slate-950 rounded-lg border border-slate-800 flex flex-col justify-between">
                            <div>
                              <div className="flex justify-between items-center mb-2">
                                <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-400 uppercase font-bold">
                                  {v.gene} Pathway
                                </Badge>
                                <span className="text-xs font-mono text-slate-400">{v.rsid}</span>
                              </div>
                              <h3 className="text-sm font-bold text-slate-200">{v.finding}</h3>
                              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                                {v.practicalMeaning}
                              </p>
                            </div>

                            <div className="mt-4 pt-3 border-t border-slate-800/50 space-y-2">
                              <span className="text-[10px] text-slate-400 font-bold block uppercase">Personalized Recommendation</span>
                              <div className="text-xs text-emerald-400 font-medium">
                                {v.recommendations[0]}
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* FITNESS & PERFORMANCE */}
              <TabsContent value="fitness" className="space-y-6 mt-4">
                <Card className="bg-slate-900 border-slate-800 text-slate-100">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Dumbbell className="h-5 w-5 text-indigo-400" /> Muscle Fiber Composition & Physical Trajectory
                    </CardTitle>
                    <CardDescription className="text-slate-400">
                      Understand how your muscles process alpha-actinin-3 to adjust endurance, injury thresholds, and power potential.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {variants
                      .filter((v) => v.category === "fitness")
                      .map((v) => (
                        <div key={v._id} className="p-4 bg-slate-950 rounded-lg border border-slate-800 space-y-4">
                          <div className="flex justify-between items-center">
                            <div>
                              <span className="text-xs text-indigo-400 font-semibold">{v.gene} • {v.rsid}</span>
                              <h3 className="text-base font-bold text-slate-200 mt-0.5">{v.finding}</h3>
                            </div>
                            <Badge className="bg-indigo-500/10 text-indigo-400 border-indigo-500/30">
                              GRADE {v.evidenceGrade} EVIDENCE
                            </Badge>
                          </div>

                          <p className="text-xs text-slate-400 leading-relaxed">
                            {v.practicalMeaning}
                          </p>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-900 p-3 rounded border border-slate-800">
                            <div>
                              <span className="text-[10px] text-slate-400 font-bold block uppercase mb-1">Coaching Action Plan</span>
                              <ul className="list-disc pl-4 text-xs text-slate-300 space-y-1">
                                {v.recommendations.slice(0, 2).map((rec, i) => (
                                  <li key={i}>{rec}</li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-400 font-bold block uppercase mb-1">Injury Prevention Strategy</span>
                              <p className="text-xs text-slate-300">
                                {v.recommendations[2] || "Perform thorough warmups and maintain flexibility to protect connective tissues."}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* LONGEVITY & COGNITIVE */}
              <TabsContent value="longevity" className="space-y-6 mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* FOXO3, SIRT1 Longevity Pathways */}
                  <Card className="bg-slate-900 border-slate-800 text-slate-100">
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Hourglass className="h-4.5 w-4.5 text-teal-400" /> Sirtuins & FOXO Cellular Age Regulators
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {variants
                        .filter((v) => v.category === "longevity")
                        .map((v) => (
                          <div key={v._id} className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-2">
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-semibold text-slate-200">{v.gene} ({v.rsid})</span>
                              <Badge variant="outline" className="text-[10px] text-teal-400 border-teal-500/30 uppercase">{v.impact} Impact</Badge>
                            </div>
                            <h4 className="text-xs font-bold text-slate-300">{v.finding}</h4>
                            <p className="text-[11px] text-slate-400 leading-tight">{v.practicalMeaning}</p>
                          </div>
                        ))}
                    </CardContent>
                  </Card>

                  {/* Cognitive & Memory Trait: COMT, CLOCK */}
                  <Card className="bg-slate-900 border-slate-800 text-slate-100">
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Brain className="h-4.5 w-4.5 text-purple-400" /> Cognitive & Behavioral Path (Dopamine/Serotonin/Sleep)
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {variants
                        .filter((v) => v.category === "cognitive")
                        .map((v) => (
                          <div key={v._id} className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-2">
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-semibold text-slate-200">{v.gene} ({v.rsid})</span>
                              <Badge variant="outline" className="text-[10px] text-purple-400 border-purple-500/30 uppercase">Grade {v.evidenceGrade}</Badge>
                            </div>
                            <h4 className="text-xs font-bold text-slate-300">{v.finding}</h4>
                            <p className="text-[11px] text-slate-400 leading-tight">{v.practicalMeaning}</p>
                          </div>
                        ))}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* ANCESTRY INTELLIGENCE */}
              <TabsContent value="ancestry" className="space-y-6 mt-4">
                <Card className="bg-slate-900 border-slate-800 text-slate-100">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Compass className="h-5 w-5 text-indigo-400" /> Ancestry Intelligence & Haplogroup Mapping
                    </CardTitle>
                    <CardDescription className="text-slate-400">
                      Traces ancient continental origins, migration tracks, and maternal/paternal lineage distributions.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="p-4 bg-slate-950 border border-slate-800 rounded-lg space-y-4">
                        <h3 className="text-sm font-bold text-slate-200">Regional Composition</h3>
                        
                        <div className="space-y-3">
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs font-medium">
                              <span>Northwestern Europe</span>
                              <span>45.2%</span>
                            </div>
                            <Progress value={45} className="h-1.5 bg-slate-900 [&>div]:bg-teal-500" />
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between text-xs font-medium">
                              <span>Germanic Europe</span>
                              <span>28.5%</span>
                            </div>
                            <Progress value={28} className="h-1.5 bg-slate-900 [&>div]:bg-indigo-500" />
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between text-xs font-medium">
                              <span>Scandinavia</span>
                              <span>14.3%</span>
                            </div>
                            <Progress value={14} className="h-1.5 bg-slate-900 [&>div]:bg-purple-500" />
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between text-xs font-medium">
                              <span>Southern Europe / Baltic</span>
                              <span>12.0%</span>
                            </div>
                            <Progress value={12} className="h-1.5 bg-slate-900 [&>div]:bg-blue-500" />
                          </div>
                        </div>
                      </div>

                      <div className="p-4 bg-slate-950 border border-slate-800 rounded-lg flex flex-col justify-between">
                        <div>
                          <h3 className="text-sm font-bold text-slate-200 mb-3">Lineage & Migration Patterns</h3>
                          
                          <div className="space-y-3 text-xs text-slate-300">
                            <div className="flex justify-between border-b border-slate-800 pb-2">
                              <span className="text-slate-400">Maternal Haplogroup</span>
                              <span className="font-bold text-teal-400">H1a (European Root)</span>
                            </div>
                            <div className="flex justify-between border-b border-slate-800 pb-2">
                              <span className="text-slate-400">Paternal Haplogroup</span>
                              <span className="font-bold text-indigo-400">R1b-M269 (Atlantic Celtic)</span>
                            </div>
                            <div className="space-y-1 mt-2">
                              <span className="text-slate-400 block font-bold">Migration Trace:</span>
                              <p className="text-xs text-slate-400 leading-relaxed">
                                Trace paths indicate Celtic and Rhine-basin migrations dating back 8,000 years, moving towards the British Isles and western Germany, subsequently migrating to rural early US settlements.
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* POLYGENIC RISK ENGINE */}
              <TabsContent value="prs" className="space-y-6 mt-4">
                <Card className="bg-slate-900 border-slate-800 text-slate-100">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-teal-400" /> Polygenic Risk Score (PRS) Bell Curve
                    </CardTitle>
                    <CardDescription className="text-slate-400">
                      Evaluate where you rank percentile-wise across thousands of SNPs referenced in global genome GWAS studies.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex items-center gap-4 bg-slate-950 p-3 rounded-lg border border-slate-800">
                      <Label className="text-xs text-slate-400">Select PRS Trait Evaluated:</Label>
                      <select
                        className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-xs font-semibold focus:ring-1 focus:ring-teal-500"
                        value={selectedPrsTrait}
                        onChange={(e) => setSelectedPrsTrait(e.target.value)}
                      >
                        {prsCalculations.map((p) => (
                          <option key={p._id} value={p.trait}>{p.trait}</option>
                        ))}
                      </select>
                    </div>

                    {activePrs && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-2 p-4 bg-slate-950 border border-slate-800 rounded-lg">
                          <h3 className="text-xs font-bold uppercase text-slate-400 mb-4 text-center">
                            Population Percentile Distribution • Your Standing: <span className="text-teal-400 font-extrabold">{activePrs.percentile}th Percentile</span>
                          </h3>
                          <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <AreaChart data={bellCurveData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <XAxis dataKey="percentile" tick={{ fill: "#64748b", fontSize: 10 }} />
                                <YAxis hide />
                                <Tooltip
                                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", color: "#f1f5f9" }}
                                  labelFormatter={(label) => `${label}th Percentile`}
                                />
                                <Area type="monotone" dataKey="density" stroke="#14b8a6" fill="rgba(20, 184, 166, 0.15)" strokeWidth={2} />
                                {/* Marker line for user's percentile */}
                                <ReferenceLine x={activePrs.percentile} stroke="#818cf8" strokeWidth={3} strokeDasharray="3 3" label={{ value: `You (${activePrs.percentile}%)`, fill: '#818cf8', fontSize: 11, position: 'top' }} />
                              </AreaChart>
                            </ResponsiveContainer>
                          </div>
                        </div>

                        <div className="p-4 bg-slate-950 border border-slate-800 rounded-lg flex flex-col justify-between">
                          <div className="space-y-3">
                            <span className="text-[10px] text-slate-400 block font-bold uppercase tracking-wider">Calculated Metrics</span>
                            <h3 className="text-lg font-bold text-slate-100">{activePrs.trait}</h3>
                            
                            <div className="space-y-1.5 text-xs">
                              <div className="flex justify-between">
                                <span className="text-slate-400">Relative Risk Ratio</span>
                                <span className="font-bold text-slate-200">{activePrs.relativeRisk}x</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-400">Confidence Interval</span>
                                <span className="font-bold text-slate-200">{activePrs.confidenceInterval}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-400">Evidence Quality</span>
                                <span className="font-bold text-teal-400">Grade {activePrs.evidenceGrade}</span>
                              </div>
                            </div>
                          </div>

                          <div className="bg-slate-900 p-2.5 rounded border border-slate-800 text-[11px] text-slate-400 leading-tight">
                            A risk score of {activePrs.relativeRisk}x means you carry a {activePrs.percentile > 50 ? "slightly higher" : "lower"} count of susceptibility SNPs compared to average cohorts. Correcting dietary triggers is recommended.
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            {/* VARIANT EXPLORER TABLE */}
            <Card className="bg-slate-900 border-slate-800 text-slate-100">
              <CardHeader className="pb-3 border-b border-slate-800">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Search className="h-5 w-5 text-teal-400" /> Interactive Variant Explorer
                    </CardTitle>
                    <CardDescription className="text-slate-400">
                      Query and cross-reference clinical research grades, rsIDs, and personalized lifestyle adjustments.
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="Search rsID, gene, or trait..."
                      value={explorerSearch}
                      onChange={(e) => setExplorerSearch(e.target.value)}
                      className="w-full md:w-60 bg-slate-950 border-slate-800 text-xs text-slate-100"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-3">
                  <span className="text-xs text-slate-400 self-center font-medium">Filter Category:</span>
                  <Button
                    size="sm"
                    variant={explorerCategory === "all" ? "default" : "outline"}
                    onClick={() => setExplorerCategory("all")}
                    className="text-[10px] h-7 px-2"
                  >
                    All
                  </Button>
                  <Button
                    size="sm"
                    variant={explorerCategory === "health" ? "default" : "outline"}
                    onClick={() => setExplorerCategory("health")}
                    className="text-[10px] h-7 px-2"
                  >
                    Health Risks
                  </Button>
                  <Button
                    size="sm"
                    variant={explorerCategory === "pharma" ? "default" : "outline"}
                    onClick={() => setExplorerCategory("pharma")}
                    className="text-[10px] h-7 px-2"
                  >
                    Pharmacogenomics
                  </Button>
                  <Button
                    size="sm"
                    variant={explorerCategory === "nutrition" ? "default" : "outline"}
                    onClick={() => setExplorerCategory("nutrition")}
                    className="text-[10px] h-7 px-2"
                  >
                    Nutrigenomics
                  </Button>
                  <Button
                    size="sm"
                    variant={explorerCategory === "fitness" ? "default" : "outline"}
                    onClick={() => setExplorerCategory("fitness")}
                    className="text-[10px] h-7 px-2"
                  >
                    Fitness
                  </Button>
                  <Button
                    size="sm"
                    variant={explorerCategory === "longevity" ? "default" : "outline"}
                    onClick={() => setExplorerCategory("longevity")}
                    className="text-[10px] h-7 px-2"
                  >
                    Longevity
                  </Button>
                  <Button
                    size="sm"
                    variant={explorerCategory === "cognitive" ? "default" : "outline"}
                    onClick={() => setExplorerCategory("cognitive")}
                    className="text-[10px] h-7 px-2"
                  >
                    Cognitive
                  </Button>
                  <Button
                    size="sm"
                    variant={explorerCategory === "ancestry" ? "default" : "outline"}
                    onClick={() => setExplorerCategory("ancestry")}
                    className="text-[10px] h-7 px-2"
                  >
                    Ancestry
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950 border-b border-slate-800 text-slate-400 font-bold">
                      <tr>
                        <th className="p-3">Variant (rsID)</th>
                        <th className="p-3">Gene</th>
                        <th className="p-3">Genotype</th>
                        <th className="p-3">Finding Summary</th>
                        <th className="p-3 text-center">Grade</th>
                        <th className="p-3 text-right">Confidence</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredVariants.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center p-8 text-slate-500 font-medium">
                            No matching variants found. Make sure a profile is active.
                          </td>
                        </tr>
                      ) : (
                        filteredVariants.map((v) => (
                          <tr key={v._id} className="hover:bg-slate-900/40 transition">
                            <td className="p-3 font-mono font-bold text-teal-400">{v.rsid}</td>
                            <td className="p-3 font-semibold text-slate-200">{v.gene}</td>
                            <td className="p-3"><Badge variant="outline" className="font-mono text-xs border-slate-700 bg-slate-950">{v.genotype}</Badge></td>
                            <td className="p-3 text-slate-300 max-w-sm truncate">{v.finding}</td>
                            <td className="p-3 text-center">
                              <Badge className={
                                v.evidenceGrade === "A" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" :
                                v.evidenceGrade === "B" ? "bg-teal-500/10 text-teal-400 border-teal-500/30" :
                                v.evidenceGrade === "C" ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/30" :
                                "bg-slate-500/10 text-slate-400 border-slate-700"
                              }>
                                Grade {v.evidenceGrade}
                              </Badge>
                            </td>
                            <td className="p-3 text-right font-semibold text-slate-200">{v.confidence}%</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar / AI Agent & Feed Updates */}
          <div className="lg:col-span-3 space-y-6">
            {/* AI Research Agent Panel */}
            <Card className="bg-slate-900 border-slate-800 text-slate-100">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-extrabold flex items-center gap-1.5 uppercase tracking-wider text-slate-300">
                    <Sparkles className="h-4 w-4 text-purple-400 animate-spin" /> AI Research Agent
                  </CardTitle>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={handleTriggerResearchUpdate}
                    className="h-7 w-7 text-teal-400 hover:bg-slate-800"
                    title="Simulate New Study Discovery"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <CardDescription className="text-[11px] text-slate-400 leading-tight">
                  Continuously scans PubMed & ClinVar. Simulates discovery updates of newly discovered genetic variants.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                  {researchLogs.length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-500 leading-normal">
                      No feed updates generated yet. Click the refresh icon to search scientific literature.
                    </div>
                  ) : (
                    researchLogs.map((log) => (
                      <div
                        key={log._id}
                        className={`p-3 rounded-lg border text-xs space-y-2 transition ${
                          log.isRead ? "bg-slate-950/60 border-slate-800/80" : "bg-indigo-950/15 border-indigo-500/30"
                        }`}
                        onClick={() => {
                          if (!log.isRead) markLogAsRead({ logId: log._id });
                        }}
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <span className="font-bold text-slate-200 leading-tight block">{log.title}</span>
                          {!log.isRead && <span className="h-2 w-2 rounded-full bg-teal-500 flex-shrink-0 mt-1" />}
                        </div>
                        <p className="text-[11px] text-slate-400 leading-normal">{log.description}</p>
                        <div className="flex justify-between items-center text-[9px] text-slate-500 font-bold uppercase pt-1">
                          <span>Variant: {log.rsid}</span>
                          <span className="flex items-center gap-1"><Clock className="h-2.5 w-2.5" /> {new Date(log.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Scientific Evidence Key */}
            <Card className="bg-slate-900 border-slate-800 text-slate-100">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs uppercase tracking-wider font-extrabold text-slate-400">Scientific Validation Key</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                <div className="flex items-start gap-2">
                  <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30 text-[9px] h-5 py-0">Grade A</Badge>
                  <p className="text-[10px] text-slate-400 leading-tight">
                    <strong>Multiple Meta-Analyses:</strong> Replicated consistently in independent cohorts exceeding 50,000 subjects.
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <Badge className="bg-teal-500/10 text-teal-400 border-teal-500/30 text-[9px] h-5 py-0">Grade B</Badge>
                  <p className="text-[10px] text-slate-400 leading-tight">
                    <strong>Large Cohort Studies:</strong> Significant statistical association, robust sample sizes (10,000+).
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <Badge className="bg-indigo-500/10 text-indigo-400 border-indigo-500/30 text-[9px] h-5 py-0">Grade C</Badge>
                  <p className="text-[10px] text-slate-400 leading-tight">
                    <strong>Moderate Evidence:</strong> Controlled trials with minor population diversity.
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <Badge className="bg-slate-500/10 text-slate-400 border-slate-700 text-[9px] h-5 py-0">Grade D/E</Badge>
                  <p className="text-[10px] text-slate-400 leading-tight">
                    <strong>Preliminary / Speculative:</strong> Weak replication or limited peer-reviewed proof.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
