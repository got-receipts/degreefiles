import React, { useEffect, useState } from "react";
import { Alert, Button, Form, Spinner } from "react-bootstrap";

const Invalidate = ({
  invalidate_diploma,
  invalidate_diploma_test,
  transaction_confirmed,
}) => {
  const [diplomaId, setDiplomaId] = useState("");
  const [inProgress, setInProgress] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (transaction_confirmed) {
      setInProgress(false);
      setConfirmed(true);
    }
  }, [transaction_confirmed]);

  const invalidateAction = async (event) => {
    event.preventDefault();
    setConfirmed(false);
    setError("");
    setInProgress(true);
    if (!(await invalidate_diploma_test(diplomaId))) {
      setInProgress(false);
      setError(
        "This diploma could not be invalidated. Confirm its ID and use the issuing wallet."
      );
      return;
    }
    const receipt = await invalidate_diploma(diplomaId);
    if (!receipt) {
      setInProgress(false);
      setError("The invalidation transaction was not completed.");
    }
  };

  return (
    <div className="workspace-page compact-page">
      <div className="page-intro">
        <p className="overline">Registrar Control</p>
        <h1>Invalidate a diploma</h1>
        <p>
          Only the issuing wallet can invalidate its credential. Once voided,
          the public validator and PDF proof check will report it as invalid.
        </p>
      </div>
      {confirmed && (
        <Alert variant="success">
          The diploma has been invalidated on chain.
        </Alert>
      )}
      {error && <Alert variant="danger">{error}</Alert>}
      <Form className="credential-form proof-form" onSubmit={invalidateAction}>
        <Form.Group>
          <Form.Label>Certificate ID</Form.Label>
          <Form.Control
            required
            value={diplomaId}
            onChange={(event) => setDiplomaId(event.target.value)}
            placeholder="Diploma identifier"
          />
        </Form.Group>
        <Button type="submit" variant="danger" disabled={inProgress}>
          {inProgress ? <Spinner animation="border" size="sm" /> : "Invalidate diploma"}
        </Button>
      </Form>
    </div>
  );
};

export default Invalidate;
