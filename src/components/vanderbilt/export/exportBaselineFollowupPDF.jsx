import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export async function exportBaselineFollowupPDF(patientName = 'Patient') {
  const element = document.getElementById('baseline-followup-comparison-pdf');
  
  if (!element) {
    throw new Error('Comparison report not found. Please generate the comparison first.');
  }

  // Capture the element as an image
  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    logging: false
  });

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF('p', 'mm', 'a4');
  
  const imgWidth = 210; // A4 width in mm
  const imgHeight = (canvas.height * imgWidth) / canvas.width;
  
  pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
  pdf.save(`${patientName}_Baseline_Followup_Comparison_${new Date().toLocaleDateString()}.pdf`);
}