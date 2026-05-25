import { createDiplomaPdf, hashDiplomaPdf } from "./diplomaPdf";

const credential = {
  diplomaId: "UALBANY-2026-000184",
  title: "Bachelor of Science in Computer Science",
  beneficiary: "Jordan Alexander Rivera",
  details:
    "Given in the City of Albany in the State of New York on May 25, 2026.",
  issuerAddress: "0x1234567890abcdef1234567890abcdef12345678",
};

const readPdf = (blob) =>
  new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.readAsText(blob);
  });

it("creates deterministic verification PDFs and clean framing PDFs", async () => {
  const verificationPdf = createDiplomaPdf(credential);
  const secondVerificationPdf = createDiplomaPdf(credential);
  const framingPdf = createDiplomaPdf(credential, {
    includeVerification: false,
  });
  const verificationText = await readPdf(verificationPdf);
  const framingText = await readPdf(framingPdf);

  expect(verificationText).toContain("DIGITAL VERIFICATION COPY");
  expect(verificationText).toContain("Certificate ID:");
  expect(framingText).not.toContain("DIGITAL VERIFICATION COPY");
  expect(framingText).not.toContain("Certificate ID:");
  expect(framingText).toContain("(SUNY)");
  expect(await hashDiplomaPdf(verificationPdf)).toEqual(
    await hashDiplomaPdf(secondVerificationPdf)
  );
  expect(await hashDiplomaPdf(verificationPdf)).not.toEqual(
    await hashDiplomaPdf(framingPdf)
  );
});
