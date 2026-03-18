import html2canvas from "html2canvas";
import jsPDF from "jspdf";

export async function exportClinicianSummaryPDF(patientName) {
  const element = document.getElementById("clinician-summary-pdf");

  if (!element) return;

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: "#ffffff"
  });

  const imgData = canvas.toDataURL("image/png");

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "px",
    format: "a4"
  });

  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

  pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);

  pdf.save(`ADHD_Visit_Summary_${patientName.replace(/\s+/g, "_")}.pdf`);
}