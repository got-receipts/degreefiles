import React from "react";

const Footer = ({ depNetwork }) => (
  <footer className="app-footer">
    <p>
      University at Albany Diploma Registry <span>Document proof secured on {depNetwork}</span>
    </p>
    <p>Public validation remains available without an issuer wallet.</p>
  </footer>
);

export default Footer;
