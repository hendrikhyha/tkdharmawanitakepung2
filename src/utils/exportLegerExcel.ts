import ExcelJS from "exceljs";
import type { ClassLegerData } from "@/services/raport";

export async function exportLegerToExcel(data: ClassLegerData) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(`Leger ${data.className} S${data.semester}`);

  // Page setup for landscape printing
  worksheet.pageSetup = {
    orientation: "landscape",
    paperSize: 9, // A4
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
  };

  // Title block
  const title1 = worksheet.addRow(["TK DHARMA WANITA KEPUNG II"]);
  title1.font = { name: "Calibri", size: 14, bold: true, color: { argb: "FF065F46" } };
  title1.alignment = { horizontal: "center" };

  const title2 = worksheet.addRow(["BUKU LEGER NILAI CAPAIAN PERKEMBANGAN SISWA"]);
  title2.font = { name: "Calibri", size: 12, bold: true, color: { argb: "FF1E293B" } };
  title2.alignment = { horizontal: "center" };

  const subtitle = worksheet.addRow([
    `Kelompok/Kelas: ${data.className}  |  Semester: ${data.semester} (${data.semester === "1" ? "Ganjil" : "Genap"})  |  Tahun Ajaran: ${data.academicYearName}  |  Guru: ${data.teacherName}`,
  ]);
  subtitle.font = { name: "Calibri", size: 10, italic: true, color: { argb: "FF475569" } };
  subtitle.alignment = { horizontal: "center" };

  worksheet.addRow([]); // Blank row

  // Flatten all indicators across aspects
  const indicatorsList: { id: string; name: string; aspectCode: string }[] = [];
  data.aspects.forEach((aspect) => {
    aspect.raport_indicators.forEach((ind) => {
      indicatorsList.push({
        id: ind.id,
        name: ind.name,
        aspectCode: aspect.code,
      });
    });
  });

  // Table Headers
  const headerValues: string[] = ["No", "Nama Siswa"];
  indicatorsList.forEach((ind, idx) => {
    headerValues.push(`[${ind.aspectCode}] ${idx + 1}. ${ind.name}`);
  });
  headerValues.push("Hadir", "Sakit", "Izin", "Alpa", "% Hadir", "Status");

  const headerRow = worksheet.addRow(headerValues);
  headerRow.height = 36;
  headerRow.font = { name: "Calibri", size: 9, bold: true, color: { argb: "FFFFFFFF" } };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  headerRow.eachCell((cell: any, colNumber: number) => {
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF047857" }, // Emerald 700
    };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = {
      top: { style: "thin" },
      left: { style: "thin" },
      bottom: { style: "thin" },
      right: { style: "thin" },
    };
  });

  // Columns definition
  const columnsDef: { width: number }[] = [{ width: 5 }, { width: 26 }];
  indicatorsList.forEach(() => {
    columnsDef.push({ width: 14 });
  });
  columnsDef.push({ width: 8 }, { width: 8 }, { width: 8 }, { width: 8 }, { width: 10 }, { width: 12 });

  columnsDef.forEach((col, idx) => {
    worksheet.getColumn(idx + 1).width = col.width;
  });

  // Merge titles across columns
  const totalCols = headerValues.length;
  worksheet.mergeCells(1, 1, 1, totalCols);
  worksheet.mergeCells(2, 1, 2, totalCols);
  worksheet.mergeCells(3, 1, 3, totalCols);

  // Student Rows
  data.students.forEach((student, index) => {
    const rowValues: any[] = [index + 1, student.student_name];

    // Scores per indicator
    indicatorsList.forEach((ind) => {
      rowValues.push(student.scores[ind.id] || "-");
    });

    // Attendance
    rowValues.push(
      student.attendance.present,
      student.attendance.sick,
      student.attendance.excused,
      student.attendance.absent,
      `${student.attendance.rate}%`,
      student.status === "FINALIZED" ? "Selesai" : student.status === "DRAFT" ? "Draft" : "Belum"
    );

    const dataRow = worksheet.addRow(rowValues);
    dataRow.height = 20;
    dataRow.font = { name: "Calibri", size: 9 };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dataRow.eachCell((cell: any, colNumber: number) => {
      cell.border = {
        top: { style: "thin", color: { argb: "FFE2E8F0" } },
        left: { style: "thin", color: { argb: "FFE2E8F0" } },
        bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
        right: { style: "thin", color: { argb: "FFE2E8F0" } },
      };

      if (colNumber === 2) {
        cell.alignment = { vertical: "middle", horizontal: "left" };
      } else {
        cell.alignment = { vertical: "middle", horizontal: "center" };
      }

      // Zebra striping
      if (index % 2 === 1) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF8FAFC" },
        };
      }
    });
  });

  // Footer & Signatures
  worksheet.addRow([]);
  worksheet.addRow([]);

  const today = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const signDateRow = worksheet.addRow([]);
  signDateRow.getCell(totalCols - 3).value = `Kepung, ${today}`;
  signDateRow.getCell(totalCols - 3).font = { name: "Calibri", size: 10 };

  const signTitleRow = worksheet.addRow([]);
  signTitleRow.getCell(2).value = "Mengetahui,\nKepala TK Dharma Wanita Kepung II";
  signTitleRow.getCell(totalCols - 3).value = "Guru Kelas,";
  signTitleRow.font = { name: "Calibri", size: 10, bold: true };

  worksheet.addRow([]);
  worksheet.addRow([]);
  worksheet.addRow([]);

  const signNameRow = worksheet.addRow([]);
  signNameRow.getCell(2).value = "SUPARMI, S.Pd";
  signNameRow.getCell(totalCols - 3).value = data.teacherName;
  signNameRow.font = { name: "Calibri", size: 10, bold: true, underline: true };

  // Write and trigger download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `Leger_Raport_${data.className.replace(/\s+/g, "_")}_Sem_${data.semester}.xlsx`;
  anchor.click();
  window.URL.revokeObjectURL(url);
}
