import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/ui-bits";
import { fmtDate, monthKey } from "@/lib/format";
import { toast } from "sonner";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { sendDailySummary } from "@/lib/telegram.functions";

export const Route = createFileRoute("/_authenticated/reports")({ component: Reports });

type Report = { id: string; kind: string; period: string; pdf_url: string | null; xlsx_url: string | null; generated_at: string };

function Reports() {
  const { profile } = useAuth();
  const sendDaily = useServerFn(sendDailySummary);
  const [reports, setReports] = useState<Report[]>([]);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data } = await supabase.from("reports").select("*").order("generated_at", { ascending: false });
    setReports((data as Report[]) ?? []);
  };
  useEffect(() => { if (profile?.company_id) load(); }, [profile?.company_id]);

  const generate = async () => {
    if (!profile?.company_id) return;
    setBusy(true);
    try {
      const start = new Date(); start.setDate(1); start.setHours(0, 0, 0, 0);
      const [{ data: ci }, { data: staff }, { data: depts }] = await Promise.all([
        supabase.from("check_ins").select("*").gte("occurred_at", start.toISOString()),
        supabase.from("staff").select("id, full_name, department_id"),
        supabase.from("departments").select("id, name"),
      ]);
      const period = monthKey();
      const staffById = Object.fromEntries((staff ?? []).map((s: { id: string; full_name: string; department_id: string | null }) => [s.id, s]));
      const deptName = (id: string | null) => depts?.find((d: { id: string; name: string }) => d.id === id)?.name ?? "—";
      const rows = (ci ?? []).map((c: { staff_id: string; type: string; status: string; occurred_at: string }) => ({
        Name: staffById[c.staff_id]?.full_name ?? "Unknown",
        Department: deptName(staffById[c.staff_id]?.department_id ?? null),
        Type: c.type, Status: c.status,
        When: new Date(c.occurred_at).toLocaleString(),
      }));

      // PDF
      const pdf = new jsPDF();
      pdf.setFontSize(16); pdf.text(`Monthly Attendance Report — ${period}`, 14, 18);
      pdf.setFontSize(10); pdf.text(`Generated ${new Date().toLocaleString()}`, 14, 26);
      autoTable(pdf, {
        startY: 32, head: [["Name", "Department", "Type", "Status", "When"]],
        body: rows.map((r) => [r.Name, r.Department, r.Type, r.Status, r.When]),
        styles: { fontSize: 8 },
      });
      const pdfBlob = pdf.output("blob");

      // XLSX
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Attendance");
      const xlsxBuf = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
      const xlsxBlob = new Blob([xlsxBuf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });

      const base = `${profile.company_id}/${period}-${Date.now()}`;
      await supabase.storage.from("reports").upload(`${base}.pdf`, pdfBlob, { contentType: "application/pdf" });
      await supabase.storage.from("reports").upload(`${base}.xlsx`, xlsxBlob);
      const { data: pdfUrl } = await supabase.storage.from("reports").createSignedUrl(`${base}.pdf`, 60 * 60 * 24 * 365);
      const { data: xUrl } = await supabase.storage.from("reports").createSignedUrl(`${base}.xlsx`, 60 * 60 * 24 * 365);

      await supabase.from("reports").insert({
        company_id: profile.company_id, kind: "monthly", period,
        pdf_url: pdfUrl?.signedUrl, xlsx_url: xUrl?.signedUrl,
      });
      toast.success("Report generated");
      load();
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Reports" subtitle="Monthly attendance, late arrivals, absences" actions={
        <div className="flex gap-2">
          <button onClick={() => sendDaily({}).then(() => toast.success("Sent to HR group")).catch((e) => toast.error(e.message))} className="rounded-md border px-4 py-2 text-sm hover:bg-accent">Send daily summary</button>
          <button disabled={busy} onClick={generate} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">{busy ? "Generating…" : "Generate monthly report"}</button>
        </div>
      } />
      <div className="p-8">
        <div className="rounded-lg border bg-card">
          <div className="border-b px-5 py-4 font-medium">Generated reports</div>
          {reports.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-muted-foreground">No reports yet. Click "Generate monthly report" to create one.</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr><th className="px-5 py-2">Period</th><th>Kind</th><th>Generated</th><th>Files</th></tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="px-5 py-3 font-medium">{r.period}</td>
                    <td>{r.kind}</td>
                    <td>{fmtDate(r.generated_at)}</td>
                    <td className="flex gap-2 py-3">
                      {r.pdf_url && <a href={r.pdf_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs hover:bg-accent"><FileText className="h-3 w-3" />PDF<Download className="h-3 w-3" /></a>}
                      {r.xlsx_url && <a href={r.xlsx_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs hover:bg-accent"><FileSpreadsheet className="h-3 w-3" />Excel<Download className="h-3 w-3" /></a>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
