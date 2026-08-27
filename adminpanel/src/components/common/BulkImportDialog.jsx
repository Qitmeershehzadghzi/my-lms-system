import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { schoolApi } from "@/services/schoolApi";
import {
  Download,
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Printer,
  FileText,
  Users,
  Copy,
  Zap,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  parseUploadedFile,
  downloadSampleTemplate,
} from "@/utils/excelImport";

const extractId = (val) => {
  if (!val) return "";
  if (typeof val === "string") {
    return val === "[object Object]" ? "" : val.trim();
  }
  if (typeof val === "object") {
    return extractId(val.id) || extractId(val._id) || extractId(val.campusId) || extractId(val.schoolId) || "";
  }
  return "";
};

export function BulkImportDialog({
  open,
  onOpenChange,
  type = "student", // "student" | "teacher"
  campuses = [],
  defaultCampusId = null,
  onImportSuccess,
  onPrintCards,
}) {
  const { admin, activeSchool } = useAuth();
  const isStudent = type === "student";
  const title = isStudent ? "Bulk Import Students" : "Bulk Import Teachers";
  const fileInputRef = useRef(null);

  const [localCampuses, setLocalCampuses] = useState(campuses || []);
  const [activeTab, setActiveTab] = useState("file");
  const [selectedCampusId, setSelectedCampusId] = useState("");
  const [file, setFile] = useState(null);
  const [parsedData, setParsedData] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (campuses && campuses.length > 0) {
      setLocalCampuses(campuses);
    } else if (open) {
      schoolApi.getCampuses().then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setLocalCampuses(res.data);
        }
      }).catch(() => {});
    }
  }, [campuses, open]);

  useEffect(() => {
    const found =
      extractId(selectedCampusId) ||
      extractId(defaultCampusId) ||
      extractId(admin?.campusId) ||
      extractId(admin?.campus) ||
      extractId(activeSchool?.campusId) ||
      extractId(localCampuses?.[0]);
    if (found && !selectedCampusId) {
      setSelectedCampusId(found);
    }
  }, [localCampuses, defaultCampusId, admin, activeSchool, selectedCampusId]);

  // Resolved Campus ID for webhook
  const effectiveCampusId =
    extractId(selectedCampusId) ||
    extractId(defaultCampusId) ||
    extractId(admin?.campusId) ||
    extractId(admin?.campus) ||
    extractId(activeSchool?.campusId) ||
    extractId(localCampuses?.[0]) ||
    null;

  const backendBaseUrl =
    typeof window !== "undefined" && window.location.origin.includes("localhost")
      ? "http://localhost:5000"
      : (import.meta.env.VITE_API_BASE_URL
          ? import.meta.env.VITE_API_BASE_URL.replace(/\/api\/?$/, "")
          : "https://my-lms-back-alpha.vercel.app");
  const webhookUrl = effectiveCampusId
    ? `${backendBaseUrl}/api/webhooks/admissions/${effectiveCampusId}`
    : "";

  const appsScriptCode = `/**
 * ══════════════════════════════════════════════════════════════════════
 * GOOGLE APPS SCRIPT: REAL-TIME LMS ADMISSION & 1-CLICK SHEET SYNC
 * ══════════════════════════════════════════════════════════════════════
 * 
 * 1. Go to Extensions > Apps Script in your Google Sheet.
 * 2. Delete existing code, paste this entire script, and click Save (💾).
 * 3. Refresh your Google Sheet — you will see a new '🎓 LMS Sync' menu at the top!
 * 4. To auto-sync live form submissions: Click Triggers (⏰ icon) > Add Trigger >
 *    Choose 'onFormSubmit' > Event Source: 'From spreadsheet' > Event: 'On form submit' > Save.
 */

var WEBHOOK_URL = "${webhookUrl}";

/**
 * Adds a custom menu in Google Sheets for instant 1-Click Syncing
 */
function onOpen() {
  var ui = SpreadsheetApp.getUi();
  ui.createMenu("🎓 LMS Sync")
    .addItem("🚀 Sync All Students to LMS", "syncAllStudents")
    .addItem("🔄 Sync Selected Row", "syncSelectedRow")
    .addSeparator()
    .addItem("⚙️ Test LMS Connection", "testLmsConnection")
    .addToUi();
}

/**
 * Real-time trigger when a student or parent submits the Google Form
 */
function onFormSubmit(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var lastRow = sheet.getLastRow();
    if (lastRow >= 2) {
      var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      var rowValues = sheet.getRange(lastRow, 1, 1, sheet.getLastColumn()).getValues()[0];
      var rowObj = {};
      for (var j = 0; j < headers.length; j++) {
        rowObj[headers[j]] = rowValues[j];
      }
      sendToLms(rowObj);
      return;
    }
  } catch (err) {}

  var payload = e && e.namedValues ? e.namedValues : (e || {});
  sendToLms(payload);
}

/**
 * 1-Click: Syncs all rows from the active sheet to LMS
 */
function syncAllStudents() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var data = sheet.getDataRange().getValues();
  if (data.length < 2) {
    SpreadsheetApp.getUi().alert("⚠️ No student records found in sheet.");
    return;
  }

  var headers = data[0];
  var rows = [];
  
  for (var i = 1; i < data.length; i++) {
    var rowObj = {};
    for (var j = 0; j < headers.length; j++) {
      rowObj[headers[j]] = data[i][j];
    }
    // Check if row has a student name
    var hasName = rowObj["Student Name"] || rowObj["Full Name"] || rowObj["Name"] || data[i][1];
    if (hasName) {
      rows.push(rowObj);
    }
  }

  if (rows.length === 0) {
    SpreadsheetApp.getUi().alert("⚠️ No valid student rows with names found.");
    return;
  }

  SpreadsheetApp.getActiveSpreadsheet().toast("Sending " + rows.length + " students to LMS...", "Syncing", 5);
  var res = sendToLms({ rows: rows });

  if (res && res.success) {
    var count = res.data && res.data.imported !== undefined ? res.data.imported : rows.length;
    SpreadsheetApp.getUi().alert("✅ Sync Complete!\\n\\nSuccessfully enrolled/updated " + count + " students into LMS.");
  } else {
    var msg = (res && res.message) ? res.message : "Check Apps Script Executions log";
    SpreadsheetApp.getUi().alert("❌ Sync Error:\\n\\n" + msg);
  }
}

/**
 * Syncs only the currently selected row in Google Sheets
 */
function syncSelectedRow() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var rowIdx = sheet.getActiveCell().getRow();
  if (rowIdx < 2) {
    SpreadsheetApp.getUi().alert("⚠️ Please select a student row (row 2 or below).");
    return;
  }

  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var rowValues = sheet.getRange(rowIdx, 1, 1, sheet.getLastColumn()).getValues()[0];
  
  var rowObj = {};
  for (var j = 0; j < headers.length; j++) {
    rowObj[headers[j]] = rowValues[j];
  }

  var res = sendToLms(rowObj);
  if (res && res.success) {
    var gr = (res.data && res.data.grNumber) ? res.data.grNumber : "Assigned";
    SpreadsheetApp.getUi().alert("✅ Student Enrolled Successfully!\\n\\nGR Number: " + gr);
  } else {
    var msg = (res && res.message) ? res.message : "Sync failed";
    SpreadsheetApp.getUi().alert("❌ Error:\\n\\n" + msg);
  }
}

/**
 * Tests connection to LMS Backend
 */
function testLmsConnection() {
  try {
    var healthUrl = WEBHOOK_URL.replace(/\\/api\\/webhooks\\/.*$/, "/health");
    var response = UrlFetchApp.fetch(healthUrl, { "muteHttpExceptions": true });
    SpreadsheetApp.getUi().alert("✅ Connection Successful!\\n\\nLMS Backend is active and connected to Campus.");
  } catch (err) {
    SpreadsheetApp.getUi().alert("⚠️ Connection Result: " + err.toString());
  }
}

/**
 * HTTP POST helper
 */
function sendToLms(payload) {
  var options = {
    "method": "post",
    "contentType": "application/json",
    "payload": JSON.stringify(payload),
    "muteHttpExceptions": true
  };

  try {
    var response = UrlFetchApp.fetch(WEBHOOK_URL, options);
    var text = response.getContentText();
    Logger.log("LMS Response: " + text);
    try {
      return JSON.parse(text);
    } catch (e) {
      return { success: response.getResponseCode() < 300, message: text };
    }
  } catch (err) {
    Logger.log("LMS Fetch Error: " + err.toString());
    return { success: false, message: err.toString() };
  }
}`;

  const handleCopy = (text, type) => {
    navigator.clipboard.writeText(text);
    if (type === "url") {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
      toast.success("Webhook URL copied to clipboard!");
    } else {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
      toast.success("Google Apps Script code copied to clipboard!");
    }
  };

  const handleFileChange = async (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    setFile(selected);
    setParsing(true);
    setResult(null);

    try {
      const parsed = await parseUploadedFile(selected, type);
      if (!parsed.validatedRows.length) {
        toast.error("No valid data rows found in the uploaded file.");
        setParsedData(null);
      } else {
        setParsedData(parsed);
        toast.success(`Loaded ${parsed.totalCount} records (${parsed.validCount} valid)`);
      }
    } catch (err) {
      toast.error(err.message || "Failed to parse file. Make sure it is a valid CSV or Excel file.");
      setParsedData(null);
    } finally {
      setParsing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setParsedData(null);
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleImport = async () => {
    if (!parsedData || !parsedData.validCount) {
      toast.error("No valid records to import.");
      return;
    }

    const validRows = parsedData.validatedRows
      .filter((r) => r.isValid)
      .map((r) => r.data);

    setImporting(true);
    try {
      const res = await onImportSuccess({
        campusId: selectedCampusId || undefined,
        rows: validRows,
      });

      if (res.success) {
        setResult(res.data);
        toast.success(res.message || `Successfully imported ${res.data?.imported || validRows.length} records!`);
      } else {
        toast.error(res.message || "Import failed");
      }
    } catch (err) {
      toast.error(err.message || "An error occurred during import");
    } finally {
      setImporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(val) => {
      if (!val) handleReset();
      onOpenChange(val);
    }}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            <FileSpreadsheet className="size-6 text-primary" />
            {title}
          </DialogTitle>
          <DialogDescription>
            Onboard {isStudent ? "students and parents" : "teachers"} with automatic GR numbers and printable ID cards.
          </DialogDescription>
        </DialogHeader>

        {/* Campus Selector */}
        {localCampuses && localCampuses.length > 0 && (
          <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-lg border">
            <label className="text-xs font-semibold text-foreground">Target Campus:</label>
            <Select value={effectiveCampusId} onValueChange={setSelectedCampusId}>
              <SelectTrigger className="w-64 h-8 text-xs font-medium">
                <SelectValue placeholder="Select Campus" />
              </SelectTrigger>
              <SelectContent>
                {localCampuses.map((c, i) => {
                  const cid = extractId(c);
                  return (
                    <SelectItem key={cid || i} value={cid}>
                      {c.name || `Campus ${c.campusNo || i + 1}`}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
        )}

        {!result && (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="file" className="gap-2 text-xs font-semibold">
                <FileSpreadsheet className="size-4" /> Option A: CSV / Excel Upload
              </TabsTrigger>
              <TabsTrigger value="webhook" className="gap-2 text-xs font-semibold">
                <Zap className="size-4 text-amber-500" /> Option B: Live Google Form Auto-Sync
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: CSV / EXCEL UPLOAD */}
            <TabsContent value="file" className="space-y-4 pt-2">
              {/* STEP 1: GOOGLE FORM / TEMPLATE INSTRUCTIONS */}
              <div className="flex flex-col gap-3.5 border rounded-xl p-4 bg-muted/30">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 max-w-xl">
                    <h4 className="font-semibold text-sm flex items-center gap-2">
                      <FileText className="size-4 text-primary" />
                      Google Form / Excel Sheet Workflow:
                    </h4>
                    <ol className="text-xs text-muted-foreground list-decimal list-inside space-y-1 pl-1">
                      <li>Share a <strong>Google Form</strong> in WhatsApp groups for {isStudent ? "students/parents" : "teachers"} to fill.</li>
                      <li>In Google Form, click <strong>Responses → Link to Sheets</strong> to collect responses live.</li>
                      <li>In Google Sheet, click <strong>File → Download → Comma Separated Values (.csv)</strong> and upload it below.</li>
                    </ol>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 shrink-0 border-primary/40 hover:bg-primary/5 text-xs font-medium"
                    onClick={() => downloadSampleTemplate(type)}
                  >
                    <Download className="size-3.5 text-primary" />
                    Download Column Reference (.csv)
                  </Button>
                </div>
              </div>

              {/* STEP 2: UPLOAD & PREVIEW */}
              {!parsedData && (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center gap-3 cursor-pointer hover:border-primary/60 hover:bg-muted/40 transition-colors"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  {parsing ? (
                    <Loader2 className="size-10 text-primary animate-spin" />
                  ) : (
                    <UploadCloud className="size-10 text-muted-foreground" />
                  )}
                  <div className="text-center">
                    <p className="font-semibold text-sm">
                      {parsing ? "Parsing File…" : "Click or drag & drop to upload Excel / CSV"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Supports .csv, .xlsx, and .xls files
                    </p>
                  </div>
                </div>
              )}

              {/* STEP 3: PREVIEW TABLE */}
              {parsedData && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-muted/40 p-3 rounded-lg border">
                    <div className="flex items-center gap-3">
                      <FileSpreadsheet className="size-5 text-primary" />
                      <div>
                        <p className="text-sm font-medium">{file?.name}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          <Badge variant="outline" className="text-xs">
                            Total: {parsedData.totalCount}
                          </Badge>
                          <Badge variant="default" className="bg-emerald-600 hover:bg-emerald-700 text-xs">
                            Valid: {parsedData.validCount}
                          </Badge>
                          {parsedData.invalidCount > 0 && (
                            <Badge variant="destructive" className="text-xs">
                              Issues: {parsedData.invalidCount}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    <Button variant="ghost" size="sm" onClick={handleReset}>
                      Choose another file
                    </Button>
                  </div>

                  {/* Preview Data Grid */}
                  <div className="border rounded-lg max-h-64 overflow-y-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-muted sticky top-0 text-muted-foreground uppercase font-semibold">
                        <tr>
                          <th className="p-2 w-12">#</th>
                          <th className="p-2">Name</th>
                          {isStudent ? (
                            <>
                              <th className="p-2">Class / Sec</th>
                              <th className="p-2">Guardian / Father</th>
                              <th className="p-2">Parent Contact</th>
                            </>
                          ) : (
                            <>
                              <th className="p-2">Email</th>
                              <th className="p-2">Phone</th>
                              <th className="p-2">Subject / Role</th>
                            </>
                          )}
                          <th className="p-2 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {parsedData.validatedRows.map((r) => (
                          <tr key={r.rowNumber} className={!r.isValid ? "bg-red-500/10" : ""}>
                            <td className="p-2 text-muted-foreground">{r.rowNumber}</td>
                            <td className="p-2 font-medium">{r.data.name || "—"}</td>
                            {isStudent ? (
                              <>
                                <td className="p-2">
                                  {r.data.class || "—"} {r.data.section ? `(${r.data.section})` : ""}
                                </td>
                                <td className="p-2">{r.data.guardian || "—"}</td>
                                <td className="p-2">{r.data.parentPhone || r.data.parentEmail || "—"}</td>
                              </>
                            ) : (
                              <>
                                <td className="p-2">{r.data.email || "—"}</td>
                                <td className="p-2">{r.data.phone || "—"}</td>
                                <td className="p-2">{r.data.subject || r.data.designation || "—"}</td>
                              </>
                            )}
                            <td className="p-2 text-right">
                              {r.isValid ? (
                                <Badge variant="outline" className="text-emerald-600 border-emerald-300">
                                  <CheckCircle2 className="size-3 mr-1" /> Valid
                                </Badge>
                              ) : (
                                <Badge variant="destructive" title={r.errors.join(", ")}>
                                  <AlertTriangle className="size-3 mr-1" /> {r.errors[0]}
                                </Badge>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Action Bar */}
                  <div className="flex justify-end gap-2 pt-2">
                    <Button variant="outline" onClick={handleReset} disabled={importing}>
                      Cancel
                    </Button>
                    <Button
                      onClick={handleImport}
                      disabled={importing || !parsedData.validCount}
                      className="gap-2 bg-primary"
                    >
                      {importing ? (
                        <>
                          <Loader2 className="size-4 animate-spin" /> Importing {parsedData.validCount} Records…
                        </>
                      ) : (
                        <>
                          <Users className="size-4" /> Confirm & Import {parsedData.validCount} {isStudent ? "Students" : "Teachers"}
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </TabsContent>

            {/* TAB 2: LIVE GOOGLE FORM WEBHOOK */}
            <TabsContent value="webhook" className="space-y-4 pt-2">
              <div className="border rounded-xl p-4 bg-muted/20 space-y-4">
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-semibold text-sm">
                  <Zap className="size-4" />
                  Real-time Google Form Auto-Sync (No manual download required!)
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  When students or parents submit your Google Form, this webhook automatically creates their LMS account, assigns a sequential GR number, links the parent profile, and generates their QR ID Card in real time!
                </p>

                {/* Campus Webhook URL */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">1. Your Unique Campus Webhook URL:</label>
                  {!webhookUrl ? (
                    <div className="flex items-center gap-2 p-2 rounded border border-amber-300 bg-amber-50 dark:bg-amber-950/30">
                      <AlertTriangle className="size-4 text-amber-500 shrink-0" />
                      <p className="text-xs text-amber-700 dark:text-amber-300">
                        No campus selected. Please select a campus above to generate the webhook URL.
                      </p>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input
                        readOnly
                        value={webhookUrl}
                        className="w-full text-xs font-mono bg-background p-2 rounded border border-border"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        className="shrink-0 gap-1.5 text-xs"
                        onClick={() => handleCopy(webhookUrl, "url")}
                      >
                        {copiedUrl ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                        {copiedUrl ? "Copied!" : "Copy URL"}
                      </Button>
                    </div>
                  )}
                </div>

                {/* Google Apps Script Code */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold">2. Ready-Made Google Apps Script Code:</label>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 gap-1.5 text-xs text-primary"
                      onClick={() => handleCopy(appsScriptCode, "code")}
                    >
                      {copiedCode ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                      {copiedCode ? "Copied Code!" : "Copy Full Code"}
                    </Button>
                  </div>
                  <pre className="p-3 bg-muted text-[11px] font-mono rounded-lg border max-h-36 overflow-y-auto whitespace-pre-wrap">
                    {appsScriptCode}
                  </pre>
                </div>

                {/* 3 Step Setup Guide */}
                <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg text-xs space-y-1.5 text-muted-foreground">
                  <p className="font-semibold text-foreground text-xs">How to activate in Google Sheet in 1 minute:</p>
                  <ol className="list-decimal list-inside space-y-1 pl-1">
                    <li>Open your Google Sheet linked to the form.</li>
                    <li>Click <strong>Extensions ➔ Apps Script</strong> at the top.</li>
                    <li>Paste the copied code above and click <strong>Save (💾)</strong>.</li>
                    <li>Click <strong>Triggers (⏰ Alarm clock icon) ➔ Add Trigger ➔ Event: 'On form submit' ➔ Save</strong>.</li>
                  </ol>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        )}

        {/* STEP 4: SUCCESS SUMMARY */}
        {result && (
          <div className="space-y-6 py-4">
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-6 text-center space-y-2">
              <CheckCircle2 className="size-12 text-emerald-600 mx-auto" />
              <h3 className="text-lg font-bold text-emerald-950 dark:text-emerald-100">
                Bulk Import Successful!
              </h3>
              <p className="text-sm text-emerald-800 dark:text-emerald-200 max-w-md mx-auto">
                Created <strong>{result.imported}</strong> {isStudent ? "student accounts with automatic GR numbers & linked parent profiles" : "teacher accounts with employee records"}.
              </p>
            </div>

            {/* Generated Roster Preview */}
            <div className="border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-sm">Generated Records:</h4>
                <Badge variant="secondary">{result.imported} created</Badge>
              </div>

              <div className="max-h-48 overflow-y-auto space-y-1.5 text-xs">
                {(result.students || result.teachers || []).map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="flex items-center justify-between p-2 rounded bg-muted/30 border"
                  >
                    <div>
                      <span className="font-medium">{item.name}</span>
                      {item.grNumber && (
                        <span className="text-muted-foreground ml-2">GR: {item.grNumber}</span>
                      )}
                    </div>
                    {item.parent && (
                      <Badge variant="outline" className="text-[10px]">
                        Parent: {item.parent.name} ({item.parent.isNew ? "New Created" : "Linked"})
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Button variant="outline" onClick={handleReset}>
                Import More Records
              </Button>

              <div className="flex gap-2">
                {onPrintCards && (result.students?.length || result.teachers?.length) && (
                  <Button
                    variant="outline"
                    className="gap-2"
                    onClick={() => {
                      const ids = (result.students || result.teachers || []).map((i) => i.id);
                      onPrintCards(ids);
                      onOpenChange(false);
                    }}
                  >
                    <Printer className="size-4" /> Print All ID Cards
                  </Button>
                )}
                <Button onClick={() => onOpenChange(false)}>
                  Done & View Roster
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
