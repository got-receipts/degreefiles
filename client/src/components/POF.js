import React, { useState } from "react";
import { Alert, Button, Col, Form, Row, Spinner } from "react-bootstrap";
import { SHA256 } from "crypto-js";

const POF = ({ proof_of_existence }) => {
  const [diplomaId, setDiplomaId] = useState("");
  const [issuerAddress, setIssuerAddress] = useState("");
  const [fileHash, setFileHash] = useState("");
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);

  const handleFileChosen = (file) => {
    setResult(null);
    if (!file) {
      setFileHash("");
      return;
    }
    setFileHash("Calculating fingerprint...");
    const fileReader = new FileReader();
    fileReader.onloadend = () => {
      setFileHash(SHA256(fileReader.result).toString());
    };
    fileReader.readAsBinaryString(file);
  };

  const verifyPdf = async (event) => {
    event.preventDefault();
    if (!fileHash || fileHash === "Calculating fingerprint...") return;
    setChecking(true);
    const isValid = await proof_of_existence(
      diplomaId,
      issuerAddress.trim().toLowerCase(),
      fileHash
    );
    setResult({ isValid, diplomaId, issuerAddress: issuerAddress.trim().toLowerCase() });
    setChecking(false);
  };

  return (
    <div className="workspace-page compact-page">
      <div className="page-intro">
        <p className="overline">Document Proof</p>
        <h1>Verify an official diploma PDF</h1>
        <p>
          Upload a downloaded diploma. Its file remains in your browser; only
          its SHA-256 fingerprint is compared to the on-chain record.
        </p>
      </div>
      <Form className="credential-form proof-form" onSubmit={verifyPdf}>
        <Row>
          <Col md={6}>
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
          <Col md={6}>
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
        </Row>
        <Form.Group>
          <Form.Label>Official diploma PDF</Form.Label>
          <Form.File
            required
            custom
            label="Choose the downloaded PDF"
            onChange={(event) => handleFileChosen(event.target.files[0])}
          />
        </Form.Group>
        {fileHash && (
          <p className="fingerprint">
            Calculated SHA-256
            <span>{fileHash}</span>
          </p>
        )}
        <Button type="submit" variant="primary" disabled={checking}>
          {checking ? <Spinner animation="border" size="sm" /> : "Verify PDF"}
        </Button>
      </Form>
      {result && (
        <Alert
          className="validation-result mt-4"
          variant={result.isValid ? "success" : "danger"}
        >
          <Alert.Heading>
            {result.isValid
              ? "PDF matches the registered diploma"
              : "PDF could not be authenticated"}
          </Alert.Heading>
          {result.isValid
            ? "This exact document fingerprint is active in the registry."
            : "This file does not match an active document proof for the supplied credential."}
        </Alert>
      )}
    </div>
  );
};

export default POF;
