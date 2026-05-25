import React, { useState } from "react";
import { Alert, Button, Col, Form, Row, Spinner } from "react-bootstrap";
import { Link } from "react-router-dom";
import DiplomaDocument from "./DiplomaDocument";
import {
  createDiplomaPdf,
  downloadPresentationDiploma,
  downloadDiplomaPdf,
  printPresentationDiploma,
} from "../utils/diplomaPdf";
import { UNIVERSITY_CAMPUS } from "../config/university";

const formatBlockchainDate = (seconds) => {
  if (!seconds || String(seconds) === "0") return "No expiration";
  return new Date(parseInt(seconds, 10) * 1000).toLocaleString();
};

const GetDiploma = ({ get_diploma, validate_diploma }) => {
  const [diplomaId, setDiplomaId] = useState("");
  const [issuerAddress, setIssuerAddress] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const findDiploma = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const normalizedIssuer = issuerAddress.trim().toLowerCase();
      const response = await get_diploma(diplomaId, normalizedIssuer);
      if (!response) {
        throw new Error("No diploma record was found for that ID and issuer.");
      }
      const isValid = await validate_diploma(diplomaId, normalizedIssuer);
      setResult({
        credential: {
          diplomaId,
          issuerAddress: normalizedIssuer,
          title: response.title,
          institution: response.institution,
          campusName: UNIVERSITY_CAMPUS,
          beneficiary: response.beneficiary,
          details: response.details,
        },
        isValid,
        createdOn: response.createdOn,
        expiresOn: response.expiresOn,
        fingerprint: response.PoEhash,
      });
    } catch (lookupError) {
      setResult(null);
      setError(lookupError.message || "Unable to retrieve this diploma.");
    } finally {
      setLoading(false);
    }
  };

  const downloadPdf = () => {
    const blob = createDiplomaPdf(result.credential);
    downloadDiplomaPdf(blob, result.credential.diplomaId);
  };

  return (
    <div className="workspace-page">
      <div className="page-intro">
        <p className="overline">Credential Record</p>
        <h1>Retrieve a diploma verification copy</h1>
        <p>
          Enter the diploma identifier and issuing wallet to retrieve the
          registered record, see its validity, and download its authenticated
          digital PDF.
        </p>
      </div>
      <Form className="lookup-form" onSubmit={findDiploma}>
        <Row>
          <Col md={5}>
            <Form.Group>
              <Form.Label>Certificate ID</Form.Label>
              <Form.Control
                required
                value={diplomaId}
                onChange={(event) => setDiplomaId(event.target.value)}
                placeholder="Diploma identifier"
              />
            </Form.Group>
          </Col>
          <Col md={5}>
            <Form.Group>
              <Form.Label>Issuer wallet address</Form.Label>
              <Form.Control
                required
                value={issuerAddress}
                onChange={(event) => setIssuerAddress(event.target.value)}
                placeholder="0x..."
              />
            </Form.Group>
          </Col>
          <Col md={2} className="lookup-submit">
            <Button type="submit" variant="primary" disabled={loading}>
              {loading ? <Spinner animation="border" size="sm" /> : "Retrieve"}
            </Button>
          </Col>
        </Row>
      </Form>
      {error && <Alert variant="danger">{error}</Alert>}
      {result && (
        <Row className="record-result">
          <Col lg={8}>
            <DiplomaDocument
              credential={result.credential}
              status={{
                type: result.isValid ? "valid" : "invalid",
                label: result.isValid
                  ? "Valid credential"
                  : "Not currently valid",
              }}
            />
          </Col>
          <Col lg={4}>
            <aside className="registry-panel">
              <h2>Registry record</h2>
              <p>
                <span>Issued on chain</span>
                {formatBlockchainDate(result.createdOn)}
              </p>
              <p>
                <span>Expires</span>
                {formatBlockchainDate(result.expiresOn)}
              </p>
              <p className="fingerprint">
                <span>Registered SHA-256</span>
                {result.fingerprint || "No document proof registered"}
              </p>
              <Button
                variant="primary"
                block
                disabled={!result.fingerprint}
                onClick={downloadPdf}
              >
                Download digital PDF
              </Button>
              <Button
                variant="outline-primary"
                block
                className="mt-2"
                disabled={!result.isValid}
                onClick={() => printPresentationDiploma(result.credential)}
              >
                Print framing copy
              </Button>
              <Button
                variant="outline-secondary"
                block
                className="mt-2"
                disabled={!result.isValid}
                onClick={() => downloadPresentationDiploma(result.credential)}
              >
                Download framing PDF
              </Button>
              {!result.isValid && (
                <small className="invalid-print-note">
                  Framing copies are unavailable for inactive credentials.
                </small>
              )}
              <Link
                className="btn btn-outline-secondary btn-block mt-2"
                to={`/validate/${result.credential.diplomaId}@${result.credential.issuerAddress}`}
              >
                Open validator
              </Link>
            </aside>
          </Col>
        </Row>
      )}
    </div>
  );
};

export default GetDiploma;
