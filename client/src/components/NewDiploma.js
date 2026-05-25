import React, { useMemo, useState } from "react";
import { Alert, Button, Col, Form, Row, Spinner } from "react-bootstrap";
import { Link } from "react-router-dom";
import { v4 as uuidv4 } from "uuid";
import DiplomaDocument from "./DiplomaDocument";
import {
  createDiplomaPdf,
  downloadPresentationDiploma,
  downloadDiplomaPdf,
  hashDiplomaPdf,
  printPresentationDiploma,
} from "../utils/diplomaPdf";
import {
  UNIVERSITY_CAMPUS,
  UNIVERSITY_LOCATION,
  UNIVERSITY_RECORD_NAME,
} from "../config/university";

const today = () => new Date().toISOString().substring(0, 10);

const initialForm = () => ({
  diplomaId: "",
  expirationDate: "",
  noExpiration: true,
  title: "",
  student: "",
  awardDate: today(),
  details: "",
});

const awardStatement = (awardDate, details) => {
  const date = awardDate
    ? new Date(`${awardDate}T12:00:00`).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";
  const distinction = String(details || "").trim();
  return `${date ? `${UNIVERSITY_LOCATION} on ${date}.` : ""}${
    distinction ? ` ${distinction}` : ""
  }`.trim();
};

const NewDiploma = ({ create_diploma, test_diploma, issuerAddress }) => {
  const [form, setForm] = useState(initialForm);
  const [inProgress, setInProgress] = useState(false);
  const [error, setError] = useState("");
  const [fingerprint, setFingerprint] = useState("");
  const [issued, setIssued] = useState(null);

  const credential = useMemo(
    () => ({
      diplomaId: form.diplomaId,
      title: form.title,
      institution: UNIVERSITY_RECORD_NAME,
      campusName: UNIVERSITY_CAMPUS,
      beneficiary: form.student,
      details: awardStatement(form.awardDate, form.details),
      issuerAddress: issuerAddress ? issuerAddress.toLowerCase() : "",
    }),
    [form, issuerAddress]
  );

  const setValue = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setIssued(null);
    setFingerprint("");
    setError("");
  };

  const preparePdf = async () => {
    if (
      !credential.diplomaId ||
      !credential.title ||
      !credential.beneficiary ||
      !credential.issuerAddress
    ) {
      throw new Error(
        "Complete the graduate, degree, certificate ID, and issuer wallet before preparing the PDF."
      );
    }
    const blob = createDiplomaPdf(credential);
    const fileHash = await hashDiplomaPdf(blob);
    setFingerprint(fileHash);
    return { blob, fileHash };
  };

  const previewPdf = async () => {
    try {
      const { blob } = await preparePdf();
      downloadDiplomaPdf(blob, credential.diplomaId);
    } catch (pdfError) {
      setError(pdfError.message);
    }
  };

  const calculateExpiration = () => {
    if (form.noExpiration || !form.expirationDate) return 0;
    const seconds = Math.ceil(
      (new Date(form.expirationDate).getTime() - Date.now()) / 1000
    );
    if (seconds <= 0) throw new Error("Expiration must be in the future.");
    if (seconds > 4294967295) {
      throw new Error("Expiration is outside the supported registry range.");
    }
    return seconds;
  };

  const createDiploma = async (event) => {
    event.preventDefault();
    setError("");
    setInProgress(true);
    try {
      const expInSeconds = calculateExpiration();
      const { blob, fileHash } = await preparePdf();
      const payload = {
        diplomaId: credential.diplomaId,
        expInSeconds,
        title: credential.title,
        institution: credential.institution,
        student: credential.beneficiary,
        details: credential.details,
        fileHash,
      };

      if (!(await test_diploma(payload))) {
        throw new Error(
          "The registry rejected this credential. Confirm the wallet network and that the diploma ID is unused."
        );
      }

      const receipt = await create_diploma(payload);
      if (!receipt) {
        throw new Error("The issue transaction was not completed.");
      }

      setIssued({
        blob,
        credential,
        transactionHash: receipt.transactionHash,
        diplomaId: credential.diplomaId,
        validationPath: `/validate/${credential.diplomaId}@${issuerAddress}`,
      });
      downloadDiplomaPdf(blob, credential.diplomaId);
    } catch (creationError) {
      setError(creationError.message || "Unable to issue the diploma.");
    } finally {
      setInProgress(false);
    }
  };

  const reset = () => {
    setForm(initialForm());
    setFingerprint("");
    setIssued(null);
    setError("");
  };

  return (
    <div className="workspace-page">
      <div className="page-intro">
        <p className="overline">Registrar Workspace</p>
        <h1>Issue a University at Albany degree</h1>
        <p>
          Create a formal SUNY University at Albany digital verification copy
          and register its exact SHA-256 fingerprint on chain. The downloaded
          PDF can later be checked through Proof of Existence.
        </p>
      </div>
      {issued && (
        <Alert variant="success" className="registry-alert">
          <Alert.Heading>Diploma issued and PDF prepared</Alert.Heading>
          The digital verification PDF was downloaded and its fingerprint is
          registered in the diploma contract.{" "}
          <Link to={issued.validationPath}>Open its validation record</Link>.
          <div className="mt-3">
            <Button
              variant="outline-success"
              size="sm"
              onClick={() =>
                downloadDiplomaPdf(issued.blob, issued.diplomaId)
              }
            >
              Download verifiable PDF
            </Button>{" "}
            <Button
              variant="outline-primary"
              size="sm"
              onClick={() => printPresentationDiploma(issued.credential)}
            >
              Print framing copy
            </Button>{" "}
            <Button
              variant="outline-primary"
              size="sm"
              onClick={() => downloadPresentationDiploma(issued.credential)}
            >
              Download framing PDF
            </Button>{" "}
            <Button variant="outline-secondary" size="sm" onClick={reset}>
              Issue another diploma
            </Button>
          </div>
        </Alert>
      )}
      {error && (
        <Alert variant="danger" dismissible onClose={() => setError("")}>
          {error}
        </Alert>
      )}
      <Row>
        <Col lg={5}>
          <Form className="credential-form" onSubmit={createDiploma}>
            <h2>Credential details</h2>
            <Form.Group>
              <Form.Label>Certificate ID</Form.Label>
              <div className="input-action">
                <Form.Control
                  required
                  value={form.diplomaId}
                  onChange={(event) =>
                    setValue("diplomaId", event.target.value)
                  }
                  placeholder="Unique diploma identifier"
                />
                <Button
                  type="button"
                  variant="outline-secondary"
                  onClick={() => setValue("diplomaId", uuidv4())}
                >
                  Generate
                </Button>
              </div>
            </Form.Group>
            <div className="institution-lockup">
              <span>Issuing university</span>
              <strong>State University of New York</strong>
              <small>University at Albany</small>
            </div>
            <Form.Group>
              <Form.Label>Graduate full name</Form.Label>
              <Form.Control
                required
                value={form.student}
                onChange={(event) => setValue("student", event.target.value)}
                placeholder="e.g. Jane A. Doe"
              />
            </Form.Group>
            <Form.Group>
              <Form.Label>Degree conferred</Form.Label>
              <Form.Control
                required
                value={form.title}
                onChange={(event) => setValue("title", event.target.value)}
                placeholder="e.g. Bachelor of Science in Computer Science"
              />
            </Form.Group>
            <Form.Group>
              <Form.Label>Conferral date</Form.Label>
              <Form.Control
                required
                type="date"
                value={form.awardDate}
                onChange={(event) => setValue("awardDate", event.target.value)}
              />
            </Form.Group>
            <Form.Group>
              <Form.Label>Honors or program details</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.details}
                onChange={(event) => setValue("details", event.target.value)}
                placeholder="e.g. Summa Cum Laude"
              />
            </Form.Group>
            <Form.Group className="expiration-group">
              <Form.Check
                custom
                id="no-expiration"
                label="Credential does not expire"
                checked={form.noExpiration}
                onChange={(event) =>
                  setValue("noExpiration", event.target.checked)
                }
              />
              {!form.noExpiration && (
                <Form.Control
                  className="mt-2"
                  type="datetime-local"
                  value={form.expirationDate}
                  onChange={(event) =>
                    setValue("expirationDate", event.target.value)
                  }
                />
              )}
            </Form.Group>
            <p className="issuer-note">
              Issuer wallet: <strong>{issuerAddress || "Connect wallet to issue"}</strong>
            </p>
            {fingerprint && (
              <p className="fingerprint">
                Document SHA-256
                <span>{fingerprint}</span>
              </p>
            )}
            <div className="form-actions">
              <Button
                type="button"
                variant="outline-primary"
                onClick={previewPdf}
              >
                Preview PDF
              </Button>
              <Button type="submit" variant="primary" disabled={inProgress}>
                {inProgress ? (
                  <>
                    <Spinner animation="border" size="sm" /> Confirming...
                  </>
                ) : (
                  "Issue and Download Verifiable PDF"
                )}
              </Button>
            </div>
          </Form>
        </Col>
        <Col lg={7} className="preview-column">
          <DiplomaDocument credential={credential} />
        </Col>
      </Row>
    </div>
  );
};

export default NewDiploma;
