import React from "react";
import {
  UNIVERSITY_CAMPUS,
  UNIVERSITY_LOCATION,
  UNIVERSITY_NAME,
} from "../config/university";

const DiplomaDocument = ({ credential, status }) => {
  const {
    diplomaId = "Certificate ID",
    title = "Degree Title",
    beneficiary = "Graduate Name",
    details = "Conferral details will appear here.",
    issuerAddress = "Issuer wallet address",
  } = credential || {};

  return (
    <article
      className="diploma-document suny-diploma"
      aria-label="University at Albany digital diploma preview"
    >
      <div className="diploma-document__inner">
        <p className="diploma-document__copy-mark">Digital Verification Copy</p>
        <h2 className="suny-title">{UNIVERSITY_NAME}</h2>
        <h3 className="suny-campus">{UNIVERSITY_CAMPUS}</h3>
        <p className="suny-conferral">
          On the recommendation of the Faculty and by virtue of the authority
          vested in them, the Trustees of the State University of New York have
          conferred on
        </p>
        <h4 className="suny-recipient">{beneficiary || "Graduate Name"}</h4>
        <p className="suny-degree-label">the degree of</p>
        <h5 className="suny-degree">{title || "Degree Title"}</h5>
        <p className="suny-declaration">
          and have granted this digital credential as evidence thereof.
        </p>
        <p className="suny-details">
          {details || UNIVERSITY_LOCATION}
        </p>
        <div className="suny-signature-row" aria-hidden="true">
          <div>
            <span className="signature-line" />
            <small>Authorized Registrar</small>
          </div>
          <div className="diploma-document__seal">
            Verified
            <span>Registry</span>
          </div>
          <div>
            <span className="signature-line" />
            <small>University Authority</small>
          </div>
        </div>
        <div className="diploma-document__verification">
          <p>
            Certificate ID: <strong>{diplomaId || "Pending"}</strong>
          </p>
          <p>
            Issuer wallet: <strong>{issuerAddress || "Connect issuer wallet"}</strong>
          </p>
        </div>
        {status && (
          <p
            className={`diploma-document__status diploma-document__status--${status.type}`}
          >
            {status.label}
          </p>
        )}
      </div>
    </article>
  );
};

export default DiplomaDocument;
