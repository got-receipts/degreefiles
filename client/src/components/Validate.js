import React, { useEffect, useState } from "react";
import { Alert, Button, Col, Form, Row, Spinner } from "react-bootstrap";
import { useParams } from "react-router";
import DiplomaDocument from "./DiplomaDocument";
import {
  createDiplomaPdf,
  downloadPresentationDiploma,
  downloadDiplomaPdf,
  printPresentationDiploma,
} from "../utils/diplomaPdf";
import { UNIVERSITY_CAMPUS } from "../config/university";

const parseValidationReference = (reference) => {
  const divider = String(reference || "").lastIndexOf("@");
  if (divider < 1) return null;
  return {
    diplomaId: reference.substring(0, divider),
    issuerAddress: reference.substring(divider + 1),
  };
};

const Validate = ({ validate_diploma, get_diploma, contract }) => {
  const { dId } = useParams();
  const [diplomaId, setDiplomaId] = useState("");
  const [issuerAddress, setIssuerAddress] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const validate = async (id, issuer) => {
    if (!id || !issuer) return;
    const normalizedIssuer = issuer.trim().toLowerCase();
    setLoading(true);
    const isValid = await validate_diploma(id, normalizedIssuer);
    let credential = null;
    if (isValid && get_diploma) {
      const data = await get_diploma(id, normalizedIssuer);
      if (data) {
        credential = {
          diplomaId: id,
          issuerAddress: normalizedIssuer,
          title: data.title,
          institution: data.institution,
          campusName: UNIVERSITY_CAMPUS,
          beneficiary: data.beneficiary,
          details: data.details,
        };
      }
    }
    setResult({
      isValid,
      diplomaId: id,
      issuerAddress: normalizedIssuer,
      credential,
    });
    setLoading(false);
  };

  useEffect(() => {
    const reference = parseValidationReference(dId);
    if (reference && contract) {
      setDiplomaId(reference.diplomaId);
      setIssuerAddress(reference.issuerAddress);
      validate(reference.diplomaId, reference.issuerAddress);
    }
    // The contract becoming available is what enables a routed lookup.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dId, contract]);

  const handleSubmit = (event) => {
    event.preventDefault();
    validate(diplomaId, issuerAddress);
  };

  return (
    <div className="workspace-page">
      <div className="page-intro">
        <p className="overline">Public Validator</p>
        <h1>Validate a diploma</h1>
        <p>
          Verification reads the issuing institution's on-chain record and
          reports whether the credential is active and unexpired.
        </p>
      </div>
      <Form className="lookup-form" onSubmit={handleSubmit}>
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
            <Button variant="primary" type="submit" disabled={loading}>
              {loading ? <Spinner animation="border" size="sm" /> : "Validate"}
            </Button>
          </Col>
        </Row>
      </Form>
      {result && (
        <Alert
          className="validation-result"
          variant={result.isValid ? "success" : "danger"}
        >
          <Alert.Heading>
            {result.isValid ? "Credential is valid" : "Credential is not valid"}
          </Alert.Heading>
          Certificate <strong>{result.diplomaId}</strong> issued by{" "}
          <strong>{result.issuerAddress}</strong>{" "}
          {result.isValid
            ? "is active in the registry."
            : "is missing, expired, or has been invalidated."}
        </Alert>
      )}
      {result && result.credential && (
        <div className="validated-document">
          <DiplomaDocument
            credential={result.credential}
            status={{ type: "valid", label: "Validated on chain" }}
          />
          <Button
            variant="outline-primary"
            onClick={() =>
              downloadDiplomaPdf(
                createDiplomaPdf(result.credential),
                result.credential.diplomaId
              )
            }
          >
            Download validated PDF copy
          </Button>{" "}
          <Button
            variant="outline-secondary"
            onClick={() => printPresentationDiploma(result.credential)}
          >
            Print framing copy
          </Button>{" "}
          <Button
            variant="outline-secondary"
            onClick={() => downloadPresentationDiploma(result.credential)}
          >
            Download framing PDF
          </Button>
        </div>
      )}
    </div>
  );
};

export default Validate;
