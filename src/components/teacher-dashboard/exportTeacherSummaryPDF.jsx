import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

export async function exportTeacherSummaryPDF(studentName) {
  const element = document.getElementById("teacher-summary-pdf");
  
  if (!element) {
    console.error("Teacher summary element not found");
    return;
  }

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    logging: false,
  });

  const imgData = canvas.toDataURL("image/png");
  const pdf = new jsPDF("p", "mm", "a4");
  
  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
  
  pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
  pdf.save(`${studentName}_teacher_summary.pdf`);
}