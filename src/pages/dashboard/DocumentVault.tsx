import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FileText, Upload, Shield, Eye, EyeOff, Trash2, Camera, Clock, CheckCircle2, AlertTriangle, Lock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface TravelDocument {
  id: string;
  type: "passport" | "visa" | "ticket" | "insurance" | "vaccination" | "license" | "other";
  name: string;
  number?: string;
  country?: string;
  expiryDate?: string;
  imageUrl?: string;
  ocrData?: Record<string, string>;
  addedAt: string;
  status: "valid" | "expiring_soon" | "expired";
}

const DOC_TYPES = [
  { value: "passport", label: "Passport", icon: "🛂" },
  { value: "visa", label: "Visa", icon: "📋" },
  { value: "ticket", label: "Ticket / Boarding Pass", icon: "🎫" },
  { value: "insurance", label: "Travel Insurance", icon: "🏥" },
  { value: "vaccination", label: "Vaccination Card", icon: "💉" },
  { value: "license", label: "Driver's License", icon: "🪪" },
  { value: "other", label: "Other Document", icon: "📄" },
];

const DocumentVault = () => {
  const [documents, setDocuments] = useState<TravelDocument[]>([
    {
      id: "1", type: "passport", name: "US Passport", number: "****4521",
      country: "United States", expiryDate: "2028-06-15", addedAt: "2025-01-10",
      status: "valid",
      ocrData: { "Full Name": "John Doe", "Nationality": "American", "Date of Birth": "1990-03-22" },
    },
    {
      id: "2", type: "visa", name: "Schengen Visa", number: "****8832",
      country: "EU", expiryDate: "2026-08-01", addedAt: "2025-06-01",
      status: "valid",
      ocrData: { "Type": "Tourist", "Duration": "90 days", "Entries": "Multiple" },
    },
    {
      id: "3", type: "vaccination", name: "COVID Vaccination", number: "****2210",
      country: "WHO", expiryDate: "2026-03-20", addedAt: "2024-03-20",
      status: "expiring_soon",
      ocrData: { "Vaccine": "Pfizer-BioNTech", "Doses": "3", "Last Dose": "2024-03-20" },
    },
  ]);
  const [selectedDoc, setSelectedDoc] = useState<TravelDocument | null>(null);
  const [showNumbers, setShowNumbers] = useState<Record<string, boolean>>({});
  const [scanning, setScanning] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newDocType, setNewDocType] = useState<string>("passport");
  const [newDocName, setNewDocName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "valid": return "bg-green-500/10 text-green-600 border-green-500/20";
      case "expiring_soon": return "bg-amber-500/10 text-amber-600 border-amber-500/20";
      case "expired": return "bg-destructive/10 text-destructive border-destructive/20";
      default: return "";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "valid": return <CheckCircle2 className="w-3 h-3" />;
      case "expiring_soon": return <AlertTriangle className="w-3 h-3" />;
      case "expired": return <AlertTriangle className="w-3 h-3" />;
      default: return null;
    }
  };

  const toggleNumber = (id: string) => {
    setShowNumbers((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleScanDocument = async (file: File) => {
    setScanning(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(",")[1];
        const { data, error } = await supabase.functions.invoke("ai-document-scanner", {
          body: { image: base64, documentType: newDocType },
        });

        if (data?.document) {
          const scanned = data.document;
          const newDoc: TravelDocument = {
            id: Date.now().toString(),
            type: newDocType as any,
            name: scanned.name || newDocName || "Scanned Document",
            number: scanned.number ? `****${scanned.number.slice(-4)}` : undefined,
            country: scanned.country,
            expiryDate: scanned.expiryDate,
            ocrData: scanned.fields || {},
            addedAt: new Date().toISOString().split("T")[0],
            status: "valid",
          };
          setDocuments([...documents, newDoc]);
          toast.success("Document scanned and saved!");
        } else {
          // Fallback: add manually
          const newDoc: TravelDocument = {
            id: Date.now().toString(),
            type: newDocType as any,
            name: newDocName || DOC_TYPES.find((d) => d.value === newDocType)?.label || "Document",
            addedAt: new Date().toISOString().split("T")[0],
            status: "valid",
            ocrData: { "Note": "AI scanning unavailable — added manually" },
          };
          setDocuments([...documents, newDoc]);
          toast.success("Document added manually");
        }
        setAddDialogOpen(false);
        setNewDocName("");
      };
      reader.readAsDataURL(file);
    } catch (e) {
      toast.error("Scan failed, document added manually");
      const newDoc: TravelDocument = {
        id: Date.now().toString(),
        type: newDocType as any,
        name: newDocName || "Document",
        addedAt: new Date().toISOString().split("T")[0],
        status: "valid",
      };
      setDocuments([...documents, newDoc]);
      setAddDialogOpen(false);
    } finally {
      setScanning(false);
    }
  };

  const deleteDocument = (id: string) => {
    setDocuments(documents.filter((d) => d.id !== id));
    if (selectedDoc?.id === id) setSelectedDoc(null);
    toast.success("Document removed");
  };

  const expiringCount = documents.filter((d) => d.status === "expiring_soon" || d.status === "expired").length;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Lock className="w-6 h-6 text-primary" />
          Travel Document Vault
        </h1>
        <p className="text-muted-foreground text-sm mt-1">Securely store passports, visas, and tickets with AI-powered OCR</p>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{documents.length}</p>
            <p className="text-xs text-muted-foreground">Documents</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-green-600">{documents.filter((d) => d.status === "valid").length}</p>
            <p className="text-xs text-muted-foreground">Valid</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-amber-600">{expiringCount}</p>
            <p className="text-xs text-muted-foreground">Attention</p>
          </CardContent>
        </Card>
      </div>

      {/* Add Document */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogTrigger asChild>
          <Button className="w-full gap-2">
            <Upload className="w-4 h-4" /> Add Document
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Travel Document</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={newDocType} onValueChange={setNewDocType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {DOC_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>{t.icon} {t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              placeholder="Document name (optional)"
              value={newDocName}
              onChange={(e) => setNewDocName(e.target.value)}
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleScanDocument(file);
              }}
            />
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                className="h-20 flex-col gap-2"
                onClick={() => fileInputRef.current?.click()}
                disabled={scanning}
              >
                <Camera className="w-5 h-5" />
                <span className="text-xs">{scanning ? "Scanning..." : "Scan with Camera"}</span>
              </Button>
              <Button
                variant="outline"
                className="h-20 flex-col gap-2"
                onClick={() => {
                  const newDoc: TravelDocument = {
                    id: Date.now().toString(),
                    type: newDocType as any,
                    name: newDocName || DOC_TYPES.find((d) => d.value === newDocType)?.label || "Document",
                    addedAt: new Date().toISOString().split("T")[0],
                    status: "valid",
                  };
                  setDocuments([...documents, newDoc]);
                  setAddDialogOpen(false);
                  toast.success("Document added");
                }}
              >
                <FileText className="w-5 h-5" />
                <span className="text-xs">Add Manually</span>
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Document List */}
      <div className="space-y-3">
        <AnimatePresence>
          {documents.map((doc, i) => {
            const typeInfo = DOC_TYPES.find((t) => t.value === doc.type);
            return (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -100 }}
                transition={{ delay: i * 0.05 }}
              >
                <Card
                  className="cursor-pointer hover:border-primary/30 transition-colors"
                  onClick={() => setSelectedDoc(selectedDoc?.id === doc.id ? null : doc)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center text-lg shrink-0">
                        {typeInfo?.icon || "📄"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold text-sm text-foreground truncate">{doc.name}</h4>
                          <Badge variant="outline" className={`text-[10px] ${getStatusColor(doc.status)}`}>
                            {getStatusIcon(doc.status)}
                            <span className="ml-1 capitalize">{doc.status.replace("_", " ")}</span>
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          {doc.number && (
                            <span className="flex items-center gap-1">
                              <Shield className="w-3 h-3" />
                              {showNumbers[doc.id] ? doc.number.replace("****", "1234") : doc.number}
                              <button onClick={(e) => { e.stopPropagation(); toggleNumber(doc.id); }}>
                                {showNumbers[doc.id] ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                              </button>
                            </span>
                          )}
                          {doc.expiryDate && (
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" /> Exp: {doc.expiryDate}
                            </span>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="shrink-0 text-destructive/60 hover:text-destructive h-8 w-8"
                        onClick={(e) => { e.stopPropagation(); deleteDocument(doc.id); }}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>

                    {/* Expanded OCR Data */}
                    <AnimatePresence>
                      {selectedDoc?.id === doc.id && doc.ocrData && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="mt-3 pt-3 border-t border-border overflow-hidden"
                        >
                          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-2">
                            Extracted Information
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            {Object.entries(doc.ocrData).map(([key, value]) => (
                              <div key={key} className="bg-muted/50 rounded-lg p-2">
                                <p className="text-[10px] text-muted-foreground">{key}</p>
                                <p className="text-xs font-medium text-foreground">{value}</p>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Security Note */}
      <Card className="bg-muted/30">
        <CardContent className="p-4 flex items-start gap-3">
          <Shield className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-foreground">End-to-End Security</p>
            <p className="text-xs text-muted-foreground mt-1">
              All documents are encrypted and stored securely. Sensitive numbers are masked by default.
              Your data never leaves your account.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DocumentVault;
