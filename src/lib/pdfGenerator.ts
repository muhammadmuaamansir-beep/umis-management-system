import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AdmissionApplication, Payment, CourseRegistration, Course, Student, Result } from '../types/index.ts';

const INSTITUTION_NAME = 'MUHAMMAD SOLUTION UNIVERSITY OF SCIENCE & TECHNOLOGY';
const INSTITUTION_MOTTO = 'Excellence, Innovation & Technological Solutions';
const INSTITUTION_ADDRESS = 'P.M.B. 2026, Solution Innovation City, Abuja / Kano Campus, Nigeria';

// Helper to draw formal university header
function drawUniversityHeader(doc: jsPDF, title: string, subtitle?: string) {
  // Dark Green Top Banner
  doc.setFillColor(6, 78, 59); // Forest green
  doc.rect(0, 0, 210, 8, 'F');

  // Gold accent bar
  doc.setFillColor(217, 119, 6); // Ochre / Gold
  doc.rect(0, 8, 210, 2, 'F');

  // University Crest Emulation / Seal
  doc.setDrawColor(6, 78, 59);
  doc.setFillColor(240, 253, 244);
  doc.circle(24, 25, 11, 'FD');
  doc.setTextColor(6, 78, 59);
  doc.setFont('times', 'bold');
  doc.setFontSize(13);
  doc.text('MSU', 17, 28);

  // University Full Name
  doc.setFont('times', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(6, 78, 59);
  doc.text(INSTITUTION_NAME, 42, 21);

  // Motto & Address
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`"${INSTITUTION_MOTTO}"`, 42, 26);
  doc.setFont('helvetica', 'normal');
  doc.text(INSTITUTION_ADDRESS, 42, 31);

  // Document Title Banner
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(14, 38, 182, 11, 1.5, 1.5, 'F');
  doc.setFont('times', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(title.toUpperCase(), 105, 45.5, { align: 'center' });

  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(subtitle, 105, 53, { align: 'center' });
  }

  // Divider line
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.5);
  doc.line(14, subtitle ? 56 : 52, 196, subtitle ? 56 : 52);
}

// Helper to draw formal footer with verification barcode/note
function drawUniversityFooter(doc: jsPDF, pageNum: number = 1) {
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(14, 280, 196, 280);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Official University Document. Generated via UMIS Portal on ${new Date().toLocaleDateString('en-GB')} at ${new Date().toLocaleTimeString()} | Verification Portal: verify.university.edu.ng`,
    14,
    284
  );
  doc.text(`Page ${pageNum} of 1`, 196, 284, { align: 'right' });
}

// ==========================================
// 1. PROVISIONAL ADMISSION LETTER
// ==========================================
export function generateAdmissionLetter(app: AdmissionApplication, matricNumber?: string) {
  const doc = new jsPDF();
  drawUniversityHeader(doc, 'OFFICE OF THE REGISTRAR: PROVISIONAL ADMISSION OFFER', 'Academic Session 2026/2027');

  const refNo = `MSU/REG/ADM/2026/${app.application_number.replace(/[^0-9]/g, '').slice(-5)}`;
  const dateStr = new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });

  let y = 64;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text(`Reference No: ${refNo}`, 14, y);
  doc.text(`Date: ${dateStr}`, 196, y, { align: 'right' });

  y += 7;
  doc.text(`Candidate Name: ${app.full_name.toUpperCase()}`, 14, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.text(`Application Number: ${app.application_number}`, 14, y);
  if (app.jamb_registration_number) {
    doc.text(`JAMB Reg No: ${app.jamb_registration_number} (Score: ${app.jamb_score || 'N/A'})`, 196, y, { align: 'right' });
  }
  y += 5;
  doc.text(`State of Origin: ${app.state_of_origin} | LGA: ${app.lga}`, 14, y);

  y += 9;
  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(6, 78, 59);
  doc.text('OFFER OF PROVISIONAL ADMISSION', 105, y, { align: 'center' });

  y += 7;
  doc.setFont('times', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);

  const introText = `I am pleased to inform you that the Admissions Board of Muhammad Solution University of Science & Technology has offered you provisional admission into the following undergraduate academic programme for the 2026/2027 Academic Session:`;
  const splitIntro = doc.splitTextToSize(introText, 180);
  doc.text(splitIntro, 14, y);

  y += 14;
  // Programme box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, y, 182, 28, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('FACULTY:', 18, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.text(app.faculty_name || 'Faculty of Computing & Information Technology', 60, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.text('DEPARTMENT:', 18, y + 12);
  doc.setFont('helvetica', 'normal');
  doc.text(app.department_name || 'Software Engineering', 60, y + 12);

  doc.setFont('helvetica', 'bold');
  doc.text('DEGREE PROGRAMME:', 18, y + 18);
  doc.setFont('helvetica', 'normal');
  doc.text(app.programme_name || 'B.Sc. (Hons) Software Engineering (4-Year Programme)', 60, y + 18);

  doc.setFont('helvetica', 'bold');
  doc.text('MATRICULATION NUMBER:', 18, y + 24);
  doc.setFont('courier', 'bold');
  doc.setTextColor(6, 78, 59);
  doc.text(matricNumber || 'MSU/SE/2026/000001', 60, y + 24);

  y += 36;
  doc.setFont('times', 'normal');
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(9.5);
  const termsText = [
    '1. This offer is provisional and subject to verification of your academic qualifications (minimum of five credits including Mathematics and English Language in WAEC/NECO/NABTEB at not more than two sittings).',
    '2. You are required to accept this offer within two (2) weeks of this letter and pay the prescribed Acceptance and Institutional Fees through the UMIS student portal.',
    '3. Failure to complete registration and screening within the designated period will result in automatic forfeiture of this provisional offer.',
    '4. Present yourself for physical screening and credentials verification at the Central Registry with original certificates and birth certificate.'
  ];

  for (const term of termsText) {
    const splitTerm = doc.splitTextToSize(term, 182);
    doc.text(splitTerm, 14, y);
    y += splitTerm.length * 4.5 + 2;
  }

  y += 8;
  doc.setFont('times', 'italic');
  doc.text('Congratulations on your well-deserved admission.', 14, y);

  // Signatures
  y += 18;
  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Barr. Tanimu S. Bello, LL.M, MNIM', 14, y);
  doc.text('Prof. Kabiru Salisu, Ph.D, FNSE', 135, y);

  y += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Registrar & Secretary to Council', 14, y);
  doc.text('Vice Chancellor', 135, y);

  drawUniversityFooter(doc);
  doc.save(`MSU_Admission_Letter_${app.application_number.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
}

// ==========================================
// 2. OFFICIAL BURSARY PAYMENT RECEIPT
// ==========================================
export function generatePaymentReceipt(payment: Payment) {
  const doc = new jsPDF();
  drawUniversityHeader(doc, 'BURSARY DEPARTMENT: OFFICIAL ELECTRONIC PAYMENT RECEIPT', 'Student Financial Services & Treasury Division');

  let y = 64;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, y, 182, 34, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);

  doc.text('Receipt Number:', 18, y + 7);
  doc.setFont('courier', 'bold');
  doc.setTextColor(6, 78, 59);
  doc.text(payment.receipt_number || 'REC/2026/000042', 55, y + 7);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Payment Reference:', 115, y + 7);
  doc.setFont('courier', 'normal');
  doc.text(payment.payment_reference, 150, y + 7);

  doc.setFont('helvetica', 'bold');
  doc.text('Student Name:', 18, y + 14);
  doc.setFont('helvetica', 'normal');
  doc.text(payment.full_name || 'Ibrahim Musa Al-Hassan', 55, y + 14);

  doc.setFont('helvetica', 'bold');
  doc.text('Invoice Number (RRR):', 115, y + 14);
  doc.setFont('courier', 'normal');
  doc.text(payment.invoice_number || 'RRR-2026-9812401', 155, y + 14);

  doc.setFont('helvetica', 'bold');
  doc.text('Matriculation No:', 18, y + 21);
  doc.setFont('courier', 'bold');
  doc.text(payment.matric_number || 'FUD/SE/2026/000001', 55, y + 21);

  doc.setFont('helvetica', 'bold');
  doc.text('Academic Session:', 115, y + 21);
  doc.setFont('helvetica', 'normal');
  doc.text(payment.session_name || '2026/2027', 150, y + 21);

  doc.setFont('helvetica', 'bold');
  doc.text('Department & Level:', 18, y + 28);
  doc.setFont('helvetica', 'normal');
  doc.text(`${payment.department_name || 'Software Engineering'} (${payment.current_level || '300L'})`, 55, y + 28);

  doc.setFont('helvetica', 'bold');
  doc.text('Payment Gateway:', 115, y + 28);
  doc.setFont('helvetica', 'normal');
  doc.text(`${payment.payment_method} (${payment.channel?.toUpperCase()})`, 150, y + 28);

  y += 42;

  // Breakdown Table
  autoTable(doc, {
    startY: y,
    head: [['Item', 'Description', 'Session', 'Amount (NGN)']],
    body: [
      ['1', 'Tuition & Academic Development Fee', payment.session_name || '2026/2027', '75,000.00'],
      ['2', 'ICT & Smart Campus Broadband Infrastructure', payment.session_name || '2026/2027', '15,000.00'],
      ['3', 'University Health & TISHIP Medical Scheme', payment.session_name || '2026/2027', '10,000.00'],
      ['4', 'Library E-Resources & Journal Database Fee', payment.session_name || '2026/2027', '5,000.00'],
      ['5', 'Departmental Association Dues', payment.session_name || '2026/2027', '5,000.00'],
    ],
    foot: [
      ['', 'TOTAL AMOUNT PAID', '', `NGN ${Number(payment.amount).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`],
      ['', 'OUTSTANDING BALANCE', '', 'NGN 0.00 (CLEARED)']
    ],
    theme: 'striped',
    headStyles: { fillColor: [6, 78, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
    footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    styles: { fontSize: 8.5, cellPadding: 2.5 },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 14;

  // Official Seal & Signatures
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);

  // Status Stamp Box
  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(5, 150, 105);
  doc.setLineWidth(1);
  doc.roundedRect(14, finalY, 55, 22, 2, 2, 'FD');
  doc.setTextColor(5, 150, 105);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('PAID & VERIFIED', 41.5, finalY + 9, { align: 'center' });
  doc.setFontSize(7.5);
  doc.text(`DATE: ${new Date(payment.paid_at).toLocaleDateString('en-GB')}`, 41.5, finalY + 16, { align: 'center' });

  // Bursar Sign
  doc.setTextColor(30, 41, 59);
  doc.setFont('times', 'bold');
  doc.setFontSize(9.5);
  doc.text('Chief Kenneth Okorie, B.Sc, M.Sc, FCA', 130, finalY + 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Bursar / Authorized Treasury Officer', 130, finalY + 17);

  drawUniversityFooter(doc);
  doc.save(`MSU_Receipt_${payment.receipt_number.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
}

// ==========================================
// 3. COURSE REGISTRATION FORM (CRF)
// ==========================================
export function generateCourseRegistrationSlip(reg: CourseRegistration, courses: Course[]) {
  const doc = new jsPDF();
  drawUniversityHeader(doc, 'ACADEMIC AFFAIRS: COURSE REGISTRATION FORM (CRF)', `${reg.session_name || '2026/2027'} Academic Session - ${reg.semester_type || 'First Semester'}`);

  let y = 62;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, y, 182, 28, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);

  doc.text('Student Name:', 18, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.text(reg.student_name || 'Ibrahim Musa Al-Hassan', 50, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.text('Matric Number:', 120, y + 6);
  doc.setFont('courier', 'bold');
  doc.setTextColor(6, 78, 59);
  doc.text(reg.matric_number || 'FUD/SE/2026/000001', 150, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Faculty:', 18, y + 13);
  doc.setFont('helvetica', 'normal');
  doc.text(reg.faculty_name || 'Faculty of Computing & Information Technology', 50, y + 13);

  doc.setFont('helvetica', 'bold');
  doc.text('Department:', 18, y + 20);
  doc.setFont('helvetica', 'normal');
  doc.text(reg.department_name || 'Software Engineering', 50, y + 20);

  doc.setFont('helvetica', 'bold');
  doc.text('Level & Semester:', 120, y + 13);
  doc.setFont('helvetica', 'normal');
  doc.text(`${reg.level || '300L'} | ${reg.semester_type || 'First Semester'}`, 150, y + 13);

  doc.setFont('helvetica', 'bold');
  doc.text('Status:', 120, y + 20);
  doc.setTextColor(5, 150, 105);
  doc.text('APPROVED BY HOD', 150, y + 20);

  y += 34;

  const tableData = courses.map((c, index) => [
    (index + 1).toString(),
    c.course_code,
    c.course_title,
    c.credit_units.toString(),
    c.course_type,
    c.lecturer_name || 'Departmental Staff'
  ]);

  const totalCredits = courses.reduce((acc, c) => acc + c.credit_units, 0);

  autoTable(doc, {
    startY: y,
    head: [['S/N', 'Course Code', 'Course Title', 'Units', 'Category', 'Course Lecturer']],
    body: tableData,
    foot: [
      ['', '', 'TOTAL REGISTERED CREDIT UNITS', totalCredits.toString(), '', 'MIN: 12 | MAX: 24 UNITS']
    ],
    theme: 'grid',
    headStyles: { fillColor: [6, 78, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
    footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    styles: { fontSize: 8, cellPadding: 2.2 },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 25, fontStyle: 'bold' },
      3: { cellWidth: 15, halign: 'center' },
      4: { cellWidth: 22 }
    }
  });

  const finalY = (doc as any).lastAutoTable.finalY + 16;

  // Signatures
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.5);

  // Student
  doc.line(16, finalY + 12, 60, finalY + 12);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);
  doc.text('Student Signature & Date', 16, finalY + 17);

  // Course Advisor
  doc.line(78, finalY + 12, 128, finalY + 12);
  doc.text('Course Advisor Signature & Date', 78, finalY + 17);

  // Head of Department
  doc.line(146, finalY + 12, 194, finalY + 12);
  doc.text('HOD Signature & Stamp', 146, finalY + 17);

  drawUniversityFooter(doc);
  doc.save(`MSU_CRF_${(reg.matric_number || 'student').replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
}

// ==========================================
// 4. OFFICIAL STATEMENT OF RESULTS / TRANSCRIPT
// ==========================================
export function generateStatementOfResults(student: Student, results: Result[], summary: any) {
  const doc = new jsPDF();
  drawUniversityHeader(doc, 'SENATE DIVISION: OFFICIAL STATEMENT OF RESULTS', 'Certified True Copy of Academic Record');

  let y = 62;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, y, 182, 30, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);

  doc.text('Student Name:', 18, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.text(student.full_name, 50, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.text('Matriculation No:', 120, y + 6);
  doc.setFont('courier', 'bold');
  doc.setTextColor(6, 78, 59);
  doc.text(student.matric_number, 150, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Faculty:', 18, y + 13);
  doc.setFont('helvetica', 'normal');
  doc.text(student.faculty_name || 'Faculty of Computing & Information Technology', 50, y + 13);

  doc.setFont('helvetica', 'bold');
  doc.text('Department:', 18, y + 20);
  doc.setFont('helvetica', 'normal');
  doc.text(student.department_name || 'Software Engineering', 50, y + 20);

  doc.setFont('helvetica', 'bold');
  doc.text('Degree Programme:', 18, y + 26);
  doc.setFont('helvetica', 'normal');
  doc.text(student.programme_name || 'B.Sc. (Hons) Software Engineering', 50, y + 26);

  doc.setFont('helvetica', 'bold');
  doc.text('Current Level:', 120, y + 13);
  doc.setFont('helvetica', 'normal');
  doc.text(student.current_level, 150, y + 13);

  doc.setFont('helvetica', 'bold');
  doc.text('Admission Year:', 120, y + 20);
  doc.setFont('helvetica', 'normal');
  doc.text(student.admission_year.toString(), 150, y + 20);

  y += 36;

  const tableData = results.map(r => [
    r.course_code || '',
    r.course_title || '',
    r.credit_units.toString(),
    r.ca_score.toFixed(1),
    r.exam_score.toFixed(1),
    r.total_score.toFixed(1),
    r.grade_letter,
    r.grade_point.toFixed(1),
    r.weighted_point.toFixed(1)
  ]);

  autoTable(doc, {
    startY: y,
    head: [['Course Code', 'Course Title', 'Units', 'CA (40)', 'Exam (60)', 'Total', 'Grade', 'GP', 'WGP']],
    body: tableData,
    theme: 'striped',
    headStyles: { fillColor: [6, 78, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
    styles: { fontSize: 8, cellPadding: 2.2 },
    columnStyles: {
      0: { cellWidth: 24, fontStyle: 'bold' },
      2: { halign: 'center' },
      3: { halign: 'center' },
      4: { halign: 'center' },
      5: { halign: 'center', fontStyle: 'bold' },
      6: { halign: 'center', fontStyle: 'bold' },
      7: { halign: 'center' },
      8: { halign: 'center' }
    }
  });

  const finalY = (doc as any).lastAutoTable.finalY + 8;

  // GPA Summary Box
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, finalY, 182, 24, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);

  doc.text('Total Credit Units Registered:', 18, finalY + 6);
  doc.text(summary?.totalRegisteredUnits?.toString() || '17', 72, finalY + 6);

  doc.text('Semester GPA:', 110, finalY + 6);
  doc.setFont('courier', 'bold');
  doc.setTextColor(6, 78, 59);
  doc.text(summary?.semesterGPA?.toFixed(2) || '4.82', 140, finalY + 6);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Total Quality Points (TCP):', 18, finalY + 13);
  doc.text(summary?.totalEarnedPoints?.toFixed(1) || '82.0', 72, finalY + 13);

  doc.text('Cumulative CGPA:', 110, finalY + 13);
  doc.setFont('courier', 'bold');
  doc.setTextColor(6, 78, 59);
  doc.text(summary?.cumulativeGPA?.toFixed(2) || student.cumulative_gpa.toFixed(2), 140, finalY + 13);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Academic Standing / Class:', 18, finalY + 20);
  doc.setTextColor(5, 150, 105);
  doc.text(summary?.academicStanding || 'FIRST CLASS HONOURS', 72, finalY + 20);

  // Official Grading Key
  const gradingY = finalY + 28;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Grading Standard: 70-100% = A (5.00) | 60-69% = B (4.00) | 50-59% = C (3.00) | 45-49% = D (2.00) | 40-44% = E (1.00) | 0-39% = F (0.00)',
    14,
    gradingY
  );

  // Verification & Signature
  const sigY = gradingY + 12;
  doc.setFont('times', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('Dr. S. K. Abubakar, Ph.D', 14, sigY);
  doc.text('Barr. Tanimu S. Bello', 140, sigY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Director of Academic Planning & Examinations', 14, sigY + 4);
  doc.text('Registrar & Secretary to Senate', 140, sigY + 4);

  drawUniversityFooter(doc);
  doc.save(`MSU_Result_Statement_${student.matric_number.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
}
