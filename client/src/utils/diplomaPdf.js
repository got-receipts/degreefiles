import { SHA256 } from "crypto-js";
import {
  UNIVERSITY_CAMPUS,
  UNIVERSITY_LOCATION,
  UNIVERSITY_NAME,
} from "../config/university";

const PAGE_WIDTH = 792;
const PAGE_HEIGHT = 612;

const toPdfText = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7e]/g, "?")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");

const truncate = (value, length) => {
  const text = String(value || "");
  return text.length > length ? `${text.slice(0, length - 3)}...` : text;
};

const wrapText = (value, maxLength) => {
  const words = String(value || "").trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  words.forEach((word) => {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length <= maxLength) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word;
    }
  });
  if (line) lines.push(line);
  return lines.length ? lines : [""];
};

const pdfText = (text, x, y, size, font = "F1", color = "0.1 0.12 0.15") =>
  `BT /${font} ${size} Tf ${color} rg ${x} ${y} Td (${toPdfText(
    text
  )}) Tj ET`;

const centeredText = (text, y, size, font = "F1", color) => {
  const widthFactor = font === "F4" ? 0.58 : font === "F2" ? 0.5 : 0.46;
  const estimatedWidth = String(text || "").length * size * widthFactor;
  return pdfText(
    text,
    Math.max(38, (PAGE_WIDTH - estimatedWidth) / 2),
    y,
    size,
    font,
    color
  );
};

const circle = (x, y, radius) => {
  const control = radius * 0.5522848;
  return [
    `${x + radius} ${y} m`,
    `${x + radius} ${y + control} ${x + control} ${y + radius} ${x} ${
      y + radius
    } c`,
    `${x - control} ${y + radius} ${x - radius} ${y + control} ${
      x - radius
    } ${y} c`,
    `${x - radius} ${y - control} ${x - control} ${y - radius} ${x} ${
      y - radius
    } c`,
    `${x + control} ${y - radius} ${x + radius} ${y - control} ${
      x + radius
    } ${y} c`,
    "S",
  ].join("\n");
};

const buildContent = (
  { diplomaId, title, beneficiary, details, issuerAddress },
  includeVerification
) => {
  const commands = [
    "1 1 0.995 rg 0 0 792 612 re f",
    "0.28 0.57 0.63 RG 1 w 9 9 774 594 re S",
    "0.68 0.52 0.18 RG 1.1 w 25 25 742 562 re S",
    "0.8 0.68 0.4 RG 0.45 w 31 31 730 550 re S",
  ];
  if (includeVerification) {
    commands.push(
      centeredText(
        "DIGITAL VERIFICATION COPY",
        570,
        8,
        "F1",
        "0.5 0.4 0.22"
      )
    );
  }
  commands.push(
    centeredText(UNIVERSITY_NAME, includeVerification ? 516 : 532, 39, "F2", "0.1 0.1 0.12"),
    centeredText(UNIVERSITY_CAMPUS, includeVerification ? 474 : 490, 25, "F2", "0.1 0.1 0.12"),
    centeredText("On the recommendation of the Faculty", includeVerification ? 435 : 451, 13, "F3"),
    centeredText(
      "and by virtue of the authority vested in them",
      includeVerification ? 414 : 430,
      13,
      "F3"
    ),
    centeredText(
      "the Trustees of the State University of New York have conferred on",
      includeVerification ? 393 : 409,
      13,
      "F3"
    ),
    centeredText(truncate(beneficiary, 46), includeVerification ? 343 : 359, 31, "F2"),
    `0.69 0.52 0.18 RG 0.75 w 175 ${
      includeVerification ? 332 : 348
    } m 617 ${includeVerification ? 332 : 348} l S`,
    centeredText("the degree of", includeVerification ? 306 : 322, 13, "F3")
  );

  const degreeLines = wrapText(title, 45).slice(0, 2);
  degreeLines.forEach((line, index) => {
    commands.push(
      centeredText(
        line,
        (includeVerification ? 272 : 288) - index * 27,
        22,
        "F2"
      )
    );
  });
  const statementStart =
    (degreeLines.length === 2 ? 211 : 228) + (includeVerification ? 0 : 16);
  commands.push(
    centeredText(
      "and have granted this digital credential as evidence thereof.",
      statementStart,
      12,
      "F3"
    )
  );

  wrapText(details || UNIVERSITY_LOCATION, 88)
    .slice(0, 2)
    .forEach((line, index) => {
      commands.push(centeredText(line, statementStart - 27 - index * 17, 11, "F3"));
    });

  commands.push(
    "0.1 0.12 0.15 RG 0.65 w 104 116 m 260 116 l S",
    "0.1 0.12 0.15 RG 0.65 w 532 116 m 688 116 l S",
    pdfText("Authorized Registrar", 144, 101, 9, "F1", "0.28 0.31 0.35"),
    pdfText("University Authority", 563, 101, 9, "F1", "0.28 0.31 0.35"),
    "0.68 0.52 0.18 RG 2 w",
    circle(396, 112, 43),
    "0.68 0.52 0.18 RG 0.8 w",
    circle(396, 112, 36)
  );
  if (includeVerification) {
    commands.push(
      centeredText("VERIFIED", 117, 10, "F2", "0.5 0.4 0.22"),
      centeredText("REGISTRY", 103, 9, "F1", "0.5 0.4 0.22"),
      "0.28 0.57 0.63 RG 0.6 w 60 63 m 732 63 l S",
      pdfText(`Certificate ID: ${truncate(diplomaId, 57)}`, 68, 47, 8, "F4"),
      pdfText(
        `Issuer wallet: ${truncate(issuerAddress, 58)}`,
        405,
        47,
        8,
        "F4"
      ),
      centeredText(
        "Validate this digital copy by its certificate ID and issuer wallet in the registry portal.",
        34,
        8,
        "F1",
        "0.31 0.36 0.42"
      )
    );
  } else {
    commands.push(
      centeredText("SUNY", 117, 11, "F2", "0.5 0.4 0.22"),
      centeredText("ALBANY", 102, 9, "F1", "0.5 0.4 0.22")
    );
  }

  return commands.join("\n");
};

export const createDiplomaPdf = (
  credential,
  { includeVerification = true } = {}
) => {
  const content = buildContent(credential, includeVerification);
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 5 0 R /F2 6 0 R /F3 7 0 R /F4 8 0 R >> >> /Contents 4 0 R >>`,
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Times-Italic >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n`;
  pdf += `startxref\n${xrefOffset}\n%%EOF\n`;

  return new Blob([pdf], { type: "application/pdf" });
};

export const hashDiplomaPdf = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(SHA256(reader.result).toString());
    reader.onerror = reject;
    reader.readAsBinaryString(blob);
  });

export const diplomaFilename = (diplomaId, version = "verification") => {
  const cleanId = String(diplomaId || "credential").replace(
    /[^a-zA-Z0-9_-]+/g,
    "-"
  );
  return `ualbany-${version}-diploma-${cleanId}.pdf`;
};

export const downloadDiplomaPdf = (
  blob,
  diplomaId,
  version = "verification"
) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = diplomaFilename(diplomaId, version);
  anchor.click();
  URL.revokeObjectURL(url);
};

export const printPresentationDiploma = (credential) => {
  const blob = createDiplomaPdf(credential, { includeVerification: false });
  const url = URL.createObjectURL(blob);
  const frame = document.createElement("iframe");
  frame.style.display = "none";
  frame.src = url;
  frame.title = "Frame-ready diploma print";
  frame.onload = () => {
    frame.contentWindow.focus();
    frame.contentWindow.print();
  };
  document.body.appendChild(frame);
  setTimeout(() => {
    URL.revokeObjectURL(url);
    frame.remove();
  }, 60000);
};

export const downloadPresentationDiploma = (credential) =>
  downloadDiplomaPdf(
    createDiplomaPdf(credential, { includeVerification: false }),
    credential.diplomaId,
    "framing"
  );
