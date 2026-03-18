import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

export async function exportParentProgressPDF(childName) {
  const element = document.getElementById("parent-progress-pdf");
  if (!element) {
    console.error("Parent progress PDF element not found");
    return;
  }

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    logging: false,
  });

  const imgData = canvas.toDataURL("image/png");
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const imgWidth = 210;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  pdf.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight);
  pdf.save(`${childName}_progress_report.pdf`);
}